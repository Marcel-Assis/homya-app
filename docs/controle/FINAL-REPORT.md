# Relatório final: Homya documentado para trabalho com IAs (24/11/2026)

Branch `docs/product-knowledge-architecture`, base `main` 35ebd24. **Sem merge, sem deploy, sem mudança em `src/`, no banco ou na infraestrutura.**

## Entregáveis (seção 20)
| # | Entregável | Onde | Estado |
|---|---|---|---|
| 1 | Base de conhecimento modular | [docs/product/](../product/README.md) | pronto |
| 2 | Documento central | [HOMYA.md](../../HOMYA.md) | pronto |
| 3 | Catálogo de funcionalidades | [catalogos/funcionalidades/](../product/catalogos/funcionalidades/) (154) | pronto; `regras_estado` explícito em todas; regras com evidência em 47 de 60 dos módulos priorizados, o resto parcial ou não verificado ([cobertura-semantica.md](cobertura-semantica.md), GAPS D1) |
| 4 | Catálogo de personalizações | [personalizacoes.yaml](../product/catalogos/personalizacoes.yaml) (28) | pronto |
| 5 | Catálogo de integrações | [integracoes.yaml](../product/catalogos/integracoes.yaml) (43: 32 da auditoria + 11 achadas) | pronto; `verificacao` campo a campo nas 36 existentes; falha, offline e desfazer lidos em 8 (D2) |
| 6 | Inventário recursivo | [inventario.md](../product/inventario.md), [COVERAGE.json](COVERAGE.json) | pronto (rotas, janelas, arquivos, tabelas, funções) |
| 7 | Documentos técnicos e de negócio | os 21 temas em docs/product | pronto |
| 8 | Mapas navegáveis | [mapa-modulos.md](../product/mapa-modulos.md), páginas dos 38 módulos | pronto (gerados) |
| 9 | Ferramentas de contexto | `npm run context` (com modo compacto para arquivo:linha), `impact`, `docs:check`, `docs:gerar`, `index`, `verificar`, `medir-sessao.py` | pronto, com 25 testes (negativos, determinismo e às cegas incluídos) |
| 10 | Scripts | `scripts/contexto/` (+ `diagnostico.js`, `medir-contexto.js`, importador das auditorias não destrutivo com 17 testes) | pronto |
| 11 | AGENTS.md / CLAUDE.md revisados | [revisao-instrucoes.md](revisao-instrucoes.md) | pronto: 34,2 KB → 7,7 KB carregados sempre |
| 12 | Protocolo de investigação | [protocolo-ia.md](../product/protocolo-ia.md) | pronto |
| 13 | Diagnóstico de arquitetura | [diagnostico.md](../product/arquitetura/diagnostico.md) | pronto |
| 14 | Plano de modularização | [plano-modularizacao.md](../product/arquitetura/plano-modularizacao.md) | proposta, não executada |
| 15 | Metodologia de medição | [medicao-contexto.md](../product/medicao-contexto.md) | pronto; tempo e qualidade com IAs reais não medidos (D7) |
| 16 | Protocolo de manutenção | [manutencao.md](../product/manutencao.md) | pronto |
| 17 | Matriz de cobertura | [REQUIREMENTS.md](REQUIREMENTS.md), [COVERAGE.json](COVERAGE.json) (estrutural), [cobertura-semantica.md](cobertura-semantica.md) (semântica) | pronto |
| 18 | Backend e infraestrutura | [banco.md](../product/banco.md), [infraestrutura.md](../product/infraestrutura.md) | pronto (só metadados) |
| 19 | Base de evolução | [docs/evolution/](../evolution/README.md) (523 importadas + 2 manuais, rastro de 2.268 trechos, fontes fixas por SHA, IDs estáveis) | pronto; recuperação e campos parciais (R26.2, R26.4) |
| 20 | Relatório final | este arquivo | pronto |

