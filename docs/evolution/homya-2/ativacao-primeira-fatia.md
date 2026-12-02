# Ativação privada da primeira fatia H2 — roteiro e gates

**Estado: três migrações aplicadas; preparação do Worker separado autorizada em 02/12/2026. Publicação fechada ainda não executada; build ativo e flag não autorizados.** Projeto único permitido: homya-2 (tfqhesvkpmleiligoekr), sa-east-1, PostgreSQL 17.12. Não tocar H1, main, dados de usuários, bindings do domínio público ou config Auth via CLI.

## Pré-aplicação (somente leitura)
- Confirmar projeto ACTIVE_HEALTHY e ref exata, 1 conta confirmada, 0 anônimas, 0 flags H2, 0 tabelas de negócio, 0 papéis H2 e histórico vazio. Conferido nesta sessão. Sem ler e-mail, senha, token ou outros dados pessoais.
- Security advisor: WARN auth_leaked_password_protection (proteção de senha vazada desativada); performance sem avisos. Ver [orientação do Supabase](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). Não contratar plano nem aceitar risco em nome do titular. Confirmar senha longa, exclusiva, Access protegido e plano de mitigação; não solicitar senha pelo chat.
- Aprovação dos PRs #306/#307, tipos gerados byte a byte, 69 pgTAP, duas concorrências, Auth HTTP e teste SDK real. Revalidar SHA e checks finais; revisar privilégios em schema gerenciado e limites da consulta/recorte. Confirmar backup/restauração disponível e preservar Auth.
- Verificar Access de identidade exclusiva no Lab e bloqueio de cadastro anônimo/público pelo painel remoto. O teste local não comprova a configuração remota.

## Aplicação (somente após autorização específica do titular)
Escopo da autorização: **aplicar apenas as três migrações H2**, mantendo flag desligada, sem ativar interface, sem importar H1. Usar arquivos canônicos da branch de desenvolvimento aprovada, validar bytes SHA256 e registrar versão real do histórico. Não usar config push, SQL avulso para DDL, migration repair, db reset remoto nem comandos do H1.

| Migração | SHA256 |
|---|---|
| 20261201210728_primeira_fatia.sql | 647ff4f83f186bdbd31abbbbd1d308a642eff9d64923ef2079daf4469baeb549 |
| 20261201212132_executor_primeira_fatia.sql | 6c8708ed714677146405ef0437f0815684beb75eb1d610361b38bb35ee85664a |
| 20261201223149_transporte_primeira_fatia.sql | 0cda3ef5d217589a413b4ac055a3b946e37bc0b4a62efca884d704506e6e10a5 |

Executar ordenadamente por ferramenta de migração com alvo explicitamente H2; se histórico/resultado divergir, interromper, não repetir DDL nem improvisar rollback. Em caso de falha parcial, registrar estado real e propor migração corretiva auditada. Não excluir tabelas nem usuários. Sem dados de negócio ainda, mas a conta existente deve ser preservada.

## Pós-aplicação (sem flag)
- Conferir histórico das três versões, seis tabelas, constraints e índices, RLS em todas, papel NOLOGIN/NOBYPASSRLS, grants mínimos, dois RPCs públicos INVOKER, privados com search_path fixo, nenhuma permissão de CRUD direto para anon/authenticated/service_role. Verificar as funções privadas de Auth e gate não acessíveis aos clientes.
- Advisors security/performance novamente; comparar tipos do remoto ao schema canônico se houver meio autorizado. Verificar ausência de dados e integridade da conta existente.
- Confirmar negativas API com chave publicável e sem sessão, via Lab privado e conta real apenas quando titular estiver disponível. Não pedir credenciais no chat.
- Aprovação separada para habilitar app_metadata.homya_h2 exclusivamente na conta confirmada do titular. Não habilitar signup. Confirmar login e leitura via SDK, depois criar tarefa de teste explicitamente aprovada, concluir/reabrir/reagendar e verificar recarga e logout. Aprovação visual/rota/deploy separada; não alterar domínio público.
- Interrupção segura: retirar flag H2 via ação administrativa autorizada e revogar sessão, desabilitar hospedeiro privado; manter dados e diário para recuperação. Não apagar dados para “reverter”.

