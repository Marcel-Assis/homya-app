# Rastro de `audit/operacao-ci-cd:docs/independent-audit/OPERACAO-CI-CD.md`

Autor: Codex (validação executável). Branches que têm o arquivo: audit/operacao-ci-cd.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 3 | paragrafo | 24/11/2026. Revisão do aplicativo `35ebd247863ca21dfb2acd26e37479aede6a43ea`. O trabalho desta etapa é documental. A configuração ativa do… | EVO-OPERACAOCI-001 |
| 7 | paragrafo | O Git por HTTPS consegue ler e escrever branches no repositório. A branch de IA-001/F-001 está no remoto. Já o `gh pr create` retorna `Post… | EVO-OPERACAOCI-002 |
| 11 | item | 1. Nas configurações do ambiente Codex, abra o acesso à internet, mantenha o modo restrito e acrescente apenas `api.github.com` às regras… | EVO-OPERACAOCI-003 |
| 12 | item | 2. Prefira instalar um GitHub App ou uma integração aprovada em **Settings → Applications / Installed GitHub Apps → Configure → Only select… | EVO-OPERACAOCI-004 |
| 13 | item | 3. Se a integração não expuser essas operações, o titular pode criar um **fine-grained PAT com expiração** em **Settings → Developer… | EVO-OPERACAOCI-005 |
| 14 | item | 4. O executor verifica primeiro `gh api repos/Marcel-Assis/homya-app --jq .full_name` e `gh pr list --repo Marcel-Assis/homya-app`. Em… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 18 | tabela | ¦ Ler fonte e refs ¦ `Metadata: read` e `Contents: read`. Git pelo proxy continua suficiente para o fluxo atual. ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 19 | tabela | ¦ Publicar branch e commit por API/credencial própria ¦ `Contents: write` apenas neste repositório. Mudanças em `.github/workflows/` exigem… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 20 | tabela | ¦ Abrir e atualizar PR ¦ `Pull requests: write` e acesso de leitura ao repositório. ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 21 | tabela | ¦ Ler checks e ações ¦ `Checks: read`, `Commit statuses: read` e `Actions: read` conforme a API usada. `Actions: write` somente para um… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 22 | tabela | ¦ Merge autorizado ¦ `Contents: write` e identidade aceita nas regras de branch. Use a API de merge com SHA esperado ou `gh pr merge… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 23 | tabela | ¦ Configurar rulesets, integrações ou secrets ¦ Responsável pela conta/repositório faz a configuração inicial. O executor e a CI diária… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 25 | paragrafo | Configure **Settings → Rules → Rulesets** ou **Branches → Branch protection rules**, conforme o plano do repositório. Alvo `main`, exigir… | EVO-OPERACAOCI-006 |
| 29 | paragrafo | O código declara Worker `homya-app`, assets em `dist`, fallback SPA, `workers_dev`, URLs de preview e bloco `previews`. O LEIA-ME descreve… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 31 | paragrafo | **Confirmação inicial do titular.** Entre em **Cloudflare → Workers & Pages → homya-app → Settings → Builds**, veja repositório, conta,… | EVO-OPERACAOCI-007 |
| 35 | paragrafo | É possível de duas formas. Workers Builds nativo pode aceitar `main` como branch de produção e promover automaticamente com `wrangler… | EVO-OPERACAOCI-008 |
| 37 | item | 1. Começar com workflow de produção desabilitado ou disparo explícito e, quando disponível, **Settings → Environments → production →… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 38 | item | 2. Após aprovação da transição, desativar a promoção automática pelo Workers Builds de produção antes de ligar a do Actions. Use upload de… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 39 | item | 3. Depois de ensaiar smoke, atualização PWA e rollback em staging, o titular pode autorizar uma política recorrente na qual merge elegível… | EVO-OPERACAOCI-009 |
| 45 | tabela | ¦ Preview de PR ¦ Workers Builds em Worker de não produção com `npx wrangler preview`, ou job equivalente com escopo de não produção.… | EVO-OPERACAOCI-010 |
| 46 | tabela | ¦ Staging ¦ Worker próprio `homya-app-staging`, hostname dedicado em `workers.dev` ou subdomínio separado e Supabase de staging com dados… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 47 | tabela | ¦ Produção ¦ Worker `homya-app` e domínio atual. Secrets disponíveis somente ao pipeline protegido. Sem deploy a partir de PR, fork ou… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 49 | paragrafo | No Cloudflare, o titular cria/seleciona o Worker de staging e configura o hostname, a integração e as permissões. Em **Settings → Builds**… | EVO-OPERACAOCI-011 |
| 53 | item | - **Workers Builds.** O titular conecta a GitHub App do Cloudflare somente ao repositório e administra a credencial no próprio Cloudflare.… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 54 | item | - **Actions como publicador.** Em **Cloudflare → My Profile → API Tokens → Create Token → Custom token**, restrinja conta, permissões e… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 55 | item | - **Supabase.** CI local usa credenciais descartáveis geradas pelo stack local. Para staging remoto, o titular cria projeto separado e… | EVO-OPERACAOCI-012 |
| 59 | paragrafo | O workflow `.github/workflows/testes.yml` roda só em `ready_for_review` e `workflow_dispatch`. O primeiro PR de infraestrutura deve manter… | EVO-OPERACAOCI-013 |
| 61 | codigo | ```yaml on: pull_request: branches: [main] types: [opened, synchronize, reopened, ready_for_review] push: branches: [main]… | sem proposta: bloco de código/evidência bruta (log ou JSON de execução) |
| 76 | paragrafo | Rodar `npm ci` no Node versionado, `npm run tipos`, lint e Jest, seguido de export web e Playwright/Chromium com fixtures e bloqueio de… | EVO-OPERACAOCI-014 |
| 80 | paragrafo | A base histórica `casa-em-dia@38d717d` já passou por replay das 151 migrações até v165 e pela suíte de regras em PostgreSQL 17 isolado. As… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 82 | item | 1. O titular localiza migrations pós-v165, versões das Edge Functions e metadados de deploy e disponibiliza referências Git ou artefato de… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 83 | item | 2. Criar PR do backend com `supabase/migrations`, `supabase/functions`, testes SQL, seeds fictícias, configuração local e documentação de… | EVO-OPERACAOCI-015 |
| 84 | item | 3. Reproduzir v165 e aplicar os deltas somente no ambiente descartável. Comparar schema normalizado incluindo schemas públicos e privados… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 85 | item | 4. Executar as regras históricas e testes de contrato no stack Supabase efêmero com contas fictícias de mesma casa, casa distinta,… | EVO-OPERACAOCI-016 |
| 89 | item | - **Antes da promoção**, registrar versão ativa conhecida como boa e manter artefato testado. Verificar host, SHA, destino Supabase,… | EVO-OPERACAOCI-017 |
| 90 | item | - **Após promover**, confirmar a versão Cloudflare e o SHA servidos, HTTPS, tipos de conteúdo e cache de `/`, rota profunda, manifesto,… | EVO-OPERACAOCI-018 |
| 91 | item | - **Falha de smoke**, parar a fila de releases e identificar diferenças entre versão ativa, caches e backend. Inicialmente, responsável… | EVO-OPERACAOCI-019 |
| 92 | item | - **Caches e dados.** `public/sw.js` mantém HTML anterior durante revalidação, e chunks com hash podem faltar em abas abertas após… | EVO-OPERACAOCI-020 |
| 98 | tabela | ¦ Agora ¦ Liberar `api.github.com` e conectar identidade de escopo limitado. Compartilhar configuração redigida do Workers Builds e… | EVO-OPERACAOCI-021 |
| 99 | tabela | ¦ Antes de exigir CI ¦ Confirmar ruleset e responsáveis pela revisão. Conceder privilégio de edição de workflow apenas onde necessário. ¦… | EVO-OPERACAOCI-022 |
| 100 | tabela | ¦ Antes de publicar staging ¦ Criar/dedicar Worker e Supabase de teste, configurar destinos e tokens separados e autorizar o primeiro… | EVO-OPERACAOCI-023 |
| 101 | tabela | ¦ Antes de certificar backend ¦ Fornecer fontes pós-v165, catálogo sanitizado e proveniência das funções. ¦ Reconciliar migrations e… | EVO-OPERACAOCI-024 |
| 102 | tabela | ¦ Antes de ativar produção ¦ Autorizar troca de publicador, ambientes, política de merge/deploy e critérios de rollback. ¦ Usar um único… | EVO-OPERACAOCI-025 |
| 104 | paragrafo | A IA assume execução e manutenção dentro desses controles. Administração de contas, concessão/revogação de acesso e autorização de produção… | sem proposta: contexto, evidência ou método (sem ação proposta) |
