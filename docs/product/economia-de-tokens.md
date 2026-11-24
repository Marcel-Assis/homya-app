# Economia de tokens das IAs (o fluxo inteiro, não só o `context`)

> Objetivo (Gus, 24/11): gastar menos do limite dos planos de IA ao desenvolver, manter, auditar e corrigir o Homya, sem perder qualidade,
> segurança nem cobertura. Não é sobre o desempenho do app nem o custo da infraestrutura. Caracteres e linhas lidos são só uma métrica intermediária.

## Como o custo se forma (medido)
Cada chamada ao modelo envia de novo **o contexto inteiro** (instruções, ferramentas, conversa e tudo o que as ferramentas devolveram até ali),
quase todo lido do cache. Então o custo de uma tarefa ≈ **número de chamadas × tamanho médio do contexto**, mais a saída gerada.

Medição real desta sessão (a thread desta PR, trabalho de documentação e ferramentas; `python3 scripts/contexto/medir-sessao.py <sessao.jsonl>`):

| Medida | Valor |
|---|---|
| Chamadas ao modelo | 553 |
| Tokens lidos do cache | 143,7 milhões (98,4% de tudo) |
| Tokens gravados no cache · entrada nova · saída | 1,73 mi · 1 mil · 0,53 mi |
| Contexto por chamada: mínimo · média · máximo | 122 mil · 265 mil · 384 mil |
| Compactações | 5 (sempre perto de 380 mil) |
| Piso estimado (o menor contexto × as chamadas) | **46%** do contexto lido. É um *proxy*: o menor contexto (logo depois de uma compactação) inclui o resumo da conversa, então o fixo real (instruções, ferramentas, memória) é menor e não foi medido em separado |
| Resto (saídas e conversa acumuladas) | **54%** |

Saída das ferramentas (1,45 milhão de caracteres; o que entra no contexto e é relido a cada chamada seguinte até a compactação):

| Tipo | Chamadas | Caracteres | % | Média |
|---|---|---|---|---|
| ler arquivo com `sed`/`cat`/`head` | 177 | 675 mil | 46% | 3,8 mil |
| `Read` (arquivo inteiro) | 5 | 156 mil | 11% | **31 mil** |
| `grep`/`rg` | 42 | 142 mil | 10% | 3,4 mil |
| `context`/`impact` | 55 | 131 mil | 9% | 2,4 mil |
| `docs:check` · `jest` · `tipos`/`lint` | 70 · 31 · 16 | 67 · 21 · 16 mil | 7% | 954 · 673 · 988 |
| notificações do GitHub | 6 | 56 mil | 4% | 9,3 mil |

Leitura: o que mais pesa **não** é a saída de um comando, é (1) o contexto relido em toda chamada e (2) o número de chamadas.
Uma chamada a mais relê, em média, ~265 mil tokens do cache, mesmo que a ferramenta devolva uma linha. Token lido do cache **não** é o mesmo que
consumo do limite do plano: cada plano pesa o cache de um jeito que não é público, então os números aqui comparam fluxos, não o limite.

## O que mudou nesta PR
| Alavanca | O que foi feito | Efeito | Tipo |
|---|---|---|---|
| Menos chamadas para verificar | `npm run verificar`: tipos (incremental), lint e testes **só do que mudou** (`--findRelatedTests`) e erros do docs:check, numa chamada, uma linha por passo verde | 4 chamadas → 1; saída de ~2,6 mil caracteres (soma das médias medidas) → **311** (medido no verde com 1 falha) | medido (saída); estimado (chamadas) |
| Agrupar sem proibir | o AGENTS.md pede chamadas agrupadas, modo compacto ou `rg -n` quando a região é conhecida e ler a causa depois de duas falhas; leitura inteira e subagente continuam valendo quando a tarefa pede | qualidade e cobertura primeiro | regra |
| Instrução fixa menor | a seção Expo do template saiu do AGENTS.md para [padroes/expo.md](padroes/expo.md) (sob demanda); entrou um bloco curto de economia | AGENTS.md 7,3 → 5,7 mil bytes, ~450 tokens a menos por chamada (~0,25 mi na sessão medida, 0,2%) | medido (bytes); estimado (tokens) |
| Medição reproduzível | `scripts/contexto/medir-sessao.py` (só agregados, nunca o conteúdo) | permite comparar tarefas equivalentes antes e depois | ferramenta |

Estimativa do `verificar` (identificada como estimativa): a sessão fez 124 chamadas de verificação (docs:check, jest, tipos/lint, unittest).
Se metade delas tivesse sido juntada, seriam ~62 chamadas a menos × ~265 mil ≈ **16 milhões de tokens de cache (~11%)**. Limite: não se sabe
quantas eram de fato juntáveis (algumas dependiam do resultado da anterior).

## Decisões do Gus (configuração do projeto, fora do repositório)
| Recomendação | Por quê (medido ou estimado) | Ganho estimado |
|---|---|---|
| Tirar o `casa-em-dia` dos repositórios do projeto | o CLAUDE.md dele (41,7 mil bytes, ~12 mil tokens) é carregado em **toda** chamada, embora o repositório esteja aposentado | ~12 mil tokens por chamada; ~6,6 mi (4,5%) na sessão medida, e compactação mais tarde |
| Ligar sob demanda os conectores que não são do dia a dia (Atlassian, Linear, Resend, Gmail, Drive; plugins de design e produto). O Sentry continua no app; o conector dele também pode ficar sob demanda | os nomes das ferramentas e a lista de skills entram no contexto de toda chamada; vários nem conectam | alguns milhares de tokens por chamada (não medido em separado) |
| Enxugar o índice da memória do projeto | é relido em toda chamada (9,7 mil bytes); tem notas antigas de out/nov | ~1–2 mil tokens por chamada |

## Limitações
- Uma sessão só, de documentação e ferramentas; uma correção de bug ou tela tem outro perfil (menos `docs:check`, mais leitura de código e testes).
- Como cada plano conta o token lido do cache (peso igual ou menor que o novo) não é público: as porcentagens valem para tokens, não para o limite.
- O fixo de 122 mil inclui as instruções do sistema e as ferramentas, que o repositório não controla; a divisão entre elas não foi medida.
- O raciocínio do modelo entra na saída (0,53 mi, menos de 1%); não foi separado.
- Nenhuma comparação com uma tarefa equivalente depois das mudanças ainda (GAPS D7). Não se gasta uma sessão só para provar a economia:
  a comparação vem de tarefas reais futuras, medindo com `medir-sessao.py` e exigindo qualidade e testes equivalentes (mesmo CI verde, mesma revisão).
- `npm run verificar` acha os testes pelo grafo de import (`--findRelatedTests`); "nenhum teste relacionado" é dito à parte e não é cobertura.