## Limites atuais
E2EE não implementado; AES-GCM local protege o diário contra leitura casual, não XSS/dispositivo comprometido/limpeza de navegador. Contas H1 não migradas. Recorrência, retenção/limpeza de recortes e recibos, backup/exportação, IA e design definitivo não entram nesta primeira fatia. Aguardar gates antes de afirmar uso real.

## Aplicação autorizada e executada — 01/12/2026 23:07 BRT (02/12 UTC)
O titular aprovou explicitamente a aplicação exclusiva das três migrações H2, sem liberar flag, migrar H1 ou publicar. PR #306 e3bf0ba passou checks finais e foi mesclado em homya-2/revisao-gemini-mvp em c405c8d3f1f8767ebd361b023fa411277829a732; #307 653d2f6 passou todos os workflows, inclusive SDK Chromium real 46787580830/job 143141445508. Preflight H2 ACTIVE_HEALTHY PG17.12, 1 conta confirmada, 0 flags, 0 tabelas, 0 papel e histórico vazio. Hash SHA256 dos três arquivos conferido antes de aplicar; blob SHA verificado na segunda e terceira. Aplicadas ordenadamente via MCP apply_migration no projeto tfqhesvkpmleiligoekr. Cada retorno success:true; list_migrations conferido após cada etapa.

| Arquivo canônico testado | Versão registrada pelo MCP no remoto | Nome |
|---|---|---|
| 20261201210728_primeira_fatia.sql | 20261202020732 | primeira_fatia |
| 20261201212132_executor_primeira_fatia.sql | 20261202020752 | executor_primeira_fatia |
| 20261201223149_transporte_primeira_fatia.sql | 20261202020757 | transporte_primeira_fatia |

A ferramenta de aplicação atribui timestamps próprios. O conteúdo é o mesmo; o histórico remoto tem exatamente essas três entradas. **Não executar db push, migration repair ou reaplicar arquivos com timestamps antigos.** Antes de novas migrações, reconciliar nomes de arquivos locais às versões registradas, preservando bytes e hashes e validando rebuild/upgrade em CI; não alterar história remota. Nenhuma reconciliação executada neste lote.

