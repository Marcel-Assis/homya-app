# Medição de contexto (antes × depois)

> Medido em 24/11/2026 na branch `docs/product-knowledge-architecture` (código igual à `main` 35ebd24), pelo script
> `node scripts/contexto/medir-contexto.js` (refaça a qualquer momento; `--json` para os números crus). **Medido** e **estimado** estão separados.
> Nenhum percentual de economia é afirmado fora desta tabela.

## Método
- **Tradicional (linha de base):** o primeiro passo comum de quem não conhece o código: `grep -rli "<termo>" src` e ler os arquivos achados inteiros.
  Para um problema já descrito (IA-xxx), a linha de base é abrir inteiros os arquivos que o texto dele cita (o que um revisor faria).
- **Novo:** `npm run context -- "<consulta>"` (profundidade 1, limite 8) e ler só as linhas que ele indica.
- **Gabarito:** os símbolos que resolvem o caso, conferidos à mão no código antes da medição (no script, campo `gabarito`). "Acertou" = o símbolo aparece com as linhas na saída.
- **Medido:** arquivos, linhas, caracteres, tempo de execução, acertos do gabarito.
- **Estimado:** tokens ≈ caracteres ÷ 4 (regra prática; não medido num modelo). As linhas indicadas pelo `context` são convertidas a caracteres pela média medida de 50 caracteres por linha nos arquivos citados (47 a 69).
- **Não medido:** tempo de uma pessoa ou IA para concluir a tarefa, qualidade da correção, regressões evitadas. Isso pede um experimento com tarefas reais (proposta no fim).

## Resultados

| Caso | Linha de base | Tradicional: arquivos / linhas / caracteres (medido) | Gabarito nos arquivos | `context`: saída em caracteres (medido) | Arquivos / linhas indicadas (medido) | Gabarito na saída | Tempo (medido) | Tokens, tradicional → novo (estimado) |
|---|---|---|---|---|---|---|---|---|
| Calorias de hoje | kcal | 11 / 4.643 / 264.068 | 3/3 | 9.801 | 11 / 864 | 3/3 | 1,9 s | ~66 mil → ~13 mil |
| Registro de água | agua | 20 / 7.486 / 444.086 | 2/2 | 6.140 | 3 / 53 | 2/2 | 1,6 s | ~111 mil → ~2 mil |
| Erro ao finalizar compra | finaliz | 14 / 4.820 / 311.923 | 2/2 | 10.006 | 3 / 86 | 2/2 | 1,5 s | ~78 mil → ~4 mil |
| Notificações | notifica | 15 / 2.053 / 107.482 | 2/3 | 3.833 | 6 / 311 | 3/3 | 1,6 s | ~27 mil → ~5 mil |
| Sincronização (fila offline) | fila | 54 / 12.884 / 628.049 | 2/3 | 6.107 | 5 / 460 | 3/3 | 1,6 s | ~157 mil → ~7 mil |
| Integração multimódulo: custo da dieta (dieta → compras → dinheiro) | dieta | 30 / 10.852 / 602.108 | 3/3 | 5.465 | 1 / 87 | 3/3 | 1,7 s | ~151 mil → ~2 mil |
| IA-001 (compras sem preço) | abrir src/components/compras/Item.tsx | 1 / 231 / 12.871 | 1/1 | 12.742 | 4 / 397 | 1/1 | 1,7 s | ~3 mil → ~8 mil |
| IA-079 (fila) | abrir src/dados/fila.ts, src/dados/fila-regras.ts | 2 / 246 / 10.639 | 1/1 | 7.223 | 5 / 454 | 1/1 | 1,5 s | ~3 mil → ~7 mil |
| IA-009 (dieta põe na lista) | abrir src/components/eu/Registrar.tsx, src/dados/regras/habitos/dieta.ts | 2 / 2.377 / 112.992 | 2/2 | 8.282 | 5 / 644 | 2/2 | 1,5 s | ~28 mil → ~10 mil |

## Leitura honesta
- **Busca ampla (6 primeiros casos):** a saída mais as linhas indicadas ficam entre ~2 mil e ~12 mil tokens estimados, contra ~27 mil a ~157 mil de ler o que o `grep` acha. O gabarito apareceu em todos (16 de 16); o `grep` sozinho deixou de fora 2 símbolos (notificações e sincronização usam outras palavras no código).
- **Calorias de hoje** é o caso mais caro do novo (11 arquivos, 864 linhas indicadas): a consulta casa com a dieta e com o Hoje; consultar pelo ID (`habitos.dieta.energia`) reduz.
- **Problema já localizado (IA-001, IA-079):** o `context` **não economiza**: o texto do problema já diz o arquivo e a linha, e a saída (com funcionalidade, regras, testes e itens ligados) é maior que o arquivo citado. O ganho ali é outro (testes, integrações e problemas vizinhos à vista), não o tamanho.
- **IA-009:** os arquivos citados somam 2.377 linhas; o `context` aponta o trecho citado (`Registrar.tsx :1158-1161`, dentro de `Dieta.porNaLista`) e o símbolo vizinho.
- **Integração multimódulo (custo da dieta):** acha as funções certas, mas o código indicado fica só na dieta; o lado de Compras e Dinheiro aparece como integração (bloco 4), não como código. Para o código do outro lado: `npm run impact -- habitos.dieta.custo`.

## Custo do próprio índice
- Montar o índice na hora: ~1,5 s por consulta (medido acima, inclui imprimir).
- Os JSON salvos (`docs/index/`) somam ~4 MB e **não** devem ser lidos por uma IA: a saída padrão do `context` fica entre 4 e 15 mil caracteres.

## Experimento proposto (não feito)
Para medir tempo e qualidade: as mesmas 6 tarefas reais (correção pequena com teste) feitas por duas sessões novas de IA, uma com só o AGENTS.md antigo e outra com o protocolo novo;
medir arquivos abertos, caracteres lidos (do registro da sessão), tempo até o primeiro teste verde e se a correção passou na revisão. Precisa do ok do Gus (custa execução).

## Scripts de medição
- `node scripts/contexto/medir-contexto.js [--json]`: esta tabela.
- `node scripts/contexto/diagnostico.js [--mortos] [--duplicados]`: os números do [diagnóstico](arquitetura/diagnostico.md).
