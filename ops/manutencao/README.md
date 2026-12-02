# Manutenção pública do Homya — runbook

DEC-M-012, 01/12/2026. Marcel aprovou página pública temporária em homya.app e ambiente privado lab.homya.app (nome candidato), em substituição ao bloqueio massivo de Auth neste momento. Não é suspensão de contas nem bloqueio de API. O Worker é separado do homya-app, não depende do Expo, não lê Supabase, não altera dados, não executa logout, não apaga filas ou caches. Não publicar com o merge normal. Configuração manual no Cloudflare pelo proprietário; nenhuma alteração de domínio realizada nesta sessão.

## Pré-requisitos e verificação

- Confirmar no painel que homya.app está ligado ao Worker homya-app como Custom Domain (o wrangler.jsonc do app usa static assets e previews; configuração de domínio real não é comprovada pelo arquivo). Se for outra topologia, não aplicar a rota cegamente: registrar configuração e adaptar.
- Registrar configuração anterior (rotas, domínios, Access, aliases, DNS e versão do app). Não remover DNS/domínio existente ou conectar repositório à publicação automática do Worker de manutenção.
- Definir endereço **público de atendimento** real e monitorado, testado, para portabilidade, suporte e exclusão de conta. Não expor e-mail de acesso do proprietário sem decisão expressa. O Worker exige SUPORTE_EMAIL válido; não inserir valor no Git. O texto da página de exclusão substitui o link de login que deixaria de funcionar, e orienta verificação de identidade sem solicitar senha.
- Testar node --check ops/manutencao/worker.mjs e node --test ops/manutencao/testar-worker.mjs (Node 22; sem npm install). CI específico não publica. A regressão do aplicativo não é substituída.

## 1. Preparar ambiente privado antes de expor domínio

1. No Cloudflare Zero Trust / Access, configurar política Allow para o e-mail autorizado pelo proprietário, com One-time PIN ou provedor aprovado. Aplicar ao destino lab.homya.app antes de liberar a URL. Não usar segredo em parâmetro de URL, token no frontend ou e-mail hardcoded.
2. No Worker homya-app existente, Settings / Domains & Routes, adicionar Custom Domain lab.homya.app, se disponível. Não alterar homya.app ainda. Proteger também workers.dev, URLs de versão e previews com Access (proteção de Worker/hostname e política específica, conforme configuração vigente) ou desativar endpoints desnecessários. Verificar que o e-mail correto é o único admitido e que outros endereços não contornam o gate. Se Access exigir autenticação do Worker original inclusive em chamadas internas, validar legal passthrough antes do corte. Não expor preview com banco produtivo sem proteção.
3. Validar login original no app, incluindo Turnstile, redirect de Auth (Supabase URL Configuration) e provedores Google/Apple conforme usados. Nova origem não compartilha localStorage, cookies, fila offline ou service worker de homya.app. Não apagar dados locais; sincronizar operações pendentes antes do corte quando possível, não confundir ausência da fila na nova origem com perda de dados. Não adicionar URL curinga ou enfraquecer autenticação. O gate Access protege a hospedagem e não substitui o Auth/RLS do Homya. Não usar dados de outras contas nos testes.
4. Em janela anônima, confirmar lab exige Access, e o proprietário consegue passar pelo Access e autenticar no Homya. Testar aliases alternativos. Só prosseguir quando houver acesso funcional privado.

## 2. Criar Worker independente

Cloudflare Dashboard → Workers & Pages → Create application → Worker (Hello World) → nome homya-manutencao. Criar/deploy inicial sem rota em homya.app. Em Edit code, substituir o código por worker.mjs e salvar/deploy. Em Settings / Variables and Secrets, adicionar SUPORTE_EMAIL (texto público do canal de atendimento). Em Bindings, adicionar Service binding HOMYA_ORIGEM para o Worker homya-app, ambiente de produção atual. A página não consulta API; a binding encaminha exclusivamente caminhos públicos conhecidos. Não incluir chaves do Supabase, secrets de serviço, dados de usuários ou URL privada no código.

Testar URL temporária controlada antes da rota pública (se habilitar workers.dev para teste, desabilitar depois). GET /, /entrar, /tarefas, /voce e /admin.html mostram manutenção; /privacidade e /termos retornam documento público correto (redirecionamentos somente dentro do fluxo público); /excluir-conta apresenta canal alternativo funcional; /icons/logo.svg e /sw.js preservam tipo e conteúdo corretos. GET /_expo/static/qualquer.js retorna 404, POST 405, HEAD sem corpo. Conferir HTTPS, visual móvel, tema escuro, foco, contraste, links de atendimento e nenhum script do app carregado. Se binding/Access bloquear documentos, não publicar; ajustar o caminho legal sem expor a origem. Não aprovar somente pelo teste Node (binding mock, não integração Cloudflare).

## 3. Ativar página pública

