# Passagem de desenvolvimento para Codex — 28/11/2026

## Missão
Conduzir Homya até uma versão candidata publicável na Apple App Store e Google Play. Marcel decidiu congelar a expansão dos Programas e priorizar as curadorias de lançamento. Trabalhar em lotes grandes com coordenação central e autonomia dentro das autorizações e regras de AGENTS.md. Não exigir "siga" para cada operação. Não transformar propostas de evolução em requisitos de lançamento.

## Contexto mínimo obrigatório
- AGENTS.md (canônico), HOMYA.md, docs/product/protocolo-ia.md.
- docs/product/curadoria/lancamento/plano.md e retomada-28-11.md (esta última está no PR #261); revisão-l1-sincronizacao.md (nome no repo: revisao-l1-sincronizacao.md).
- docs/product/roadmap.md, docs/product/catalogos/problemas.yaml, docs/controle/GAPS.md.
- Usar npm run context -- "<ID>" e npm run impact -- "<ID>" para carregar só o necessário. Respeitar padrões de interface, catalogação e testes.
- Este documento é instantâneo; sempre conferir estado atual dos PRs, main, banco e deploy antes de agir.

## Trabalho já executado
Main de referência: 0bc2a1165e5ba2ecf7611c18c2ec89690d3d4c7d. PRs #256–258 mesclados. Migrações v187 e v188 aplicadas, com validação de permissões/RLS; deploy web não confirmado independentemente. PR #239 mesclado (IA-009/051/058), mas catálogo precisa reconciliar evidência. #238 não mesclado, suas correções principais foram reaproveitadas em #261; não fazer merge cego de #238.

| PR | Head observado | Base/dependência | Estado |
|---|---|---|---|
| #260 | efc2a88220643d335a4625791ff59a750443965f | main | Documentação, Banco, Planos banco descartável e Testes aprovados; ainda não mesclado; v189 ainda não aplicada |
| #261 | 6acf84bf542d440763264fb73117d7985148b17a | #260 | L1 fila por conta; documentação/banco/curadoria verdes; Testes em curso. Reconciliar base depois de #260 |
| #262 | cd844d808f22e688837cce8828f87164c28a8b3f | main | L6 transparência comercial e ficha; regressão/documentação em curso |
| #263 | cb077f262483dd0c06929f23673b029efd76fc6a | main | L3 modo limite financeiro; regressão/documentação em curso |

#259 encerrado em favor de #260. #260 contém vínculo explícito, atualização manual e desvinculação, RLS, RPC, exportação e painel Gerenciar; 333 testes SQL aprovados no candidato e regressão integral verde no head acima. Não implementar reconciliador automático, troca pontual ou ampliar biblioteca antes de publicar. Confirme autorização de produção conforme AGENTS.md; autorização histórica do Marcel para migrações necessárias, commits, merges e deploys deve respeitar gates e escopo. Não confundir autorização técnica com aprovação de preço, layout novo, publicidade, políticas ou submissão das lojas. Migração exata: supabase/migrations/20261128180000_v189_planos_escala.sql. Verificar histórico/estado antes de aplicar; não repetir nem adulterar versões, pois timestamps de aplicação podem divergir dos arquivos.

## Ordem e paralelismo
1. Fechar #260: confirmar SHA/CI/base, estado v189 no projeto homya-app, aplicar apenas migração aprovada se ainda ausente e acesso autorizado; verificar RLS/permissões, mesclar com método merge e conferir deploy. Reconciliar #261 com main sem perder faixa privada de Programas. Fechar #238 só depois de comprovar substituição.
2. Coordenador distribui worktrees/agentes por arquivos e dependências; se não disponíveis, executar sequencialmente em branches isoladas. Não cancelar CI em andamento sem motivo; agrupar mudanças e integrar bases atualizadas. L1 é gate transversal para mutações de outros módulos.
3. L1: IA-078/079/080/081 em #261; pendentes IA-085 idempotência real por RPC, saída com pendências F-015, conflitos F-027, telemetria IA-105, callbacks e reconciliação. Revalidar achados históricos.
4. L2: IA-002/F-002 — recuperação de senha. Cliente usa PKCE, detectSessionInUrl na web, redirect https://homya.app/; não há PASSWORD_RECOVERY no provedor nem tela protegida. Verificar Supabase atual e dependência do verificador PKCE (mesmo aparelho/browser); escolher fluxo seguro suportado (inclusive recuperação cross-device se possível com token_hash e verifyOtp por template autorizado). Não aceitar simples query como autorização; guardar estado de recuperação só enquanto sessão válida, impedir acesso indevido às abas e troca de conta, sem log de tokens, sem senha persistida. Testar expiração, reutilização, erro, cancelamento e links reais. Não mudar templates/config de produção sem autorização e teste. IA-005/006 exclusão/revogação Apple: conferir função account versionada/deploy, preservar dados de outras pessoas e validar exclusão.
5. L3/L4: revisar IA-010/014–019/022/023/024/039/040/049/051/058/059/083/084 e demais riscos confirmados; priorizar integridade de dinheiro, saúde e registros, não paridade irrestrita. #263 apenas F-005 (limites), não fecha finanças. Não introduzir alegações médicas ou automações inseguras.
6. L5: acessibilidade, onboarding, feedback de erro, layout consistente, sem redesign amplo; aprovação visual conforme AGENTS.md. L6: #262 retira promessas comerciais indevidas; revisar preço/oferta real e RevenueCat webhook/entitlements, AdMob SDK/flags, consentimento, ficha/privacidade, suporte. Não ativar venda/ads sem decisão e testes sandbox. G1 RevenueCat deploy/segredo, G5 Android push e G4 testes em aparelho continuam condicionais. L7: versão/assinatura, build, testes iOS/Android, compra/restauro/exclusão reais em ambiente autorizado, screenshots, questionários, rollback e revisão de stores.
7. P0 = gates segurança, privacidade, dados, falhas críticas, requisitos lojas; P1 = usabilidade/ativação/desempenho e problemas relevantes já existentes; P2 = novas capacidades, expansão Programas, automações avançadas, integrações adicionais. Catálogo 150 registros históricos (138 abertos/10 corrigidos/2 refutados na consulta anterior), não contagem de bugs atuais; F e IA podem ser equivalentes. Inventário de propostas não é lista de bugs nem requisito aprovado.

## Critério de conclusão e operação
- Use npm run docs:sync antes das verificações, npm run verificar, testes de impacto e regressão final (-- --tudo). Tipos de banco gerados pelo CLI, não editar manualmente. Não enfraquecer gates ou marcar testes inexistentes como aprovados. Evitar teste amarrado a número de linha. Atualizar catálogos fonte e docs no mesmo lote.
- Verificar PRs atuais e resolver conflitos por merge/rebase controlado, sem sobrescrever mudanças de terceiros. PR draft primeiro, depois pronto e regressão integral no head final; merge método merge e CI verde; registro de SHA, testes, migração e deploy.
- Banco exclusivo homya-app (btxhdniugpyfmhtspiqj), não casa-em-dia. Segredos fora do Git; não consultar dados pessoais, não mexer em produção se faltarem acesso/autorizações. Banco descartável para SQL. Tratar envio às lojas como etapa com aprovação, não publicar automaticamente.
- Coordenador atualiza este documento (ou sucessor na main) ao fechar cada lote: achados realmente corrigidos com evidência, PRs/SHAs, validações, riscos, bloqueios externos e próxima ação. Se faltar credencial ou aparelho, registrar bloqueio e trabalhar nas outras frentes, sem inventar resultado.
- Objetivo final: candidata verificável às duas lojas, com gates P0/P1 resolvidos ou explicitamente aceitos pelo proprietário, plano de teste real e checklist de submissão. Não afirmar publicação antes da confirmação das lojas.

## Forma de trabalho
Codex assume a execução e o planejamento tático. ChatGPT fica para decisão de produto, revisão independente e estratégia quando necessário. Marcel recebe resumo por lote relevante, não por commit ou teste. Preservar AGENTS.md e aprovações existentes; pedir ao proprietário apenas decisões indispensáveis, credenciais via mecanismos seguros, mudanças de escopo/produção não autorizadas e validações físicas. Não precisar transferir mensagens de um agente ao outro: GitHub é fonte compartilhada.
