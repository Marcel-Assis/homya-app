# Medição de contexto (antes × depois)

> Medido em 24/11/2026 na branch `docs/product-knowledge-architecture` (código igual à `main` 35ebd24), pelo script
> `node scripts/contexto/medir-contexto.js` (refaça a qualquer momento; `--json` para os números crus). **Medido** e **estimado** estão separados.
> Nenhum percentual de economia é afirmado fora desta tabela. Refeita em 24/11 com a linha de base forte (`rg -n` + leitura seletiva) e o custo real das linhas indicadas.

## Método
- **Tradicional (linha de base fraca):** `grep -rli "<termo>" src` e ler inteiros os arquivos achados. Para um problema já descrito (IA-xxx), abrir inteiros os arquivos que o texto dele cita.
- **Busca competente (linha de base forte, pedida na revisão de 24/11):** `rg -n -i --sort path "<termo>" src` e ler só ±15 linhas em volta de cada acerto, até 30 acertos (janelas que se sobrepõem são unidas). Para um problema, ±15 linhas em volta das linhas que o texto cita. Custo = a saída do `rg` mais as janelas.
- **Novo:** `npm run context -- "<consulta>"` (profundidade 1, limite 8). Custo = a saída **mais** os caracteres reais das linhas que ele manda ler (antes, as linhas eram estimadas a 50 caracteres; agora são contadas).
- **Compacto:** `npm run context -- arquivo:linha` (problema já localizado), só a saída.
- **Gabarito:** os símbolos que resolvem o caso, conferidos à mão no código antes da medição (campo `gabarito` do script). No `context`, conta quando o símbolo aparece com as linhas; na busca competente, quando a definição do símbolo cai numa janela lida; no tradicional, quando o arquivo foi aberto.
- **Medido:** caracteres, arquivos, linhas, tempo, gabarito. **Estimado:** tokens ≈ caracteres ÷ 4 (não medido num modelo).
- **Não medido:** tempo de uma pessoa ou IA para concluir a tarefa e qualidade da correção (experimento no fim).

## Resultados (24/11/2026, `node scripts/contexto/medir-contexto.js --json`)

| Caso | Tradicional: caracteres (gabarito) | rg -n + leitura seletiva: caracteres (gabarito) | `context`: saída + linhas indicadas (gabarito) | Compacto | Tokens estimados (tradicional · rg · context) |
|---|---|---|---|---|---|
| Calorias de hoje | 264.068 (3/3) | 37.133 (0/3) | 71.891 (3/3) | — | ~66 mil · ~9 mil · ~18 mil |
| Registro de água | 444.086 (2/2) | 54.284 (1/2) | 8.794 (2/2) | — | ~111 mil · ~14 mil · ~2 mil |
| Erro ao finalizar compra | 311.923 (2/2) | 36.364 (2/2) | 15.289 (2/2) | — | ~78 mil · ~9 mil · ~4 mil |
| Notificações | 107.482 (2/3) | 32.808 (1/3) | 44.443 (3/3) | — | ~27 mil · ~8 mil · ~11 mil |
| Sincronização (fila offline) | 628.049 (2/3) | 47.840 (0/3) | 30.292 (3/3) | — | ~157 mil · ~12 mil · ~8 mil |
| Integração multimódulo: custo da dieta | 602.108 (3/3) | 43.852 (0/3) | 9.789 (3/3) | — | ~151 mil · ~11 mil · ~2 mil |
| IA-001 (compras sem preço) | 12.871 (1/1) | 1.800 (1/1) | 36.691 (1/1) | 632 | ~3 mil · ~0,5 mil · ~9 mil |
| IA-079 (fila) | 10.639 (1/1) | 5.076 (1/1) | 31.871 (1/1) | 610 | ~3 mil · ~1 mil · ~8 mil |
| IA-009 (dieta põe na lista) | 112.992 (2/2) | 5.266 (2/2) | 35.393 (2/2) | 731 | ~28 mil · ~1 mil · ~9 mil |

Tempo do `context`: 1,4 a 1,8 s por consulta (monta o índice na hora).

## Leitura honesta
- **Contra a busca competente, a vantagem principal é achar o certo, não gastar menos.** Nas 6 buscas amplas, `rg` + janelas achou 4 de 16 símbolos do gabarito; o `context` achou 16 de 16. As palavras do problema ("calorias", "sincronização") não são as do código (`kcal`, `fila`, `partes`), e os 30 primeiros acertos do `rg` caem em arquivos que só citam o termo.
- **Custo:** o `context` gastou menos que a busca competente em 4 das 6 buscas amplas (água, finalizar, sincronização, dieta) e **mais** em 2 (calorias: 72 mil × 37 mil caracteres; notificações: 44 mil × 33 mil), porque manda ler hooks grandes inteiros. Nesses dois, consultar pelo ID (`habitos.dieta.energia`) ou usar `--profundidade 0` reduz.
- **Problema já localizado (IA-001, IA-079, IA-009): o `context` padrão não economiza; a busca competente é 5 a 20 vezes mais barata.** Para esse caso existe o modo compacto (`arquivo:linha`), que devolve em ~600 caracteres o símbolo que contém a linha, quem o cataloga, os problemas do arquivo e os testes. A conta justa é o compacto mais a leitura do trecho citado (a mesma da busca competente).
- **A medição antiga desta página subestimava o `context`** (as linhas indicadas eram estimadas a 50 caracteres; a média real nos hooks é maior). Os números acima a substituem; o "~2 a ~12 mil tokens" anterior passa a "~2 a ~18 mil".
- O que ainda falta medir está no experimento abaixo: se a resposta certa logo de saída reduz o tempo e os erros de uma IA de verdade.

## Custo do próprio índice
- Montar o índice na hora: ~1,5 s por consulta (medido acima, inclui imprimir).
- Os JSON salvos (`docs/index/`) somam ~4 MB e **não** devem ser lidos por uma IA: a saída padrão do `context` fica entre 6 e 15 mil caracteres nos 6 casos amplos (medido em 24/11), sem contar as linhas que ela manda ler (com elas, a tabela acima).

## Experimento proposto (não feito)
Para medir tempo e qualidade: as mesmas 6 tarefas reais (correção pequena com teste) feitas por duas sessões novas de IA, uma com só o AGENTS.md antigo e outra com o protocolo novo;
medir com `python3 scripts/contexto/medir-sessao.py` (chamadas ao modelo, tokens do cache e da saída, contexto por chamada, saída por ferramenta; só agregados), arquivos abertos, tempo até o primeiro teste verde e se a correção passou na revisão. Precisa do ok do Gus (custa execução).

## Scripts de medição
- `python3 scripts/contexto/medir-sessao.py <sessao.jsonl> [--json]`: tokens reais de uma sessão do Claude Code ([economia-de-tokens.md](economia-de-tokens.md)).
- `node scripts/contexto/medir-contexto.js [--json]`: esta tabela.
- `node scripts/contexto/diagnostico.js [--mortos] [--duplicados]`: os números do [diagnóstico](arquitetura/diagnostico.md).