Em homya-manutencao → Settings / Domains & Routes → Add → Route (não Custom Domain) → zona homya.app → padrão homya.app/*. Conferir precedência e outras rotas (incluindo www se estiver ativo), manter o Worker homya-app e Custom Domain subjacente intactos. Uma Route pode executar antes de um Worker ligado por Custom Domain. Se painel indicar conflito, parar e revisar; não remover origem para forçar. Não criar redirecionamento permanente 301. A página responde 200/no-store/noindex para que o SW atual possa atualizar cache de navegação (ele só aceita 2xx); documentos legais e arquivos públicos específicos são encaminhados, não todas as rotas. O noindex é temporário e deve desaparecer no retorno. O Worker não envia cabeçalhos de cookies/autorização nem query para origem. Não substituir /sw.js por script que apague caches ou localStorage.

Verificar em navegador novo e PWA previamente instalado, online e offline, com rotas diretas; o SW anterior pode mostrar cache antigo até atualizar, e offline pode continuar mostrando dados locais. Sessões Supabase, chamadas diretas de API, dispositivos já abertos, push e filas não são bloqueados por este Worker; não afirmar acesso universalmente bloqueado. Para bloqueio real de API/Auth retomar plano de transicao-dados.md com testes, autorização de escopo e sem perda de dados. Não enviar dados privados para suporte antes de verificar identidade.

## 4. Reverter

Remover somente a Route homya.app/* de homya-manutencao (e rotas adicionais que foram criadas para manutenção). Conferir domínio original, /sw.js, login e fluxo de leitura/gravação autorizado, páginas legais, cache online e fila do PWA. Não excluir Worker homya-app ou alterar banco/DNS. Manter proteção privada de lab/aliases até decisão explícita. Desligar Worker de manutenção se não houver tráfego; não remover histórico do PR. Registrar evidência e hora de ativação/rollback no execucao.md, sem e-mails, IDs de conta ou tokens.

## Fontes oficiais Cloudflare

- https://developers.cloudflare.com/workers/configuration/routing/custom-domains/ — Route na frente de Custom Domain
- https://developers.cloudflare.com/workers/configuration/routing/routes/
- https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/
- https://developers.cloudflare.com/workers/configuration/cloudflare-access/
- https://developers.cloudflare.com/workers/configuration/routing/workers-dev/

Estado: código preparado, verificação CI/Cloudflare e configuração manual pendentes; produção inalterada. Nenhuma dependência nova, banco, conta ou credencial modificada.

## Acesso temporário H1 no próprio homya.app — 02/12/2026 (substitui proposta de subdomínio)
O titular rejeitou app.homya.app. Botão Acessar Homya aponta para /acesso-homya. Access protege SOMENTE o caminho exato homya.app/acesso-homya, política Allow com e-mails individuais autorizados, One-time PIN, duração de sessão 1 hora (não mais longa). Não tocar configuração do Lab, previews ou worker atual. A raiz continua pública. Após validar assinatura RS256, issuer de equipe fixo, AUD exclusivo H1, email allowlist, tipo app, sub e validade máxima de uma hora, Worker define cookie __Host-homya-h1 HttpOnly Secure SameSite=Lax Path=/ com o JWT verificado, e responde 303 para /. O próprio Worker verifica esse JWT em cada requisição H1, inclusive assets e URLs diretas. Não confiar em cabeçalho fora da entrada ou cookie booleano. Não transmitir JWT/cookies ao binding H1. E-mails não ficam no Git/HTML/logs. Sem redirecionamento para outro subdomínio de app. A autenticação intermediária Access pode visitar o domínio da equipe Cloudflare; volta automaticamente a homya.app.

Configuração do Worker homya-manutencao (preservar SUPORTE_EMAIL e HOMYA_ORIGEM):
- H1_ACESSO_PRIVADO=false até validação da aplicação Access.
- H1_ACCESS_ISSUER=https://<equipe>.cloudflareaccess.com (Team domain real; sem barra final).
- H1_ACCESS_AUD=Application Audience (AUD) da nova aplicação Access, 64 hex; não usar AUD Lab.
- H1_ACCESS_EMAILS=lista exata dos e-mails autorizados separados por vírgula, configuração privada; manter sincronizada com política Access. Não inserir e-mails de terceiros em PR. Remoção do e-mail nessa configuração bloqueia imediatamente novos requests ao Worker; JWT pode continuar válido até exp se remover só na política. Não incluir endereço próprio sem aprovação específica.
- H1_ACESSO_PRIVADO=true somente após configurar e revisar os demais valores, código testado e Access ativo. /sair-homya limpa cookie local sem revogar sessão H1/Access; reentrada pode dispensar OTP enquanto Access tiver sessão válida. Em caso de remoção, revogar sessões Access e revisar a allowlist.

Proteção do PWA: durante flag true, /sw.js usa versão temporária sem interceptação/cache de navegações e assets, com eventos push/notificationclick preservados; no-store em respostas de aplicação. Não apagar caches, IndexedDB, filas, localStorage ou inscrição push. Um SW antigo pode continuar servindo app já carregado ou offline até atualizar: confirmar update e nova navegação em navegador instalado; não prometer bloqueio de conteúdo já baixado nem revogação de sessões/API Supabase. Offline temporariamente indisponível após update. Não exigir limpeza de dados dos usuários. Reverter flag restaura SW anterior pela binding. Cache Rules Cloudflare não devem forçar cache no apex; validar headers e sem vazamento entre navegador autorizado e anônimo.

Ordem: (1) criar aplicação Self-hosted, hostname homya.app, path /acesso-homya, Allow Emails exatos, PIN e sessão 1h; não aplicar ao apex inteiro. (2) conferir AUD/issuer e política; Worker ainda desligado. (3) após CI, substituir código do Worker homya-manutencao pelo arquivo único worker.mjs, configurar variáveis acima; não mudar roteamento existente, H1 ou Lab. (4) validar com visitante anônimo, e-mail não autorizado, autorizado, deep links, assets, OAuth H1, PWA atualizado e cabeçalhos no-store; testar desligar flag. Não considerar pronto até validação remota. Documentação oficial: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/ e https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/application-token/. Sem nova dependência nem DDL. Testes Node com assinatura RSA real fixture e JWKS mockado; não validam infraestrutura Cloudflare. H1 Auth/RLS permanecem exigidos; não concede admin.
