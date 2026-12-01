# Banco do Homya versionado (ADR 0003)

**Escopo a partir de 01/12/2026 (DEC-M-013):** este diretório é o histórico e ambiente local do Homya 1 (`homya-app`). Não executar essas migrações no projeto `homya-2`. H2 terá schema novo construído por capacidade e workdir próprio (`ambientes/homya-2/` a inicializar quando houver a primeira migração); consulte [transição §5](../docs/evolution/homya-2/transicao-dados.md). Os comandos abaixo e os tipos atuais correspondem ao legado, não à prova de compatibilidade de H2.

O esquema do banco de produção (projeto Supabase `homya-app`) agora mora aqui, com um banco local descartável para testar.
Decisão: [ADR 0003](../docs/product/decisoes/0003-backend-versionado.md), aprovada pelo Marcel em 24/11/2026.

| Pasta | O quê |
|---|---|
| `migrations/20261124000000_linha_de_base.sql` | o esquema inteiro de produção em 24/11 (75 tabelas, 226 funções, 230 gatilhos, 173 políticas, permissões, tempo real, buckets, 16 agendamentos). **Só esquema**: nenhuma linha de dados, nenhum segredo |
| `migrations/` (as próximas) | toda mudança no banco daqui em diante, um arquivo por migração, revisado no PR |
| `tests/` | testes pgTAP: estrutura, RLS entre casas (inclui o `x-casa` forjado, IA-086), concluir tarefa, e o isolamento do R1 (`30_r1_isolamento`: níveis, dados particulares, Storage, RPCs com id de fora, ranking, revogação, endurecimento) |
| `functions/` | as 8 Edge Functions de produção (cópia fiel, versões em `functions/funcoes.json`) e a `revenuecat`, que **não existe** em produção |
| `schema/extrair.sql` | a consulta só de metadados que tira a foto do esquema |
| `historico/` | o SQL das 8 versões que faltam no registro de produção (v166, 169, 172, 174, 176, 177, 179, 180), só para consulta: já estão dentro da linha de base |
| `config.toml` | o Supabase local (`supabase init`); Realtime desligado no local; `verify_jwt` das funções que se protegem sozinhas |

## Usar (precisa de Docker)

```bash
npm run banco:subir     # sobe o Postgres local e aplica as migrações (1ª vez baixa a imagem, ~1 min)
npm run banco:testar    # testes pgTAP
npm run banco:tipos     # confere src/dados/banco.tipos.ts contra o banco local (-- --gravar para regravar)
npm run banco:zerar     # apaga o banco local e aplica as migrações de novo
npm run banco:parar     # desliga e apaga o banco local
```

O banco local fica em `postgresql://postgres:postgres@127.0.0.1:54322/postgres`. O CI faz o mesmo no workflow **Banco**
(`.github/workflows/banco.yml`) quando um PR mexe em `supabase/`, `scripts/banco/` ou nos tipos.

## Mudar o banco

1. Crie `supabase/migrations/AAAAMMDDHHMMSS_vNNN_assunto.sql` (o número da versão é maior que o da linha de base).
2. `npm run banco:zerar && npm run banco:testar`; acrescente um teste em `supabase/tests/` para a regra nova.
3. `npm run banco:tipos -- --gravar` e `npm run index`; se cria CHECK ou muda formato, `npm run impact -- <tabela>` (lição da v179).
4. PR com o SQL; **aplicar em produção continua exigindo o ok do Marcel** (AGENTS.md). Aplica-se como hoje (SQL Editor ou
   `apply_migration` do MCP), com o mesmo nome do arquivo.
5. Depois de aplicar, confira produção × repositório (abaixo).

## Produção: o que NÃO fazer sem decisão

- **Não rode `supabase db push` nem `supabase migration repair` contra produção.** O registro de produção
  (`supabase_migrations.schema_migrations`) tem as versões antigas do PWA e não tem a linha de base; o `db push` recusaria ou tentaria
  aplicar a linha de base por cima do banco. O Marcel pediu para não alterar esse histórico (24/11). Se um dia o fluxo passar a ser
  `db push`, o caminho é `migration repair` (marcar as antigas como revertidas e a linha de base como aplicada), que mexe no registro de
  produção: só com o ok dele.
- Não publique Edge Function daqui sem o ok (inclusive a `revenuecat`).
- Não ponha dados reais em `seed.sql` nem nos testes: só pessoas de mentira (`@teste.invalid`).