## Revisão independente (24/11)
A revisão pediu mudanças em quatro pontos; cada pedido virou uma linha `RV` em [REQUIREMENTS.md](REQUIREMENTS.md), com a evidência, e a resposta ponto a ponto está em
[revisao-adversarial.md](revisao-adversarial.md#revisão-independente-do-pr-228). Em uma frase: a importação ficou não destrutiva com IDs estáveis; o docs:check trava
o que é novo e errado e roda a cada envio; as ferramentas acham a linha exata e dizem quando custam mais; as regras e integrações têm estado explícito e evidência.

## Economia de tokens das IAs (24/11)
Medido nesta sessão: 553 chamadas, 143,7 mi de tokens lidos do cache; o piso estimado (menor contexto × chamadas) é 46%, um proxy, e token de cache não é o limite do plano.
Entraram `npm run verificar` (4 verificações numa chamada, ~311 caracteres), AGENTS.md menor (Expo sob demanda), regras de fluxo e
`medir-sessao.py`. Detalhe, estimativas e limites: [economia-de-tokens.md](../product/economia-de-tokens.md). Decisão do Gus: tirar o casa-em-dia do projeto (~12 mil tokens por chamada). A comparação antes × depois fica para tarefas reais futuras (D7).

**Não é completude integral:** as lacunas semânticas (D1, D2, D5, D7, D11) e os 10 requisitos parciais continuam explícitos; o CI `Testes` precisa estar verde no SHA final antes de qualquer merge.

## Números verificados
- Código: 422 arquivos em `src/` (68.471 linhas), 4.139 símbolos (mais os membros dos hooks), 67 rotas, 112 janelas, 114 arquivos de teste.
- Catálogos: 154 funcionalidades, 43 integrações, 28 personalizações, 150 problemas (147 sem evidência de correção na main, 2 corrigidos só numa branch, 1 refutado), 78 decisões + 4 ADRs, 525 oportunidades (523 importadas, 2 manuais).
- Cobertura estrutural (ligado · justificado · só pelo módulo): rotas 67 · 0 · 0; janelas 93 · 19 · 0; tabelas 33 · 32 · 10; funções do banco 38 · 103 · 22; arquivos 341 · 133 · 82; **0 sem classificação**. "Só pelo módulo" é cobertura fraca, contada à parte (antes era somada às justificadas).
- Cobertura semântica: regras de 45 funcionalidades lidas no código, 11 parciais, 86 não verificadas, 12 agrupadoras; `verificacao` explícita em todas as integrações existentes ([cobertura-semantica.md](cobertura-semantica.md)).
- Banco de produção (metadados, 24/11): 75 tabelas com RLS, 226 funções, 230 gatilhos, 153 índices, 16 cron, 7 Edge Functions; as 8 tabelas e 13 funções do R0/R1 existem.
- Requisitos: **144**: 134 concluídos, 10 parciais, 0 bloqueados, 0 N/A; pedidos da revisão independente: 20, 17 concluídos e 3 parciais ([REQUIREMENTS.md](REQUIREMENTS.md)).

## Testes e verificações
- `npm run tipos`, `npm run lint`: sem erro. `npx jest __tests__/contexto.test.ts`: 25/25. `python3 -m unittest discover -s scripts/contexto/importacao`: 17/17. `npm run docs:check`: 0 erros (avisos: a dívida aceita contada e o ciclo `Instalar` ↔ `LigarAvisos`, real). `docs:gerar --conferir`: nada muda.
- O workflow Documentação roda tudo isso a cada envio ao PR, sem deploy.
- A suíte inteira roda no CI quando o PR sair do rascunho (regra do projeto); nenhum arquivo de `src/` mudou.
- Varredura de segredos e dados pessoais no diff: nada achado.
- Reconhecimento: 12 casos, todos acham a funcionalidade e o símbolo com linhas ([testes-reconhecimento.md](../product/testes-reconhecimento.md)).
- Medição (9 casos, 4 métodos): contra a leitura de arquivos inteiros, as buscas amplas caem de ~27–157 mil para ~2–18 mil tokens estimados, com o gabarito completo (16/16). Contra `rg -n` com leitura seletiva (4/16 do gabarito), o `context` custa menos em 4 dos 6 casos amplos e **mais** em 2; em problema já localizado só o modo compacto compete (~600 caracteres). A medida antiga (~2–12 mil) subestimava e foi corrigida.

## Limites
- Análise estática: rotas e nomes em string só "por texto"; uso por JSX entra só pelo texto do importador; o SQL do banco não está no repositório.
- Classificação de temas e de trechos "sem proposta" é por palavra-chave; dos 1.406 trechos sem proposta, 287 são estruturais (linhas de índice, cabeçalhos, log) e 1.119 ficaram de fora por falta de verbo de ação; desses, os 59 com marcador foram revisados um a um por IA (conferência humana pendente), os 1.060 sem marcador não.
- Regra escrita sem ler o código fica sem evidência e diz de onde veio; nenhuma regra ganhou evidência sem o símbolo ter sido lido.
- Nada aqui foi reproduzido de novo no aparelho; os estados de problema vêm das auditorias e do Codex.

## Decisões que são do Gus
1. A função `revenuecat` não existe no Supabase de produção (G1): antes de ligar o Plus no celular.
2. Versionar o banco no homya-app com um ambiente descartável ([ADR 0003](../product/decisoes/0003-backend-versionado.md)).
3. Aceitar a nova forma das instruções (AGENTS.md único, padrões de tela e regras de módulo sob demanda) ([ADR 0002](../product/decisoes/0002-estrutura-da-documentacao.md)).
4. Se e quando seguir o plano de modularização (M0–M7), encaixado no roadmap R0–R14.

## Próximos passos sugeridos
Nova revisão independente do PR; com o ok, mesclar (só documentação e ferramentas; a web não muda). Depois: G1 e G2, o experimento com IA real (D7) e cada thread passa a escrever as regras com evidência e as notas do módulo que tocar.
