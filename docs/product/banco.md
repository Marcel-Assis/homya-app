# Banco de dados (Supabase de produção)

> Fonte: leitura só de metadados do projeto de produção em 24/11/2026 ~17:40 UTC ([como refazer](banco/README.md), [JSON](banco/esquema-producao.json)),
> os tipos gerados no app (`src/dados/banco.tipos.ts`) e o índice do código (`docs/index/DB-MAP.json`). Nenhum dado pessoal lido, nenhuma alteração feita.
> **Produção não é igual ao histórico**: o que vale é o que está aqui; as migrações antigas do PWA não descrevem o banco atual (veja "Divergências").

## Resumo

| O quê | Produção (24/11) | No app |
|---|---|---|
| Tabelas em `public` | 75, todas com RLS ligado | 80 após v183; 81 na migração candidata v184 de preferências (ainda não aplicada em produção) |
| Tabelas com política de acesso | 56 (169 políticas) | 19 sem política = só o servidor (funções `SECURITY DEFINER`, cron) lê e grava |
| Funções | 226 (182 em `public`, 44 em `private`), 201 `SECURITY DEFINER` | 163 nos tipos (todas as RPCs chamáveis); as 19 a mais de `public` são funções de gatilho |
| Gatilhos | 230 em 45 tabelas | — |
| Chaves estrangeiras / CHECK | em 53 tabelas cada | uma CHECK nova pede conferir o que o app grava (lição da v179) |
| Índices | 153 | — |
| Agendamentos (pg_cron) | 16 | — |
| Storage | buckets `backups` e `avatars` | o app usa `avatars` (foto do perfil) |
| Edge Functions | 7 | o app chama `account` e `nfce`; `filmes` e `agenda` por link |

O app grava por `gravarLinha` (244 chamadas) e `chamarFuncao` (43), e lê por `.from` (49) e `.rpc` (41), contados no índice em 24/11.

## Edge Functions (produção)

| Função | Versão | Exige login (`verify_jwt`) | Para quê |
|---|---|---|---|
| `account` | 2 | sim | excluir o cadastro (Seu perfil › Conta) |
| `backup` | — | não (chamada pelo cron com segredo) | backup diário para o R2 (cron `casa-backup-diario`) |
| `filmes` | — | sim | busca no TMDB (Para assistir) |
| `importar-pwa` | 5 | sim | importação única do PWA antigo (01/11) |
| `push` | 3 | não (chamada pelo banco) | envia os avisos (Expo e web push), com limite diário e silêncio |
| `nfce` | 5 | sim | apoio à leitura da nota fiscal |
| `agenda` | — | não (link com token) | o `.ics` da agenda da casa |

**Não há função `revenuecat` em produção.** O LEIA-ME diz que o webhook do RevenueCat grava `user_plans`; no projeto atual
esse receptor não existe (o painel do RevenueCat pode apontar para o projeto antigo ou para nada). Na web o Plus é liberado para
todos, então nada quebra hoje; no celular com `flags.planos` ligado, a assinatura não chegaria ao banco. Registrado em [GAPS](../controle/GAPS.md) e ligado ao gate G7 da auditoria.

## Agendamentos (pg_cron, horário UTC)

| Nome | Quando | O que faz (pelo nome e pelas funções do banco) |
|---|---|---|
| `homya-avisos-1min` | todo minuto | dispara avisos com hora (tarefas, remédios, rotina) |
| `casa-lembretes-5min` | a cada 5 min | lembretes de anotações, contas e prazos |
| `casa-resumo-8h` | 11:00 (8h em Brasília) | resumo da manhã |
| `casa-fim-de-tarde-18h` | 21:00 | aviso do fim de tarde |
| `casa-noite-19h`, `casa-noite-20h` | 22:00, 23:00 | avisos da noite (amanhã, hora de dormir) |
| `casa-repetidas-perdidas` | 03:01 | trata tarefas que se repetem e passaram |
| `casa-mercado-fixo` | 03:05 | dia fixo do mercado |
| `casa-ranking-semanal` | segunda 03:05 | fecha a semana do ranking |
| `casa-harmonia-semanal` | segunda 03:00 | harmonia da casa |
| `homya-liga-mensal` | dia 1, 03:05 | fecha o mês da liga (`close_house_month`) |
| `homya-moedas` | 06:15 | conta as moedas do Plus (`private.coin_award`) |
| `casa-compras-repetir`, `casa-outras-repetir` | 09:10, 09:12 | itens que voltam para a lista |
| `casa-limpeza-uso` | 06:30 | limpa a medição de uso antiga |
| `casa-backup-diario` | 06:00 | backup para o R2 |

