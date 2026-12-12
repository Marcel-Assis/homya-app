# Operação (CI, deploy, lojas, backend) (`operacao`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: ci, deploy, cloudflare, workers, eas, testflight, play, loja, lojas, release, migração, supabase, backup, rollback. Consulta rápida: `npm run context -- operacao`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Integrações (3)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I40` | filmes → operacao | existente | A busca de filmes e séries chama a função filmes no banco (Edge Function), que fala com o TMDB. |
| `I41` | compras → operacao | existente | No celular, a página da nota é lida direto (notaPeloCelular); a função nfce do banco é o apoio. Na web, só o total. |
| `I44` | assistente → operacao | existente | A Edge Function homya-whatsapp recebe o webhook assinado da Meta, guarda na fila, trata com o motor da Mya (homya-mcp) usando o token delegado da pessoa e responde pela Cloud API (graph.facebook.com,… |

## Problemas conhecidos (1, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `F-023` | P2 | corrigido | Bloqueado no backend | Avisos de segurança do banco (senha vazada, search_path, tabelas sem regra) |

## Oportunidades de evolução (39)

Estados: em análise 37, planejada 2. Nada aqui está aprovado só por estar listado. Arquivo: [operacao.yaml](../../evolution/oportunidades/operacao.yaml).

- `EVO-05AINTEGRA-009` [em análise] - Migração gradual: mapear dados legados, preservar IDs, versionar snapshots, vínculos por título ambíguos…
- `EVO-BACKENDR0R-001` [em análise] O teste conservou as políticas SQL e a modelagem histórica, com usuários fictícios definidos em `regras.sql`.…
- `EVO-BACKENDR0R-002` [em análise] O snapshot histórico contém `account`, `agenda`, `backup`, `filmes`, `nfce`, `push` e `revenuecat`. A…
- `EVO-BACKENDR0R-003` [em análise] 1. **Recuperar a fonte autoritativa.** Solicitar os SQL posteriores à migração e um catálogo somente de…
- `EVO-BACKENDR0R-004` [em análise] 2. **Versionar num PR próprio.** Consolidar `supabase/migrations/`, `functions/`, `tests/`, configuração…
- `EVO-BACKENDR0R-005` [em análise] 3. **Manter duas camadas de teste.** Fixar versão de PostgreSQL/Supabase e imagens em CI. A camada rápida…
- `EVO-CFINALREPOR-005` [em análise; P0] Não lançar nesta semana. Resolver os 3 P0 (poucos dias), os P1 que são texto e configuração (F-004, F-005,…
- `EVO-CODEXHANDO-002` [em análise] - Sem segredos de produção, login real, chamadas de escrita a serviços reais, deploy, envio Sentry de…
- `EVO-CODEXHANDO-005` [em análise] Os testes devem importar código original e usar mocks do ambiente RN/Supabase, Promises controladas e timers…
- `EVO-CODEXREVIE-001` [em análise] Verificado que repositório Marcel-Assis/casa-em-dia possui supabase/functions/account/index.ts (blob…
- `EVO-CODEXREVIE-002` [em análise] Não esperar por iOS/backend para hotfix isolado IA-001/F-001, que já tem regressão e baixo acoplamento.…
- `EVO-F-023` [em análise; P2] Resolver F-023: Avisos de segurança do banco (senha vazada, search_path, tabelas sem regra)
- … +27 (veja o arquivo)

## Decisões do proprietário (1)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-001` Gus, 01/11/2026: com o ok do Marcel ou do Gus (um "ok" ao pedido que inclui a migração já basta, Gus 01/11). (main:CLAUDE.md#L8)