Pós-aplicação (somente leitura): 1 conta confirmada, 0 flags H2, 0 registros de negócio; 6/6 tabelas RLS=true, nenhum privilégio de SELECT/INSERT/UPDATE/DELETE para anon/authenticated/service_role; executor NOLOGIN, NOBYPASSRLS, NOSUPERUSER e sem CREATE no schema privado; 9 funções com search_path vazio, 2 RPCs públicos INVOKER somente authenticated, wrappers privados restritos com gate, helpers Auth não acessíveis a clientes. Advisor segurança mantém WARN auth_leaked_password_protection, sem novo alerta de segurança; performance INFO unindexed_foreign_keys (FK composta historico_tarefas_titular_id_operacao_id_tarefa_id_revisao_fkey) e 6 unused_index esperados em banco vazio. Não excluir índices nem aplicar nova migração sem revisão. [Segurança de senha](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection); [FK sem índice](https://supabase.com/docs/guides/database/database-linter?lint=0001_unindexed_foreign_keys). Disponibilidade de backup remoto não comprovada pela integração; preservar conta e não executar DDL destrutivo. Login real do titular, configuração efetiva de signup/anônimo no remoto, exposição Data API, Access e autorização/flag ainda não validados. Nenhum dado H1, usuário, flag, segredo ou publicação alterados.

## Reconciliação dos arquivos canônicos
Os três arquivos foram renomeados exclusivamente no Git para as versões reais registradas pelo Supabase. Mesmos blobs e SHA256, nenhuma mudança de conteúdo ou nova aplicação. Mapeamento histórico anterior preservado; a partir deste lote os nomes canônicos são os abaixo. CI verifica nomes/bytes e rebuild/SDK. Não executar db push remoto sem preflight e autorização.

- `20261202020732_primeira_fatia.sql` — SHA256 `647ff4f83f186bdbd31abbbbd1d308a642eff9d64923ef2079daf4469baeb549`
- `20261202020752_executor_primeira_fatia.sql` — SHA256 `6c8708ed714677146405ef0437f0815684beb75eb1d610361b38bb35ee85664a`
- `20261202020757_transporte_primeira_fatia.sql` — SHA256 `0cda3ef5d217589a413b4ac055a3b946e37bc0b4a62efca884d704506e6e10a5`

## Configuração candidata da entrada privada
EntradaLabH2 + resolverEntradaLabH2: somente web na origem https://lab.homya.app, flag de build EXPO_PUBLIC_HOMYA_H2_HABILITADO literalmente true, chave EXPO_PUBLIC_HOMYA_H2_CHAVE_PUBLICAVEL sb_publishable_, endereço do projeto H2 fixo. Nenhum fallback H1, query string, token ou segredo no build. Janela inicial 31 dias civis a partir de hoje no fuso America/Sao_Paulo (decisão provisória MVP pessoal, não preferência permanente). Sem registro de rota, sem deploy, sem alteração de env real. Antes de ligar: o layout raiz atual importa cliente H1 e registra PWA/Sentry no módulo; NÃO apenas inserir componente dentro do SessaoProvider. Projetar seleção de entrada antes de carregar H1 (bundle/entry separado ou bootstrap lazy validado), verificar ausência de requests H1/cache/SW/telemetria H1 no Lab. Guard do cliente não substitui Access nem flag server-side. Layout candidato segue design existente; publicação exige aprovação.

FK advisor: historico_tarefas já tem UNIQUE(titular_id,operacao_id), prefixo seletivo da FK composta e encontra no máximo um registro para a combinação; índice adicional integral pode ser redundante. Não criar automaticamente nem remover índices sem EXPLAIN/volume e revisão. INFO não bloqueia MVP de uma conta; revisar quando modelar crescimento. Sem quarta migração.

## Candidata de hospedagem isolada
Decisão técnica provisória: gerar dist-lab com apps/homya-lab/entrada.ts, HTML/CSS mínimos e Core/Auth/diário reais. Não importa Expo Router, UI RN, H1, SW ou Sentry; UI web provisória reaproveita regras/controlador sem duplicar persistência. Build esbuild pinado 0.25.12 fora das dependências, workflow Lab web isolado, artefato fechado. Config wrangler.lab.jsonc para Worker independente homya-lab, sem rotas/domínio vinculados, workers_dev/preview_urls false; _headers usa configuração estática Cloudflare (https://developers.cloudflare.com/workers/static-assets/headers/), CSP sem eval/inline e connect somente H2, no-store/noindex. Nada publicado. Para ativar, aprovação do titular para Worker separado e mover apenas domínio lab.homya.app mantendo Access, verificar política e ausência de bypass, não mudar homya.app/H1. Navegador anteriormente visitou Lab com H1: SW antigo pode interceptar navegação antes do JS; exigir limpeza manual APENAS da origem lab.homya.app antes da primeira sessão, sem apagar H1 ou diário H2 em uso. Entrada bloqueia se controller ativo; não registra SW nem apaga storage. Teste artefato simula origens via Playwright e verifica sem rede/login em host público, ativação literal, artefato sem H1; não prova Cloudflare Access remoto. Build, testes e revisão visual pendentes.

## Gate de publicação privada — execução assistida pelo titular
Evidência 6e8baa1: Lab web isolado 46796167705/job 143170680545 aprovado, 51 módulos, 242265 bytes fechado e 242286 ativo; SDK web 46796167712/job 143170680566 aprovado. Banco H1, H2 descartável e Docs verdes. Full 46796167671 falhou exclusivamente lint sonarjs/no-unenclosed-multiline-block em workspacePrimeiraFatia.ts:95, corrigido com bloco explícito. Regressão final ainda pendente.

Publicação exige decisão explícita do titular para Worker independente e vínculo do domínio privado. Não há integração Cloudflare conectada neste chat; não presumir acesso à conta. Preferir primeiro publicar **artefato fechado**, sem domínio e sem URLs alternativas, após CI verde. Workflow Lab web isolado produz ZIP homya-lab-fechado (retenção 7 dias). Não publicar ZIP de fixture ativa ou artefato de SHA antigo.

Checklist de publicação:
1. Confirmar PR consolidado na branch de desenvolvimento, SHA exato e CI verde; manter main e Worker homya-app intactos.
2. Criar Worker separado homya-lab (não substituir homya-app). Config candidata wrangler.lab.jsonc, assets dist-lab, workers_dev=false e preview_urls=false, sem routes. A publicação do pacote fechado pode ser feita por upload estático do artefato aprovado ou Wrangler apontando exclusivamente para essa configuração; não usar wrangler.jsonc legado.
3. Configurar Access de hostname exato lab.homya.app, política Allow apenas identidade do titular, negar outros, sem Bypass. Não desligar Access existente. A proteção deve estar efetiva antes de vincular o domínio. Usar proteção por hostname e conferir Worker-level se disponível; não criar nova política permissiva de conta inteira.
4. Após autorização de mudança de hospedagem: desvincular SOMENTE lab.homya.app do Worker H1 e vincular ao homya-lab. Cloudflare pode exigir remover a associação anterior antes da nova. Não tocar homya.app, Worker de manutenção, bindings, previews H1, DNS de outros serviços ou registros de e-mail. Se falhar, manter Lab indisponível protegido, não abrir bypass.
5. Testar navegador sem sessão Access, titular autorizado e identidade não autorizada; conferir todos os caminhos, inclusive /lab.js, /lab.css, no-store e CSP nos headers reais, ausência de outros hostnames, /sw.js não disponível. Artefato fechado deve indicar indisponibilidade mesmo após Access. Não afirmar garantia antes de testar.
6. Ativação separada: build a partir do SHA aprovado com EXPO_PUBLIC_HOMYA_H2_HABILITADO=true e EXPO_PUBLIC_HOMYA_H2_CHAVE_PUBLICAVEL do H2 (somente chave publicável sb_publishable_, nunca sb_secret/service_role). Não usar chave H1. Instalar esbuild@0.25.12 em pasta externa e NODE_PATH para npm run build:lab; sem dependência nova de produção. Sem token/segredo no Git, logs ou conversa. Não permitir publicação automática a cada PR.
7. Autorizar flag homya_h2 exclusivamente para a única conta confirmada H2 após validar Access e identidade. Não registrar nova conta, não migrar H1. Titular entra pessoalmente, verifica agenda vazia, depois teste funcional com item de teste autorizado.
8. Antes do primeiro login, limpar somente dados antigos da origem lab.homya.app se necessário (não homya.app, não diário H2 depois de uso). Um SW legado pode responder offline antes de novo JS; validar navegador limpo e navegador previamente usado. Não prometer eliminação remota de caches. Não armazenar senha no chat.
9. Interrupção: desativar flag, revogar sessão se autorizado, publicar pacote fechado e manter Access; não apagar dados. Se houver necessidade de reverter domínio, restaurar configuração anterior somente mediante aprovação, sem abrir Lab publicamente.

Fontes oficiais conferidas: https://developers.cloudflare.com/workers/configuration/cloudflare-access/ ; https://developers.cloudflare.com/workers/configuration/routing/custom-domains/ ; https://developers.cloudflare.com/workers/configuration/routing/workers-dev/ ; https://developers.cloudflare.com/workers/ci-cd/builds/configuration/ ; https://developers.cloudflare.com/workers/static-assets/get-started/ . Configuração real e disponibilidade de upload estático pelo painel ainda não comprovadas.

## Retomada autorizada em 02/12/2026 — pacote fechado
Marcel autorizou a preparação de homya-lab preservando lab.homya.app privado, Access e H1. Artefato confirmado no GitHub: [run 46797569969](https://github.com/Marcel-Assis/homya-app/actions/runs/46797569969), ID 15564581969, digest sha256:e1b883e5d6d6b59b5d3b8e1cdc2969b068ac3b567ac3883c0cab588afe005a36, 66827 bytes, expira 09/12/2026 02:47 UTC, head 0213456b8c9d3b3d7f8530ead19b8ff14bfc617f. Validar ZIP antes de extrair (macOS: shasum -a 256 homya-lab-fechado.zip); apenas index.html, lab.js, lab.css, _headers. Não trocar por build ativo. Se usar Wrangler, extrair em dist-lab de pasta de trabalho isolada e usar exclusivamente wrangler.lab.jsonc do SHA aprovado. Não habilitar Workers.dev nem Preview URLs, não adicionar domínio até confirmar Access. Se interface de upload criar URL pública automática, não prosseguir por essa via. Não há conector Cloudflare disponível; a criação, a inspeção de Access e o vínculo continuam manuais. Não foi feita alteração de infraestrutura.