## Reconciliação com o relatório R0/R1 (Codex, `BACKEND-R0-R1.md`)

O relatório refez as migrações históricas até a v165 e achou 8 tabelas e 13 funções que o app usa e que **não existiam** nesse histórico.
Em produção, todas existem:

| Item | Em produção (24/11) | Onde o app usa |
|---|---|---|
| tabelas `pockets`, `store_prices`, `house_seasons`, `house_video_days`, `house_video_rounds`, `coin_catalog`, `coin_ledger`, `coin_redemptions` | sim, as 8 | bolsos, preços por mercado, liga, vídeo da casa, moedas |
| funções `close_house_month`, `league_marks`, `league_of_pts`, `month_start_sp`, `gift_video`, `house_video`, `house_video_state`, `coin_state`, `coin_redeem`, `coin_set_goal`, `coin_admin_codes`, `coin_admin_list`, `coin_admin_save` | sim, as 13 | liga, surpresa, vídeo, moedas, Benefícios |
| colunas `households.league_reached`, `purchases.private`, `purchases.pocket`, `bill_payments.left_unpaid`, `movies.kind` | sim | liga, bolsos, contas, filmes |

Conclusão: a lacuna do R0/R1 é **de versionamento**, não de produção. O SQL dessas mudanças (v166 em diante) não está em nenhum repositório.

## Divergências

Reconciliadas no repositório em 24/11/2026 (ADR 0003, [supabase/README.md](../../supabase/README.md)):

1. **Registro de migrações ≠ esquema.** `supabase_migrations` de produção registra até a v178, mas faltam v166, v169, v172, v174, v176 e v177 (e v179/v180, aplicadas pelo SQL Editor em 16/11).
   O registro **não foi alterado** (pedido do Gus). O esquema real virou a linha de base `supabase/migrations/20261124000000_linha_de_base.sql`, e o SQL das 8 versões ficou em `supabase/historico/` para consulta.
2. **Migrações fora do repositório.** Resolvido: o esquema e as migrações novas moram em `supabase/` do homya-app. O banco local montado só da linha de base é **igual** a produção em 1.948 pedaços (tabelas, funções, gatilhos, políticas, permissões, tempo real, buckets, cron), conferido com `scripts/banco/comparar.py`; só 2 CHECK diferem na escrita (parênteses de AND encadeado, mesmo sentido, conferidos à mão).
3. **Tipos em dia.** `banco.tipos.ts` bate com o banco local (`npm run banco:tipos`, e o workflow Banco confere em todo PR que mexe no banco).
4. **Webhook do RevenueCat ausente em produção.** A função foi escrita e versionada em `supabase/functions/revenuecat` (regras testadas), **sem deploy**: publicar depende do ok do Gus e do segredo no painel do RevenueCat.
5. **`docs/product/banco/esquema-producao.json` é uma foto** (resumo de 24/11). A fonte completa agora é a linha de base; refaça a conferência com `supabase/schema/extrair.sql`.

## Tabelas (75)

Coluna "Módulos": quem lê ou grava pelo código do app (estático). "Políticas" e "Gatilhos": quantidade em produção.
Tabela que o app não cita é usada só por funções do banco, cron, painel admin ou Edge Functions.

