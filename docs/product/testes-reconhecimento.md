# Testes de reconhecimento

> Feitos em 24/11/2026 com `npm run context -- "<consulta>" --json` (profundidade 1, limite 8), contando o que a saída trouxe.
> O gabarito de arquivo e símbolo de cada caso foi conferido à mão no código ([medicao-contexto.md](medicao-contexto.md) tem o tamanho e o tempo).
> Reproduzir: rode a mesma consulta; os números mudam quando o catálogo ou o código mudam.

## O que cada consulta encontrou

| Tipo | Consulta | Funcionalidade principal | Funcionalidades | Rotas | Regras | Arquivos | Símbolos/trechos com linhas | Integrações | Testes | Problemas |
|---|---|---|---|---|---|---|---|---|---|---|
| Simples | registro de água | habitos.saude.agua | 1 | 0 | 0 | 3 | 4 | 2 | 0 | 9 |
| Simples | calorias de hoje | habitos.dieta.energia | 4 | 2 | 0 | 11 | 14 | 6 | 25 | 11 |
| Simples | notificações | notificacoes | 1 | 1 | 0 | 6 | 7 | 1 | 0 | 2 |
| Complexa | erro ao finalizar compra | compras.finalizar | 1 | 1 | 3 | 3 | 3 | 7 | 4 | 12 |
| Complexa | alteração de pagamento | dinheiro.contas.pagar | 1 | 0 | 2 | 3 | 6 | 7 | 13 | 9 |
| Complexa | sincronização | sync | 1 | 0 | 0 | 5 | 6 | 2 | 2 | 11 |
| Integrada | custo mensal da dieta | habitos.dieta.custo | 1 | 0 | 0 | 1 | 4 | 4 | 6 | 6 |
| Integrada | abastecer o carro | carro.abastecer | 1 | 0 | 0 | 3 | 5 | 2 | 3 | 3 |
| Integrada | compra vira gasto | dinheiro.gastos | 8 | 6 | 4 | 16 | 26 | 9 | 17 | 18 |
| Problema | IA-001 | compras | 20 | 1 | 5 | 4 | 39 | 7 | 4 | 12 |
| Problema | IA-079 | sync | 2 | 0 | 0 | 5 | 8 | 2 | 3 | 11 |
| Problema | IA-009 | habitos.dieta | 5 | 0 | 0 | 5 | 23 | 5 | 6 | 10 |

## Avaliação por critério

| Critério | Resultado | Evidência |
|---|---|---|
| Acha a funcionalidade | 12/12 | a principal é a esperada em todos; "calorias de hoje" e "compra vira gasto" avisam ambiguidade e mostram as alternativas |
| Acha a interface (rota ou janela) | parcial | rotas aparecem quando a funcionalidade tem página própria (5 casos); água e custo da dieta moram dentro da página do hábito (`/habito/[id]`), que o catálogo cita pelo componente, não pela rota |
| Acha a regra de negócio | parcial (4/12 com o campo `regras`) | só parte das 154 funcionalidades tem `regras` escritas; nas outras, a regra aparece como símbolo de `src/dados/regras/` com a linha. Lacuna registrada em [GAPS](../controle/GAPS.md) |
| Acha o símbolo certo, com linhas | 12/12 | gabarito na saída em todos ([medicao-contexto.md](medicao-contexto.md)); nos problemas, o trecho citado vem primeiro (`trecho citado pelo problema :1158-1161 (dentro de Dieta.porNaLista)`) |
| Acha dependências | sim, sob pedido | `--profundidade 2` ou `npm run impact` (custo da dieta: 37 arquivos em 2 níveis, 11 integrações, 29 funcionalidades afetadas) |
| Acha integrações | 12/12 com pelo menos uma | "compra vira gasto" traz I02 (compras → dinheiro) entre 9, mas a principal é `dinheiro.gastos`: consultar uma integração pelo ID (`I02`) é mais direto |
| Acha os testes | 10/12 | água e notificações: nenhum teste importa os arquivos indicados (lacuna real de teste, não do índice); IA-001 traz os 4 de compras |

## Investigação tradicional × novo sistema (casos de referência das auditorias)
| Problema | Tradicional (o que se leria) | Novo | Observação |
|---|---|---|---|
| IA-001 (Compras sem preço quebra o item) | abrir `compras/Item.tsx` inteiro (231 linhas), como o texto do problema diz | `trecho citado pelo problema :166 (dentro de Item :34-199)` + testes de compras + a branch com a correção (`nota`) | não economiza leitura (o texto já aponta), mas mostra que a correção existe em `fix/ia-001-compras-sem-preco` sem merge |
| IA-079 (fila junta na posição zero enquanto envia) | `fila.ts` + `fila-regras.ts` (246 linhas) | trechos citados `fila.ts :59-69`, `:140`, `fila-regras.ts :27-41`, mais os problemas vizinhos IA-077…086 | o ganho é ver os 9 problemas da mesma fila juntos |
| IA-009 (dieta diz que atualizou a lista e não atualiza) | `eu/Registrar.tsx` + `regras/habitos/dieta.ts` (2.377 linhas) | `Registrar.tsx :1158-1161 (dentro de Dieta.porNaLista :1158-1162)` e `dieta.ts :537-576` | ~28 mil → ~9 mil tokens (estimado) |

## Limites encontrados
- Consulta em linguagem livre que casa com duas áreas mostra uma e avisa; a pessoa (ou a IA) escolhe pelo ID.
- Integração escrita como frase ("compra vira gasto") acha a funcionalidade do destino antes da integração.
- O que é só do banco (gatilho, cron) aparece pelo nome da tabela ou da função, sem o SQL ([banco.md](banco.md)).
