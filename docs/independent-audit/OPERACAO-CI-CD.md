# Operação técnica e publicação do Homya

24/11/2026. Revisão do aplicativo `35ebd247863ca21dfb2acd26e37479aede6a43ea`. O trabalho desta etapa é documental. A configuração ativa do Cloudflare, o ledger do Supabase e as regras do GitHub ainda precisam ser confirmados por seus titulares. Nenhuma publicação de aplicativo, migração de produção, alteração de integração ou merge foi executado.

## 1. GitHub e diagnóstico do 403

O Git por HTTPS consegue ler e escrever branches no repositório. A branch de IA-001/F-001 está no remoto. Já o `gh pr create` retorna `Post "https://api.github.com/graphql": Forbidden`. A prova independente é `curl https://api.github.com/`, sem credenciais, que retornou `CONNECT tunnel failed, response 403` e nenhum status HTTP da origem. O ambiente em execução está em rede restrita e `api.github.com` não consta da lista efetiva. **O bloqueio observado é no proxy antes do GitHub.** A permissão da identidade para criar PR ou fazer merge ainda precisa ser verificada depois de liberar o destino. A autenticação do Git por HTTPS não garante uma credencial para a API. [Evidência da tentativa anterior](IA-001-F-001.md)

### Ações do titular no Codex e GitHub

1. Nas configurações do ambiente Codex, abra o acesso à internet, mantenha o modo restrito e acrescente apenas `api.github.com` às regras existentes. Salve e aplique à sessão ou reabra com a configuração publicada, conforme as opções da interface. A lista efetiva deve manter o acesso Git e aos registries já configurados. Teste `curl -sS -o /dev/null -w '%{http_connect} %{http_code}\n' https://api.github.com/`: um HTTP retornado após o túnel permite investigar a API. Um novo 403 no túnel indica que a política ainda não foi aplicada.
2. Prefira instalar um GitHub App ou uma integração aprovada em **Settings → Applications / Installed GitHub Apps → Configure → Only select repositories**, selecionando apenas `Marcel-Assis/homya-app`. A integração precisa disponibilizar as operações desejadas ao Codex. Para uma GitHub App própria, configure em **Developer settings → GitHub Apps → Permissions & events → Repository permissions** os escopos da tabela seguinte e use credenciais de instalação de duração curta. Mantenha a chave do App no cofre/serviço que emite o token.
3. Se a integração não expuser essas operações, o titular pode criar um **fine-grained PAT com expiração** em **Settings → Developer settings → Personal access tokens → Fine-grained tokens**. Selecione o proprietário do repositório em **Resource owner**, marque **Only select repositories**, selecione `homya-app` e aplique os escopos específicos. Conceda o token via secret do ambiente para `GH_TOKEN` em `api.github.com`, se o destino/nome estiver disponível, ou via integração segura equivalente. Complete eventual aprovação exigida pelo proprietário. A interface do ambiente é o local para o valor. Git continua usando a autenticação HTTPS existente.
4. O executor verifica primeiro `gh api repos/Marcel-Assis/homya-app --jq .full_name` e `gh pr list --repo Marcel-Assis/homya-app`. Em seguida verifica se já existe PR para a branch do hotfix e usa `gh pr create --base main --head fix/ia-001-compras-sem-preco` para a validação não destrutiva, se ainda for necessário. Se houver erro HTTP após o túnel, registre o status e a mensagem sem headers de autorização. Um 401 indica credencial recusada. Um 403 ou 404 após o túnel exige verificar escopo, instalação no repositório, política/SSO e identidade. Apenas a abertura efetiva confirma escrita de PR.