| Tabela | Módulos (app) | Operações do app | Políticas | Gatilhos |
|---|---|---|---|---|
| `admin_log` | — (o app não cita) | — | 0 | 0 |
| `agenda_feeds` | — (o app não cita) | — | 0 | 2 |
| `announcement_views` | — (o app não cita) | — | 0 | 0 |
| `announcements` | casa | le | 3 | 1 |
| `app_admins` | — (o app não cita) | — | 1 | 0 |
| `app_config` | sync | le | 1 | 0 |
| `bill_payments` | sync, dinheiro | altera,exclui,insere,le | 5 | 9 |
| `bill_shares` | dinheiro, sync | altera,exclui,insere,le | 5 | 6 |
| `bills` | sync, dinheiro | insere,altera,exclui,grava,le | 5 | 6 |
| `car_items` | carro, dinheiro, sync | exclui,insere,altera,le | 5 | 5 |
| `cars` | carro, sync | exclui,insere,le | 5 | 5 |
| `client_errors` | observabilidade | le | 1 | 2 |
| `coin_catalog` | — (o app não cita) | — | 1 | 0 |
| `coin_ledger` | — (o app não cita) | — | 1 | 0 |
| `coin_redemptions` | — (o app não cita) | — | 1 | 0 |
| `completions` | sync | le | 1 | 6 |
| `duo_missions` | sync | le | 1 | 5 |
| `events` | agenda, sync | altera,exclui,insere,le | 4 | 6 |
| `expenses` | compras, sync, dinheiro | exclui,insere,altera,le | 8 | 7 |
| `feedback` | casa | insere,le | 2 | 4 |
| `fuel_logs` | carro, sync | exclui,insere,le | 5 | 5 |
| `goal_entries` | sync, dinheiro, habitos | exclui,insere,altera,le | 4 | 7 |
| `goals` | compras, dinheiro, habitos | altera,exclui,insere,le | 4 | 7 |
| `house_contribs` | dinheiro, sync | exclui,insere,le | 8 | 5 |
| `house_posts` | sync, gamificacao | le,exclui,insere | 4 | 6 |
| `house_rewards` | — (o app não cita) | — | 1 | 2 |
| `house_seasons` | gamificacao | le | 1 | 0 |
| `house_trophies` | — (o app não cita) | — | 1 | 0 |
| `house_unlocks` | casa | le | 1 | 0 |
| `house_video_days` | — (o app não cita) | — | 1 | 0 |
| `house_video_rounds` | — (o app não cita) | — | 1 | 0 |
| `house_votes` | sync | le | 1 | 4 |
| `house_weeks` | casa, sync | insere,le | 5 | 5 |
| `households` | onboarding, casa, dinheiro | altera,le | 2 | 11 |
| `income_extras` | dinheiro, sync | altera,exclui,insere,le | 8 | 6 |
| `incomes` | dinheiro, sync | exclui,insere,le | 8 | 5 |
| `join_attempts` | — (o app não cita) | — | 0 | 0 |
| `league_groups` | — (o app não cita) | — | 0 | 0 |
| `members` | hoje, dinheiro, sync | altera,le | 2 | 10 |
| `movie_people` | filmes, sync | insere,le | 4 | 2 |
| `movies` | filmes, sync | altera,exclui,insere,le | 4 | 2 |
| `nfce_falhas` | — (o app não cita) | — | 0 | 0 |
| `notes` | sync, notas | insere,altera,exclui,le | 4 | 3 |
| `person_groups` | — (o app não cita) | — | 0 | 0 |
| `person_leagues` | — (o app não cita) | — | 0 | 0 |
| `person_trophies` | — (o app não cita) | — | 0 | 0 |
| `pockets` | dinheiro, sync | altera,exclui,insere,le | 1 | 1 |
| `precos_nota` | — (o app não cita) | — | 0 | 0 |
| `purchase_items` | — (o app não cita) | — | 1 | 8 |
| `purchases` | compras, dinheiro, sync | altera,exclui,le | 3 | 8 |
| `push_log` | — (o app não cita) | — | 0 | 0 |
| `push_queue` | — (o app não cita) | — | 0 | 0 |
| `push_subscriptions` | — (o app não cita) | — | 0 | 0 |
| `reward_claims` | — (o app não cita) | — | 1 | 2 |
| `settlements` | dinheiro, sync | exclui,insere,le | 6 | 5 |
| `shop_aisles` | compras, sync | insere,le | 4 | 5 |
| `shop_eans` | compras, sync | insere,le | 4 | 5 |
| `shop_others` | compras, sync | altera,exclui,insere,le | 7 | 6 |
| `shopping_items` | onboarding, compras, sync | insere,altera,exclui,le | 4 | 7 |
| `shopping_templates` | compras, sync | altera,exclui,insere,le | 1 | 6 |
| `store_events` | — (o app não cita) | — | 0 | 0 |
| `store_prices` | compras, sync | exclui,insere,le | 4 | 5 |
| `support_codes` | — (o app não cita) | — | 0 | 0 |
| `task_votes` | — (o app não cita) | — | 1 | 5 |
| `tasks` | casa, habitos, onboarding | altera,exclui,insere,le | 1 | 11 |
| `templates` | sync, tarefas | le,altera | 1 | 6 |
| `timed_alerts` | — (o app não cita) | — | 4 | 2 |
| `usage_daily` | — (o app não cita) | — | 0 | 0 |
| `usage_events` | observabilidade | le | 1 | 2 |
| `user_gifts` | — (o app não cita) | — | 1 | 0 |
| `user_origins` | — (o app não cita) | — | 0 | 0 |
| `user_plans` | sync | le | 1 | 0 |
| `user_state` | — (o app não cita) | — | 0 | 0 |
| `week_checks` | habitos, sync | insere,le | 4 | 2 |
| `write_quota` | — (o app não cita) | — | 0 | 0 |

