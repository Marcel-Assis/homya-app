-- v193 — Memória de preferências da IA do Homya (Gus 04/12/2026, DEC-M-026). Só troca a chave que libera as funções da memória
-- (v190): além da flag antiga do assistente (homya_assistente), vale a flag da IA nova (homya_2). A tabela memory_facts e as funções
-- assistente_memoria_salvar e assistente_memoria_apagar já existem e seguem iguais: só da pessoa, no máximo 300 fatos, ler e apagar
-- a própria memória valem sempre (direito do titular), e excluir a conta apaga tudo (on delete cascade).
-- Rollback: voltar a função ao corpo da v190 (só homya_assistente).
create or replace function private.assistente_liberado()
returns boolean language sql stable security invoker set search_path = '' as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'homya_2')::boolean, false)
      or coalesce((auth.jwt() -> 'app_metadata' ->> 'homya_assistente')::boolean, false)
$$;
revoke all on function private.assistente_liberado() from public, anon;
grant execute on function private.assistente_liberado() to authenticated;