| Operação | Acesso mínimo proposto |
|---|---|
| Ler fonte e refs | `Metadata: read` e `Contents: read`. Git pelo proxy continua suficiente para o fluxo atual. |
| Publicar branch e commit por API/credencial própria | `Contents: write` apenas neste repositório. Mudanças em `.github/workflows/` exigem permissão de workflow aplicável à credencial e ao caminho de push. Delegue esse escopo separadamente para o PR de CI, se necessário. |
| Abrir e atualizar PR | `Pull requests: write` e acesso de leitura ao repositório. |
| Ler checks e ações | `Checks: read`, `Commit statuses: read` e `Actions: read` conforme a API usada. `Actions: write` somente para um controlador autorizado a disparar ou reexecutar workflows. |
| Merge autorizado | `Contents: write` e identidade aceita nas regras de branch. Use a API de merge com SHA esperado ou `gh pr merge --match-head-commit SHA` após revisão e aprovação explícita, respeitando a política da branch. |
| Configurar rulesets, integrações ou secrets | Responsável pela conta/repositório faz a configuração inicial. O executor e a CI diária dispensam escopos administrativos. |

Configure **Settings → Rules → Rulesets** ou **Branches → Branch protection rules**, conforme o plano do repositório. Alvo `main`, exigir PR, uma aprovação independente, status obrigatório da CI com nome estável, revisão de mudanças novas, bloquear force push e exclusão e manter o agente fora de bypass. Proteja workflows, configurações de deploy e migrações com revisão de responsáveis, conforme recursos do plano. Mantenha merge manual/autorizado até aprovar uma política específica de automerge ou fila. Depois, permita que GitHub conclua automaticamente um PR já autorizado quando todos os gates passarem. Para o hotfix existente, há também um caminho de revisão pela interface. [Comparação IA-001/F-001](https://github.com/Marcel-Assis/homya-app/compare/main...fix/ia-001-compras-sem-preco?expand=1) · [Permissões de API](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens)

## 2. Cloudflare, integração e escolha do publicador

O código declara Worker `homya-app`, assets em `dist`, fallback SPA, `workers_dev`, URLs de preview e bloco `previews`. O LEIA-ME descreve Workers Builds, `npm run build:web` e `npx wrangler deploy`. O build injeta os valores públicos do Supabase também em `dist/config.js`, remove os source maps de `dist` e pode fazer upload ao Sentry quando o token está presente. O upload do Sentry é tolerante a falhas no script atual. O lockfile do app não fixa o Wrangler usado por `npx wrangler`. [Wrangler](https://github.com/Marcel-Assis/homya-app/blob/35ebd24/wrangler.jsonc) · [Build web](https://github.com/Marcel-Assis/homya-app/blob/35ebd24/LEIA-ME.md#L552)

**Confirmação inicial do titular.** Entre em **Cloudflare → Workers & Pages → homya-app → Settings → Builds**, veja repositório, conta, diretório raiz, production branch, comandos de build/deploy/preview, filtros de branches e último build. Em **Deployments** registre versão e SHA do último deploy em cada ambiente. Em **Settings → Domains & Routes**, confira qual Worker atende `homya.app`. Em **Variables and secrets** e no ambiente de build, registre apenas nomes e onde estão configurados. Confirme também **GitHub → Settings → Applications → Installed GitHub Apps → Cloudflare → Configure**, com acesso só ao repositório. Compartilhe uma captura redigida ou esses valores não sensíveis. Se conceder leitura em vez da captura, restrinja ao recurso e à conta necessários para consultar configuração e builds. Os arquivos versionados não provam que a conexão ou o deploy automático estejam ativos. [Configuração do Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)

### Publicação após merge

É possível de duas formas. Workers Builds nativo pode aceitar `main` como branch de produção e promover automaticamente com `wrangler deploy`. O modo `wrangler versions upload` gera uma versão e URL sem promover tráfego. A proposta para o Homya é **usar GitHub Actions como único publicador de produção**, encadeando testes e deploy para o mesmo SHA. Um push em `main` executa CI, gera o artefato de produção com configuração protegida e só pode promover após os gates e a política de autorização. Separe o build que lê o código do job com a credencial de deploy. O segundo consome apenas o artefato dessa execução e aciona a configuração Wrangler revisada. Registre SHA, hash do artefato, versão Cloudflare, destino e execução GitHub. Serialize deploys por ambiente, revalide o SHA da `main` antes da promoção e evite cancelar um rollout iniciado.

1. Começar com workflow de produção desabilitado ou disparo explícito e, quando disponível, **Settings → Environments → production → Deployment branches and tags**, restringindo a `main` e adicionando revisor independente. Se o plano não suportar a proteção exigida, mantenha promoção no processo manual autorizado até existir gate equivalente.
2. Após aprovação da transição, desativar a promoção automática pelo Workers Builds de produção antes de ligar a do Actions. Use upload de versões sem promoção ou desconecte o build de produção conforme necessidade. Confirme no painel que só um fluxo pode promover. Mantenha o Workers Builds no Worker de preview/staging, se for útil.
3. Depois de ensaiar smoke, atualização PWA e rollback em staging, o titular pode autorizar uma política recorrente na qual merge elegível em `main` autoriza deploy automático. Antes dessa autorização, cada release depende de aprovação explícita. Falhas de teste, verificação de destino ou smoke interrompem a promoção ou acionam o procedimento de recuperação autorizado. [Builds, versões e promoção](https://developers.cloudflare.com/workers/ci-cd/builds/)

## 3. Preview e staging

| Ambiente | Gatilho e isolamento |
|---|---|
| Preview de PR | Workers Builds em Worker de não produção com `npx wrangler preview`, ou job equivalente com escopo de não produção. Ativar só para branches confiáveis, sem segredos para código de forks. Validar URL de preview, política de acesso, limpeza quando o PR fechar e quota. Começar com fixtures ou projeto de teste segregado. `previews` e `preview_urls` sozinhos não certificam esse isolamento. |
| Staging | Worker próprio `homya-app-staging`, hostname dedicado em `workers.dev` ou subdomínio separado e Supabase de staging com dados fictícios. Acionar por promoção explícita de SHA ou branch protegida. Controlar o acesso por Cloudflare Access ou proteção equivalente quando aplicável a cada hostname. |
| Produção | Worker `homya-app` e domínio atual. Secrets disponíveis somente ao pipeline protegido. Sem deploy a partir de PR, fork ou estágio de teste. |

No Cloudflare, o titular cria/seleciona o Worker de staging e configura o hostname, a integração e as permissões. Em **Settings → Builds** desse Worker, define raiz, branch e comandos e configura as variáveis de build de preview/staging. Para previews nativos, configura **Previews Base** e os valores de build separadamente. `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_ANON_KEY` ficam embutidas no bundle e no painel. Use somente chaves públicas do projeto de teste e valide o destino do bundle antes da publicação. Ajuste redirects do Supabase Auth, Turnstile e OAuth apenas para os domínios de teste pretendidos, além de e-mail, push, Sentry e webhooks de teste. Evite que regras genéricas de redirect ou serviço atinjam produção. [Workers Environments](https://developers.cloudflare.com/workers/ci-cd/builds/advanced-setups/) · [Previews](https://developers.cloudflare.com/workers/previews/configuration/)

### Credenciais de publicação

- **Workers Builds.** O titular conecta a GitHub App do Cloudflare somente ao repositório e administra a credencial no próprio Cloudflare. O preset automático pode incluir escrita em KV, R2 e rotas. Para este app de assets, prefira token ajustado ao necessário com **Workers Scripts: Edit** na conta alvo e os escopos de leitura exigidos pelo modo de integração. Conceda **Workers Routes: Edit** apenas na zona necessária se o pipeline for responsável por alterá-las. A configuração inicial de DNS e rotas pode ficar com o titular. O token de Workers Scripts pode abranger os Workers da conta. Use conta separada para não produção quando a fronteira da conta for necessária.
- **Actions como publicador.** Em **Cloudflare → My Profile → API Tokens → Create Token → Custom token**, restrinja conta, permissões e expiração. Teste a combinação no staging e acrescente acesso por erro concreto. Em cada **GitHub → Settings → Environments**, grave `CLOUDFLARE_API_TOKEN` como secret e `CLOUDFLARE_ACCOUNT_ID` como variável. Use credenciais diferentes para staging e produção. Deixe `SENTRY_AUTH_TOKEN` opcional e restrito ao upload de source maps do projeto correspondente, sem conceder acesso à conta Sentry inteira. Não adicione chaves Supabase `service_role` aos builds do PWA.
- **Supabase.** CI local usa credenciais descartáveis geradas pelo stack local. Para staging remoto, o titular cria projeto separado e configura Auth, providers e integrações de teste. Use credencial de migração restrita a esse destino e armazenada em secret do job autorizado, com rotação. O agente não precisa de token de administração da organização nem de conexão ao banco de produção para o trabalho atual. [Tokens do Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/#api-token)

## 4. GitHub Actions a cada atualização

O workflow `.github/workflows/testes.yml` roda só em `ready_for_review` e `workflow_dispatch`. O primeiro PR de infraestrutura deve manter um check de nome estável, como `Testes / testes`, e usar:

```yaml
on:
  pull_request:
    branches: [main]
    types: [opened, synchronize, reopened, ready_for_review]
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
concurrency:
  group: testes-${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: true
```

Rodar `npm ci` no Node versionado, `npm run tipos`, lint e Jest, seguido de export web e Playwright/Chromium com fixtures e bloqueio de chamadas externas. Fixar Playwright e Wrangler pelo lockfile em PR próprio. Separar testes executados e TODOs no relatório e preservar logs/screenshots de falha como artefatos sem dados privados. Sem `pull_request_target` para executar código do PR com privilégios. Impedir que builds de PR leiam o ambiente de produção. Medir tempo real da compilação para ajustar timeout. Provar disparo abrindo um PR de teste e enviando um segundo commit, antes de tornar o check obrigatório. Se usar merge queue, incluir `merge_group` e validar o check para esse SHA. Para o job de release, usar concorrência própria e não herdar o cancelamento de CI acima. [Workflow atual](https://github.com/Marcel-Assis/homya-app/blob/35ebd24/.github/workflows/testes.yml) · [Eventos do GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#pull_request)

## 5. Backend versionado e reconciliação

A base histórica `casa-em-dia@38d717d` já passou por replay das 151 migrações até v165 e pela suíte de regras em PostgreSQL 17 isolado. As oito tabelas e 13 RPCs faltantes são diferenças entre catálogos versionados, não falhas confirmadas do deploy atual. Inclua também colunas, contratos e semânticas posteriores, como `purchases.private`, bolsos, recorrência e rotinas. Tipos gerados não são fonte de DDL, RLS, grants ou definição de função. [Inventário exato e evidências](BACKEND-R0-R1.md)

1. O titular localiza migrations pós-v165, versões das Edge Functions e metadados de deploy e disponibiliza referências Git ou artefato de **schema apenas**, revisado e sanitizado. Se o material só existir no projeto implantado, o próprio titular fornece a exportação aprovada por processo separado, sem linhas, credenciais, configurações secretas ou acesso direto do agente ao banco de produção.
2. Criar PR do backend com `supabase/migrations`, `supabase/functions`, testes SQL, seeds fictícias, configuração local e documentação de proveniência. Preferir recuperar deltas originais e seus IDs. Se estiverem irrecuperáveis, propor baseline reconciliado só para instalações novas, com manifesto de equivalência e plano separado para ledger de projetos existentes. Não preencher a lacuna com SQL inferido só dos tipos.
3. Reproduzir v165 e aplicar os deltas somente no ambiente descartável. Comparar schema normalizado incluindo schemas públicos e privados autorizados, assinaturas/returns, constraints, índices, triggers, grants, RLS, Realtime, Storage e jobs. Gerar tipos do banco descartável e executar diff com `src/dados/banco.tipos.ts`. Conferir as 8 tabelas e 13 funções nominalmente com o inventário e explicar diferenças restantes.
4. Executar as regras históricas e testes de contrato no stack Supabase efêmero com contas fictícias de mesma casa, casa distinta, dependente e revogado. Cobrir leitura/escrita, RPC, Realtime e Storage com respostas esperadas. Simular serviços externos. Exigir esses checks para mudanças de backend. Publicação de migrações é pipeline separado, com autorização, backups e estratégia compatível com rollback do app.

## 6. Pós-deploy, rollback e autorização

- **Antes da promoção**, registrar versão ativa conhecida como boa e manter artefato testado. Verificar host, SHA, destino Supabase, ausência de source maps e artefato íntegro. Preparar `version.json` com SHA para diagnóstico e validar sua resposta JSON, pois o fallback SPA pode retornar HTML com HTTP 200.
- **Após promover**, confirmar a versão Cloudflare e o SHA servidos, HTTPS, tipos de conteúdo e cache de `/`, rota profunda, manifesto, service worker, JS com hash e páginas de privacidade/exclusão. Validar CSP, resposta do painel/config sem expor valores e monitorar erros e latência. Em staging, executar também navegador limpo e sessão com service worker da versão anterior, atualização offline → online, rota profunda e rollback. Em produção, smoke público somente leitura, sem login ou escrita sintética até autorização específica.
- **Falha de smoke**, parar a fila de releases e identificar diferenças entre versão ativa, caches e backend. Inicialmente, responsável autorizado seleciona a versão conhecida em **Workers & Pages → homya-app → Deployments** ou executa `wrangler rollback VERSION_ID` com conta e Worker conferidos. A política futura pode permitir rollback automático apenas para falhas objetivas e repetidas, para o ID bom registrado e somente sem incompatibilidade de schema. Reexecutar smoke, conferir a propagação e avisar a operação.
- **Caches e dados.** `public/sw.js` mantém HTML anterior durante revalidação, e chunks com hash podem faltar em abas abertas após deploy/rollback. Ensaiar bundle anterior/novo e retenção de assets em staging, verificando comportamento de clientes existentes. Rollback do Worker não restaura Supabase ou recursos externos. Mudanças de banco devem ser compatíveis com a versão anterior durante a janela de rollback, com expansão/contração em releases separados. Snapshot/recuperação de dados e reversão de banco exigem autorização própria. [Rollback do Worker](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/) · [Versões de assets](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/)

## Ordem proposta e dependências do titular

| Etapa | Ação do titular | O que o executor pode conduzir após a liberação |
|---|---|---|
| Agora | Liberar `api.github.com` e conectar identidade de escopo limitado. Compartilhar configuração redigida do Workers Builds e deployments. | Verificar acesso de PR, abrir o PR do hotfix sem merge e propor PR isolado de CI. |
| Antes de exigir CI | Confirmar ruleset e responsáveis pela revisão. Conceder privilégio de edição de workflow apenas onde necessário. | Validar nova execução por commit no PR, tornar o check estável e documentar evidências. |
| Antes de publicar staging | Criar/dedicar Worker e Supabase de teste, configurar destinos e tokens separados e autorizar o primeiro deploy de teste. | Configurar previews, testar integração e ensaiar release/rollback sem dados reais. |
| Antes de certificar backend | Fornecer fontes pós-v165, catálogo sanitizado e proveniência das funções. | Reconciliar migrations e validar versões e políticas no stack descartável. |
| Antes de ativar produção | Autorizar troca de publicador, ambientes, política de merge/deploy e critérios de rollback. | Usar um único pipeline auditável, automatizar verificações e promover apenas conforme a autorização. |

A IA assume execução e manutenção dentro desses controles. Administração de contas, concessão/revogação de acesso e autorização de produção permanecem com os responsáveis.