## Modelo de segurança

- Toda tabela tem RLS; o acesso é por casa (`my_household()`) e, para dependentes, por permissão (`my_perm`). O cabeçalho `x-casa` só escolhe a casa: quem autoriza é a política (IA-086 pede conferir isso com testes no banco, ainda não feitos).
- Escrita sensível (pontos, ranking, papéis, moedas) só por função `SECURITY DEFINER` com limite de abuso.
- Função que soma ou adia recebe `p_op` e passa por `private.op_seen` (repetir não faz de novo).
- Testes de RLS e de funções rodam no banco local descartável (`supabase/tests`, workflow Banco): isolamento entre casas, `x-casa` forjado ignorado (IA-086), anotação particular, convite, concluir tarefa, permissões de `anon` e `private`.

## Como mudar o banco

Fluxo completo em [supabase/README.md](../../supabase/README.md#mudar-o-banco): migração nova em `supabase/migrations`, teste no banco local
(`npm run banco:zerar && npm run banco:testar`), tipos (`npm run banco:tipos -- --gravar`), PR, e **aplicar em produção só com o ok do Gus**
(um "ok" ao pedido que inclui a migração basta). Se a migração cria CHECK ou muda formato, confira o que o app grava (`npm run impact -- <tabela>`).

## v183 candidata — Planos Pessoais
Migração aditiva e privada, ainda não aplicada: 5 tabelas públicas com RLS de proprietário, ledger privado, extensão pg_jsonschema e RPC autenticada de gravação. A foto de produção de 24/11 permanece histórica. Veja [contrato e validações](../evolution/planos-pessoais-persistencia.md).

### Preferências de Planos Pessoais (v184, candidata)
`personal_plan_preferences`: leitura RLS por dono; escrita exclusivamente por `personal_plan_set_favorites` (wrapper invoker e implementação privada definer com search_path fixo). Lista de IDs de séries da mesma conta/plano, versão otimista, retry idempotente e cascata na exclusão. Sem valores de indicadores. Produção pendente; validar migração e tipos no gate Banco.

### Vínculos de hábitos (v185, candidata)
Tabela 82: `personal_plan_habit_links`, RLS por dono; RPC de vínculo prospectivo e leitura invoker com RLS de goals/goal_entries. Água, sono, corrida, estudo, calma e dias de treino, com unidades explícitas e frequência diária. Valores permanecem na fonte; registro manual no intervalo bloqueado por trigger. Validação e publicação pendentes.

### Exceções e lembretes privados (v186, candidata)
Tabelas 83 e 84: `personal_plan_day_overrides`, `personal_plan_reminder_settings`, RLS por dono, RPCs idempotentes. Claim exclusivo service_role, usa push_log com identificador hash e limite/silêncio; mensagem genérica sem nomes ou valores. Migração e deploy da Edge Function pendentes.

### Escala vinculada (v189, candidata à publicação)
85 tabelas em public. `personal_plan_schedule_links` tem RLS de conta própria, leitura autenticada e mutações somente pelo RPC versionado. Atualização explícita prospectiva, sem reescrever histórico; reconciliação automática adiada para pós-lançamento.
