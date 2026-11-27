# Plano de lançamento — direção de 26/11/2026

Direção solicitada pelo responsável: publicar o Homya o quanto antes, com curadoria concluída, melhorias necessárias antes do lançamento e evolução gradual depois. Não equivale a aprovação de layout, mudança em banco/produção, preço, ativação comercial ou merge. Publicação exige GO do responsável.

## Baseline

- main `bcaae2d`: catálogo registra 150 achados (138 abertos, 10 corrigidos, 2 refutados); não é nova certificação.
- PR #234 `a108916`: Documentação e Testes verdes; 116 suítes, 985 aprovados, 1 TODO, 986 descrições reconciliadas, zero divergências, 75 telas web claro/escuro e rolagem. Prova #237: 10 suítes de Compras, 170/171 (1 TODO), verde e fechada sem merge. PR #233 `d6190b3`: Curadoria e Documentação verdes. Main intacta. Proteção nativa desativada; revisão manual do SHA e da base.
- Acervo: 3.002 propostas, 354 frentes, 7.133 secundárias, 13.429 evidências; 82 variantes e 188 evidências separadas. Estrutura aprovada, semântica pendente.

## Revisão integral, não implementação integral

Executar `python3 scripts/contexto/curadoria/triagem.py --saida /tmp/triagem-lancamento.csv` para gerar exatamente uma linha por proposta nominal com chaves, prioridades originais/propostas, vínculos abertos diretos/indiretos dos grupos de gate, estados dos demais achados e fila candidata. CI verifica a geração. O CSV é um derivado de trabalho; a fonte é o inventário preservado. A triagem não muda prioridades, não deduplica e não decide o prazo automaticamente.

| Fila | Critério de ordem de revisão |
|---|---|
| 01-revisao-gate | P0 ou vínculo direto a achado aberto de gate selecionado |
| 02-revisao-pre-lancamento | P1 ou vínculo indireto a achado aberto de gate selecionado |
| 03-revisao-sem-prioridade | Sem prioridade e sem regra anterior |
| 04-revisao-evolucao | Demais casos, ainda sujeitos a revisão |

Os grupos de achados são seleção inicial explícita no script, não um novo catálogo. Revisar TODAS as filas: ausência de referência selecionada não prova ausência de risco. O vínculo direto é documental, não equivalência. Variantes PM serão revisadas com PA relacionadas, fora do denominador. Não somar F/IA equivalentes como problemas independentes.

## Pacotes executáveis (ordem de trabalho)

| Pacote | Escopo de referência | Aceitação e dependências |
|---|---|---|
| L0 | R0: CI, acervo, índices, rollback | CI verde no SHA e base a integrar; autorização explícita; sem bypass |
| L1 | R1/R2: IA-078–081/085/105, F-015/027; revalidar IA-020/050/061/069/077, F-023 | Isolamento A/B, patch em envio, retry e 409, armazenamento, logout; banco local e rede instável. Depende L0 |
| L2 | R3: IA-002/005/006/068, F-002 | Login, recuperação válida/expirada/reusada, exclusão e revogação quando aplicável, exportação essencial. Depende L1 |
| L3 | R4: IA-009/010/014–019/022/083, F-005/006; revalidar IA-001/F-001 | Cálculos, quantidades, bolsos, transações, NFC-e, reversão e ausência de perda; cliente e banco. Depende L1 |
| L4 | R5/organização: IA-012/023/024/039/040/043/048/049/051/056/059/062/064/084 | Vínculos por ID, recorrência, histórico, segurança de registros de saúde. Depende L1 |
| L5 | R7/R11: IA-087/089/090/093/094/102/103/104, F-010/016/017/018 | Primeiro valor solo/casa, acessibilidade, navegação, estados vazios, métricas sem conteúdo sensível; aprovação visual. Depende L1–L4 |
| L6 | R6: IA-003/004/007/008/098–101, F-003/004/007/008, G1 de GAPS | Oferta real, direitos no servidor, sandbox, ficha e privacidade; alternativa sem vendas só com decisão e bloqueio efetivo. Depende L1–L3 |
| L7 | R8: G0–G9, G4/G5/G8 de GAPS, F-012 | SHA/build fixado, web e aparelho, banco, observabilidade, suporte, rollback, GO humano. Depende L0–L6 |

Referências: [roadmap](../../roadmap.md), [GAPS](../../../controle/GAPS.md), [pré-lançamento histórico](../../../audit/PRE-LAUNCH.md), [gates independentes](../../../evolution/rastreabilidade/docs__independent-audit__RELEASE-GATES.md), [consolidação comercial](../complementos/12.7-consolidacao-comercial-revisada.md). Prioridade histórica não substitui risco atual. Gate condicional só vira N/A se recurso comprovadamente desativado e documentação/distribuição coerentes.

## Critérios de passagem

1. Revisar todas as propostas e conflitos por lote; preservar chave de origem, modalidade e justificativa, 82 variantes, 72 reconstruções e 20 frentes contextuais. Deduplicação definitiva 3.2 após gate semântico, nunca por título.
2. Requisitos mestres em camada separada: ID estável, fontes muitos-para-muitos, escopo, evidências/estado, dependências, risco, fase (pré-lançamento / primeira atualização / evolução / rejeitada com justificativa / decisão pendente), aceitação e decisão. Manter desconhecidos explícitos.
3. Promover apenas requisitos necessários aos gates L1–L7 e melhorias de alto valor/baixo risco que não atrasem estabilização. Expansão de módulos, Plus Casa, moedas, vídeo premiado, afiliados e automação avançada são candidatas a evolução; não desativar capacidade existente sem decisão.
4. Definir plataformas, escopo comercial e preço com o responsável; não presumir credenciais, assinatura ativa ou loja aprovada.
5. GO: todos os gates aplicáveis aprovados no candidato real; nenhum problema crítico aberto afetando a experiência publicada. Itens adiados com justificativa, mitigação, responsável e versão candidata. CI não substitui aparelho, conformidade e autorização.

## Trabalho imediato

L1: reaproveitar regressões V01–V04 do Codex. Primeiro proteger a operação em envio contra compactação posterior (IA-079); depois separar gerações/contas (IA-078), distinguir 409 (IA-080), garantir armazenamento durável e aviso (IA-081) e idempotência (IA-085). Não fechar R2 após correção parcial. PRs pequenos e regressão completa em código crítico; sem produção ou migração não autorizada.

## Integração do candidato — 26/11/2026

O responsável autorizou commits, merges e deploys quando seguros. Não implica aprovação de alterações visuais, preços, compra de serviços ou migração específica de produção. A main publica web; o PR #241 (branch `release/candidato-lancamento`) centraliza estabilização antes de publicação. Main `410e141` contém CI seletivo e acervo; #239 integrado no candidato `b239dc6` (116 suítes, 990 aprovados, 1 TODO no SHA anterior de domínio). #238 e #240 são integrados como fontes de trabalho no candidato, com sessão e catálogos reconciliados. Regenerar os índices no conjunto e executar CI integral. Não declarar L1/L2/L3/L4 fechados: faltam testes de integração, idempotência RPC, callbacks de UI, exclusão real, OAuth/PKCE, dados e demais achados. Manter PRs originais para rastreabilidade até confirmar o candidato. A proteção de main segue desativada; revisar SHA e gates manualmente. Sem deploy nesta integração.
