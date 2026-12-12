-- v213: piloto da Mya no WhatsApp. As funções wa_* (só a service_role), a fila deduplicada e serializada por remetente,
-- o código de uso único, o vínculo sem unir contas por suposição, a proposta de uso único com prazo e a revogação. Banco descartável.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(35);

insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-a000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@teste.invalid'),
  ('00000000-0000-4000-a000-0000000000b1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'bia@teste.invalid');
insert into public.households (id, name) values
  ('00000000-0000-4000-b000-0000000000a1', 'Casa A'), ('00000000-0000-4000-b000-0000000000b1', 'Casa B');
create temp table x (nome text primary key, v text);

-- permissões: o app (anon, authenticated) não chega nas funções nem nas tabelas
select ok(not has_function_privilege('authenticated', 'public.wa_vinculo_achar(text, text)', 'execute'), 'conta comum não acha vínculo');
select ok(not has_function_privilege('anon', 'public.wa_entrada_guardar(text, text, bigint, text)', 'execute'), 'sem login não grava na fila');
select ok(not has_function_privilege('authenticated', 'public.wa_proposta_tomar(uuid, uuid, text, text[], text, timestamptz, text)', 'execute'), 'conta comum não confirma proposta');
select ok(has_function_privilege('service_role', 'public.wa_vinculo_achar(text, text)', 'execute'), 'o webhook (service_role) acha vínculo');
select ok(not has_table_privilege('authenticated', 'private.wa_vinculos', 'select'), 'conta comum não lê vínculos');

-- fila: deduplica pelo id e serializa por remetente
select ok(public.wa_entrada_guardar(repeat('1', 64), repeat('f', 64), 100, 'c1'), 'mensagem nova entra');
select ok(not public.wa_entrada_guardar(repeat('1', 64), repeat('f', 64), 100, 'c1'), 'a mesma mensagem reenviada não entra de novo');
select ok(public.wa_entrada_guardar(repeat('2', 64), repeat('f', 64), 101, 'c2'), 'a segunda do mesmo remetente entra');
select is(public.wa_entrada_pegar(repeat('f', 64))->>'id', repeat('1', 64), 'pega a mais antiga');
select is(public.wa_entrada_pegar(repeat('f', 64)), null, 'nunca duas do mesmo remetente ao mesmo tempo');
select public.wa_entrada_fechar(repeat('1', 64), true);
select is((select conteudo from private.wa_entradas where id = repeat('1', 64)), null, 'tratada, o conteúdo some');
select is(public.wa_entrada_pegar(null)->>'id', repeat('2', 64), 'depois vem a seguinte');
select public.wa_entrada_fechar(repeat('2', 64), false);
update private.wa_entradas set tentativas = 3 where id = repeat('2', 64);
select public.wa_entrada_fechar(repeat('2', 64), false);
select is((select estado || coalesce(conteudo, '-') from private.wa_entradas where id = repeat('2', 64)), 'falhou-', '3 tentativas: falhou e sem conteúdo');

-- código de conexão: só o HMAC, uso único, prazo
insert into x select 'd1', public.wa_desafio_criar('00000000-0000-4000-a000-0000000000a1', repeat('c', 64), 'verif', now() + interval '10 minutes')->>'id';
select isnt((select v from x where nome = 'd1'), null, 'código criado');
select isnt(public.wa_desafio_receber(repeat('c', 64), repeat('b', 64), repeat('7', 64), 'dest', 'rot'), null, 'o código chega pelo WhatsApp');
select is(public.wa_desafio_receber(repeat('c', 64), repeat('e', 64), null, 'dest', 'rot'), null, 'o mesmo código não serve duas vezes');
select is(public.wa_desafio_ler((select v::uuid from x where nome = 'd1'), '00000000-0000-4000-a000-0000000000b1'), null, 'outra pessoa não vê o código');
insert into private.wa_desafios (user_id, codigo, verificador_cifrado, expira) values ('00000000-0000-4000-a000-0000000000b1', repeat('d', 64), 'v', now() - interval '1 minute');
select is(public.wa_desafio_receber(repeat('d', 64), repeat('e', 64), null, 'dest', 'rot'), null, 'código vencido não vale');

-- vínculo
insert into x select 'v1', public.wa_vinculo_ativar((select v::uuid from x where nome = 'd1'), '00000000-0000-4000-a000-0000000000a1', 'refresh')->>'id';
select is(public.wa_vinculo_achar(repeat('b', 64), null)->>'id', (select v from x where nome = 'v1'), 'acha pelo BSUID');
select is(public.wa_vinculo_achar(null, repeat('7', 64))->>'id', (select v from x where nome = 'v1'), 'acha pelo telefone quando a mensagem não traz BSUID');
select is(public.wa_vinculo_achar(repeat('e', 64), repeat('7', 64)), null, 'BSUID diferente com o mesmo telefone: não une por suposição');
select is(public.wa_vinculo_ativar((select v::uuid from x where nome = 'd1'), '00000000-0000-4000-a000-0000000000a1', 'outro'), null, 'o desafio confirmado não cria outro vínculo');
select is(private.wa_vinculo_json(v) ? 'refresh_cifrado', true, 'o webhook recebe o token cifrado (nunca em claro)') from private.wa_vinculos v where id = (select v::uuid from x where nome = 'v1');
select ok(public.wa_vinculo_trocar_refresh((select v::uuid from x where nome = 'v1'), 1, 'r2'), 'troca o token na versão certa');
select ok(not public.wa_vinculo_trocar_refresh((select v::uuid from x where nome = 'v1'), 1, 'r3'), 'versão velha não troca');

-- proposta: uso único, marca do conteúdo, prazo
insert into x select 'p1', public.wa_proposta_criar((select v::uuid from x where nome = 'v1'), '00000000-0000-4000-a000-0000000000a1',
  '00000000-0000-4000-b000-0000000000a1', '[{"bloco":"anotar","args":{"texto":"oi"}}]', 'abcdef01', now() + interval '15 minutes');
select is(public.wa_proposta_tomar((select v::uuid from x where nome = 'p1'), (select v::uuid from x where nome = 'v1'), 'ffffffff', '{aberta}', 'aplicando', now(), 'expira')->>'estado', 'nao_achada', 'marca errada não confirma');
select is(public.wa_proposta_tomar((select v::uuid from x where nome = 'p1'), (select v::uuid from x where nome = 'v1'), 'abcdef01', '{aberta}', 'aplicando', now(), 'expira')->>'ok', 'true', 'confirma uma vez');
select is(public.wa_proposta_tomar((select v::uuid from x where nome = 'p1'), (select v::uuid from x where nome = 'v1'), 'abcdef01', '{aberta}', 'aplicando', now(), 'expira')->>'estado', 'aplicando', 'o segundo toque não aplica de novo');
select public.wa_proposta_fechar((select v::uuid from x where nome = 'p1'), 'feita', '[{"bloco":"apagar_anotacao","args":{}}]', now() + interval '1 hour');
select ok((select desfazer_ate <= now() + interval '10 minutes' from private.wa_propostas where id = (select v::uuid from x where nome = 'p1')), 'desfazer vale no máximo 10 minutos');
update private.wa_propostas set desfazer_ate = now() - interval '1 second' where id = (select v::uuid from x where nome = 'p1');
select is(public.wa_proposta_tomar((select v::uuid from x where nome = 'p1'), (select v::uuid from x where nome = 'v1'), 'abcdef01', '{feita,parcial}', 'desfazendo', now(), 'desfazer_ate')->>'estado', 'vencida', 'desfazer vencido não roda');

-- revogar: some o vínculo e as propostas abertas são canceladas
insert into x select 'p2', public.wa_proposta_criar((select v::uuid from x where nome = 'v1'), '00000000-0000-4000-a000-0000000000a1',
  '00000000-0000-4000-b000-0000000000a1', '[{"bloco":"anotar","args":{"texto":"oi"}}]', 'abcdef02', now() + interval '15 minutes');
select ok(not public.wa_vinculo_revogar((select v::uuid from x where nome = 'v1'), '00000000-0000-4000-a000-0000000000b1'), 'outra pessoa não revoga pelo app');
select ok(public.wa_vinculo_revogar((select v::uuid from x where nome = 'v1'), '00000000-0000-4000-a000-0000000000a1'), 'a dona revoga');
select is(public.wa_vinculo_achar(repeat('b', 64), repeat('7', 64)), null, 'revogado não acha mais');
select is((select estado from private.wa_propostas where id = (select v::uuid from x where nome = 'p2')), 'cancelada', 'a proposta aberta foi cancelada');

-- limites
select ok(public.wa_contar('teste', 3600, 2) and public.wa_contar('teste', 3600, 2) and not public.wa_contar('teste', 3600, 2), 'o terceiro passa do limite de 2');

select * from finish();
rollback;
