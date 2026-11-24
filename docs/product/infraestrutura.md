# Infraestrutura e serviços

> Estado em 24/11/2026 (`main` 35ebd24). Fontes: `wrangler.jsonc`, `eas.json`, `app.json`, `.github/workflows/testes.yml`, `package.json`,
> o código (`src/dados/*`), a leitura de metadados do Supabase de produção ([banco.md](banco.md)) e a memória do projeto.
> Nenhum segredo aqui: só o **nome** de cada variável. Os valores ficam no `.env` (fora do git), no Workers Builds, no EAS e no Supabase.

## Quem faz o quê

| Serviço | Responsabilidade | Onde se configura | Limite e cuidado |
|---|---|---|---|
| **GitHub** (`Marcel-Assis/homya-app`) | código, documentação, CI (`Testes`), PRs | `.github/workflows/testes.yml` | o CI roda uma vez quando o PR sai do rascunho (e por "Run workflow"). **Merge na `main` publica a web** (Workers Builds) |
| **Supabase** (projeto de produção `homya-app`) | Postgres com RLS por casa, Auth (e-mail, Google, Apple), Storage (`avatars`, `backups`), Realtime, 7 Edge Functions, 16 agendamentos (pg_cron) | painel do Supabase; o SQL **não está versionado** em nenhum repositório (veja "Backend versionado") | é produção: só leitura de metadados sem o ok do Gus. Mudança no banco = migração aprovada pelo Gus |
| **Cloudflare Workers** (`homya-app`) | a web em homya.app (export estático do Expo, SPA) e o painel `admin.html` | `wrangler.jsonc`; no Workers Builds o comando `npm run build:web`, as `EXPO_PUBLIC_*` e o segredo `SENTRY_AUTH_TOKEN` | cada build leva ~5 min; mesclar de novo antes de terminar marca o anterior como "Skipped". A thread não vê o painel: o status vem por print |
| **Cloudflare R2** (`homya-backups`) | backup diário do banco (Edge Function `backup`, cron `casa-backup-diario`) | Cloudflare + segredo na função | — |
| **EAS / Expo** | builds do iOS e do Android (perfis `teste` e `producao`), envio às lojas, push pelo Expo | `eas.json`, `app.json` | mudar plugin nativo, ícone alternativo ou widget pede build novo das lojas |
| **App Store / Google Play** | distribuição, cobrança do Plus | App Store Connect, Play Console | Android da loja ainda sem `google-services.json` (push nativo); Google no TestFlight pede os clientes iOS/Android |
| **RevenueCat** | confirma a assinatura das lojas (`react-native-purchases`, `src/dados/loja.ts`) | painel RevenueCat; chaves `EXPO_PUBLIC_REVENUECAT_IOS` e `_ANDROID` | **não há a função `revenuecat` no Supabase de produção**: a assinatura não chegaria ao `user_plans` ([GAPS](../controle/GAPS.md)) |
| **Google AdMob** | anúncio nativo do Grátis (`react-native-google-mobile-ads`) | `app.json`; `flags.anuncios` no admin | o SDK ainda não entra (`SDK_DE_ANUNCIOS`): nada aparece |
| **Sentry** | erros (só celular fora do desenvolvimento e web em homya.app), source maps no build web | `src/dados/erros.ts`, `scripts/sourcemaps-sentry.js` | sai só o id da conta (`semDadosPessoais`) |
| **Cloudflare Turnstile** | captcha das telas de entrar na web | `EXPO_PUBLIC_TURNSTILE_SITE_KEY`, `src/components/Captcha*.tsx` | chave pública |
| **TMDB** | busca de filmes (Para assistir) pela Edge Function `filmes` | segredo na função | — |
| **Sefaz (NFC-e)** | itens da nota fiscal: o app instalado busca direto do celular; a web registra só pelo total (Sefaz RJ/SP bloqueiam servidores desde ~30/10) | `src/dados/regras/nota*.ts`, função `nfce` | decisão do Gus 02/11 |
| **Expo push / Web push** | avisos (Edge Function `push`, chamada pelo banco, com limite diário e silêncio 22h–7h) | `expo-notifications`, `public/sw` do web push | — |

## Variáveis de ambiente do app (nomes; todas públicas por natureza)

`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`,
`EXPO_PUBLIC_REVENUECAT_IOS`, `EXPO_PUBLIC_REVENUECAT_ANDROID`, `EXPO_PUBLIC_TURNSTILE_SITE_KEY`. Segredo só no build: `SENTRY_AUTH_TOKEN`.
A `service_role` do Supabase nunca entra no app nem no repositório.

## Ambientes

| Ambiente | Existe? | Observação |
|---|---|---|
| Produção (Supabase + homya.app + lojas) | sim | o único banco |
| Prévia da web por PR | sim (`previews` no `wrangler.jsonc`) | usa o banco de produção |
| CI (`Testes`) | sim | sem rede: os testes da web usam `testes-web/dados.js` e uma chave falsa |
| Banco de teste / staging | **não** (sem staging remoto) | a migração é testada no banco local antes; aplicar em produção segue com o ok do Gus |
| Banco local descartável (Supabase CLI + Docker) | **sim, desde 24/11** | `npm run banco:subir` e `banco:testar`; workflow `Banco` no CI ([supabase/README.md](../../supabase/README.md)) |

## Backend versionado no homya-app e ambiente descartável (executada em 24/11, ADR 0003)

> Executada com o ok do Gus em 24/11/2026: passos 1 a 5 abaixo em [supabase/](../../supabase/README.md). Só a linha de base nasceu em
> 24/11 (`20261124000000`), e não em 01/12 como previsto. O texto abaixo é o plano original, mantido como registro.

Situação: o banco de produção nasceu de uma cópia do PWA em 01/11 e recebeu migrações aplicadas pelo painel e pelo MCP. O registro de
migrações de produção não tem v166, v169, v172, v174, v176, v177, v179 e v180 ([banco.md](banco.md#divergências)), e nenhum repositório
guarda o SQL atual. O `casa-em-dia` está aposentado (regra do Gus: não mexer nele).

Proposta, em passos que o Gus aprova um a um:
1. **Foto do esquema** (sem dados): `supabase db dump --schema-only` (ou o mesmo pelo SQL de [banco/README.md](banco/README.md)) num PR do homya-app, em `supabase/schema/AAAAMMDD.sql`. Só leitura em produção.
2. **Linha de base**: `supabase/migrations/20261201000000_base.sql` = a foto. Daí em diante, migração nova = arquivo novo no homya-app, revisado no PR, aplicado com o ok do Gus.
3. **Ambiente descartável**: `supabase start` local e no CI (Docker) sobe o banco a partir das migrações; os testes de RLS e das RPCs rodam nele, sem tocar a produção. Alternativa paga: Supabase Branching por PR.
4. **Tipos**: `banco.tipos.ts` gerado do banco local no CI; um teste falha se o gerado diferir do versionado.
5. **Edge Functions** versionadas em `supabase/functions/` (hoje só existem no projeto), incluindo a `revenuecat` que falta.

Riscos: a foto inicial pode divergir em permissões e extensões (conferir com `pg_dump` + `supabase db diff`); o CI fica mais lento (o banco local leva 1 a 2 min).
Critério para começar: ok do Gus; depende do R0/R1 da auditoria (o mesmo problema). Ligado à decisão [ADR-0003](decisoes/0003-backend-versionado.md).