## Conferir produção × repositório (só leitura)

1. Rode `schema/extrair.sql` em produção (SQL Editor ou o `execute_sql` do MCP) e salve o resultado em JSON (lista de `{sec, ord, ddl}`).
2. `npm run banco:subir` e `scripts/banco/foto-local.sh > local.json`.
3. `python3 scripts/banco/comparar.py producao.json local.json` → `IGUAIS` ou a lista do que diverge (comparação do texto exato).

Em 24/11/2026: **iguais em 1.948 pedaços**, salvo 2 CHECK (`completions_held_ok`, `pockets_name_chk`) que o Postgres 17.11 de produção
escreve com um par de parênteses a mais em volta de um AND encadeado que o 17.6 local (`(a AND b) AND c` × `a AND b AND c`): conferidos
à mão, mesmo sentido. O `comparar.py` lista à parte o que difere só em parênteses e conta como diferença (parênteses podem mudar o
sentido); depois de conferir, `--aceitar-parenteses`. Os tipos gerados do banco local batem com `src/dados/banco.tipos.ts`.

Para regravar a linha de base a partir de uma foto nova (só faz sentido antes da primeira migração nova):
`python3 scripts/banco/montar-base.py producao.json supabase/migrations/20261124000000_linha_de_base.sql`.
O script recusa agendamento com texto que pareça segredo; os segredos do push, do backup e do cron ficam no Vault, que não é lido.

## Achados ao reproduzir (24/11)

- As 4 tabelas de `private` (`coin_codes`, `enfeites_livres`, `house_rev`, `rpc_ops`) não têm RLS, mas nenhum papel do app tem
  permissão nelas e `anon` nem usa o esquema: sem risco hoje (teste 6 de `00_estrutura`).
- `support_codes` tem permissão de leitura para `authenticated`, mas RLS sem política barra as linhas.
- `anon` executa 9 funções de `public`, todas puras e sem leitura de tabela (calendário, liga e dois classificadores de texto do painel,
  `admin_canal` e `admin_surface`): a lista fica fechada no teste 5;
  uma nova quebra o teste de propósito.
- Webhook do RevenueCat: a função está em `functions/revenuecat` (regras testadas em `__tests__/revenuecat.test.ts`), **sem deploy**.
  Para ligar: ok do Marcel, segredo `REVENUECAT_WEBHOOK_SECRET` no projeto, URL e o mesmo segredo no painel do RevenueCat.

## v182: compartilhar preços vira pergunta (24/11)

`user_state.share_prices` nulo = a pessoa ainda não respondeu (o app pergunta na confirmação da próxima nota). A função `nfce` só
compartilha com `true`, e com `compartilhar: true` no corpo compartilha a nota da pergunta (o sim vai pela fila do app; a função só lê, e um "não" posterior ganha). Teste: `tests/40_precos_perguntar`.
Decisão DEC-M-002 do Marcel; aplicação aprovada por ele.

## R1: segurança e privacidade (24/11)

- **Pendência do R0 achada e corrigida**: a foto do esquema (`schema/extrair.sql`) não lia as permissões **por coluna**, e a linha de
  base saiu sem o `UPDATE` que produção dá a `authenticated` em colunas de `households` (25), `members` (7) e `purchases` (2). No banco
  local, mudar o apelido ou ligar o ranking falhava, e um teste podia passar pelo motivo errado. `extrair.sql` agora tira a seção
  `12 c:` (depois das permissões da tabela, porque o `revoke` da tabela apaga as das colunas) e a linha de base ganhou as 3 linhas,
  lidas de produção (só metadados). Os níveis (`role`, `perms`), o plano e o código de convite continuam fora: só por RPC.
- **v181** (`migrations/20261124210000_v181_r1_privacidade.sql`, aplicada em produção em 24/11 com o ok do Marcel):
  ranking entre casas sem quem se tirou dele (IA-035), dieta, humor, ciclo, parar de e jejum sempre "Só eu" ao gravar (gatilho em
  `goals`, IA-020/IA-050, para versões antigas do app), `search_path` fixo nas 2 funções do aviso do Supabase (F-023) e
  `anon`/`authenticated` sem `TRUNCATE`, `TRIGGER`, `REFERENCES` e `MAINTAIN` nas tabelas (o `TRUNCATE` passa por cima do RLS; a API não usa nenhum).
- Fica para o painel (Marcel): ligar a proteção contra senha vazada (Auth). Fica sem teste automático: o Realtime (desligado no local).
