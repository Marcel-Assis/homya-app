# Diagnóstico da arquitetura (24/11/2026)

> Base: `main` 35ebd24. Medido pelo índice (`docs/index/*.json`, `npm run index`) e por dois scripts de leitura descritos em "Como refazer".
> **Nada foi mudado no código.** Proposta de evolução: [plano-modularizacao.md](plano-modularizacao.md).

## Critério (para não condenar arquivo só pelo tamanho)
Um arquivo grande é problema quando **(a)** junta responsabilidades que mudam por motivos diferentes, **(b)** uma correção local obriga a ler
muito código sem relação, ou **(c)** um símbolo só tem complexidade alta (muitos caminhos) e pouca cobertura de teste. Arquivo grande feito de
peças independentes e bem nomeadas (ex.: `regras/compras.ts`, 163 símbolos puros e testados) é aceitável: com o índice, lê-se só o símbolo.
A complexidade (`cx`) é a contagem de pontos de decisão do TypeScript (if, ?:, &&, ||, ??, case, laços, catch) dentro do símbolo.

## Números gerais

| Medida | Valor |
|---|---|
| Arquivos em `src/` | 422 (68.471 linhas; 4.459 são os tipos gerados do banco) |
| Testes de unidade | 114 arquivos em `__tests__/` (~8,2 mil linhas) + 3 roteiros da web (`testes-web/`) |
| Símbolos indexados | 4.139 (2.443 exportados), mais os membros dos hooks (`Hook.membro`) |
| Complexidade por símbolo | mediana 5, p90 19; 49 símbolos com cx ≥ 50; 11 com cx ≥ 100 |
| Ciclos de arquivos | 1 (`hoje/Instalar.tsx` ↔ `hoje/LigarAvisos.tsx`) |
| Ciclos de módulos | 1 componente forte com 32 dos 38 módulos (o centro é `dados.tsx`, importado por 129 arquivos) |
| Duplicação literal | 20 blocos de 8 linhas repetidos entre arquivos em ~39 mil janelas (baixa); o maior par é Instalar/LigarAvisos |
| Exports sem nenhum uso | 56 candidatos (lista abaixo; conferir antes de tirar) |

## Concentração

**Mais importados (acoplamento de entrada):** `components/ui/index.ts` 167 · `lib/datas.ts` 164 · `dados/dados.tsx` 129 · `regras/hoje.ts` 78 ·
`ui/Tela.tsx` 59 · `regras/dinheiro.ts` 51 · `tema/TemaProvider.tsx` 49 · `regras/compras.ts` 48. Os três primeiros são esperados (peças, datas, dados);
`dados.tsx` é o ponto de atenção: mudar o tipo `TudoDaCasa` recompila e pode afetar 129 arquivos.

**Mais dependentes (acoplamento de saída):** `app/(abas)/index.tsx` (Hoje) 46 · `eu/Registrar.tsx` 30 · `dados.tsx` 29 · `app/(abas)/financas.tsx` 29 ·
`ui/index.ts` 27 · `hoje/Blocos.tsx` 26 · `app/(abas)/eu.tsx` 26 · `tarefas/JanelaTarefa.tsx` 25. O Hoje junta todas as seções por definição (aceitável).

**Símbolos mais complexos:**

| cx | linhas | Símbolo |
|---|---|---|
| 228 | 811 | `src/dados/dinheiro.ts:97` `useDinheiro` (28 membros) |
| 220 | 451 | `src/components/dinheiro/Janelas.tsx:129` `FormDaConta` |
| 213 | 640 | `src/app/(abas)/financas.tsx:55` `Dinheiro` |
| 204 | 208 | `src/dados/regras/habitos/form.ts:112` `montarHabito` |
| 165 | 573 | `src/components/tarefas/JanelaTarefa.tsx:128` `Form` |
| 155 | 735 | `src/components/eu/FormHabito.tsx:59` `FormComum` |
| 147 | 419 | `src/dados/dados.tsx:194` `DadosProvider` |
| 127 | 415 | `src/app/(abas)/index.tsx:71` `Hoje` |
| 127 | 487 | `src/dados/compras.ts:16` `useCompras` (24 membros) |
| 107 | 317 | `src/dados/habitos.ts:43` `useHabitos` |
| 100 | 198 | `src/app/(abas)/conta/[id].tsx:29` `PaginaConta` |

## Os 9 arquivos citados no pedido

| Arquivo | Linhas | Importa / importado por | Responsabilidades reais | Leitura |
|---|---|---|---|---|
| `components/eu/Registrar.tsx` | 1.526 | 30 / 2 | o toque do dia de **cada** hábito pronto (Treino 546–762, Dieta 1143–1243, Corrida 406–492, Leitura, Estudo, Sono, Humor, Jejum, Parar, Fora do plano, Kcal de hoje) | **misturado**: 12 componentes de 10 hábitos que mudam por motivos diferentes; corrigir a corrida não pede ler o treino, mas o arquivo junta os 30 imports de todos. Separação natural por hábito |
| `components/eu/FormHabito.tsx` | 860 | 19 / 1 | o formulário de todo hábito; `FormComum` tem 735 linhas e cx 155 com os ramos de cada tipo | **função ampla**: um componente com os campos de todos os tipos. O cálculo já está fora (`regras/habitos/form.ts#montarHabito`, cx 204, testado) |
| `components/eu/FormDieta.tsx` | 611 | 9 / 1 | o formulário da dieta (`FormDieta` 486 linhas, cx 74) e a kcal do alimento | coeso (só dieta); grande pelo número de campos |
| `components/tarefas/JanelaTarefa.tsx` | 1.095 | 25 / 4 | janela da tarefa: `Form` (573 linhas, cx 165), Concluir, Passos, Dentro, Histórico, Tirar da lista; e `FormTarefaDaMeta` (sem uso, sobra das Metas, que saíram em 13/11) | coeso no assunto, `Form` amplo; candidato a separar Concluir e Passos |
| `components/dinheiro/Janelas.tsx` | 1.649 | 22 / 8 | **todas** as janelas de Dinheiro: conta (`FormDaConta` 451 linhas, cx 220), pagar, extrato, gasto, renda, entrada, Pix, carro feito | **misturado**: 9 janelas independentes num arquivo; a mais complexa do app está aqui |
| `components/casa/Janelas.tsx` | 490 | 9 / 4 | janelas da Casa: meta, votar, cômodo, faxina | coeso e pequeno por janela; tamanho aceitável |
| `dados/dinheiro.ts` | 908 | 8 / 21 | `useDinheiro`: um hook de 811 linhas com 28 membros que gravam em 14 tabelas | **hook amplo**: contas, pagamentos, gastos, renda, objetivos, carro e acertos num só; qualquer tela de Dinheiro recria todos os membros |
| `dados/dados.tsx` | 625 | 29 / 129 | `DadosProvider`: leitura por partes, tempo real, cópia do aparelho, conclusão de tarefa (`complete_task`) e o contexto de toda a casa | **centro do grafo**; mistura leitura com algumas gravações (concluir, desfazer) |
| `dados/regras/habitos/dieta.ts` | 851 | 7 / 14 | regras puras da dieta: tabela de alimentos e kcal, medidas, lista, custo, trocas, `montarDieta` (cx 90) | coeso e testado (6 arquivos de teste); tabelas de dados (`KCAL`, `ALIMENTOS`, `TROCAS`) poderiam morar num arquivo de dados |

## Regras fora do lugar (fronteiras)
- `regras/` deveria ser puro. Três exceções: `regras/habitos/form.ts` importa `tema/tokens.ts`; `regras/planos.ts` importa `dados/dados.tsx`; `regras/montarMes.ts` importa `dados/dinheiro.ts`.
- Três componentes falam direto com o Supabase, fora da fila: `compras/NotaFiscal.tsx`, `eu/NovaCasa.tsx`, `eu/Suporte.tsx` (leituras e chamadas que esperam resposta; conferir se alguma grava).

## Consultas e carregamento
- `DadosProvider` lê por partes (`TABELA_PARTES`) e só o que mudou (`partesQueMudaram`); leitura que não entra numa parte vai sempre (`TODAS_AS_PARTES`): tabela nova sem linha em `TABELA_PARTES` relê tudo. Achados da auditoria ligados: IA-077 a IA-086 (`npm run context -- sync`).
- 49 leituras `.from` e 41 `.rpc` diretas no app, fora da fila (contadas no índice); quase todas em hooks de página.

## Dificuldade de localizar e efeitos indiretos
- **Nomes do PWA**: muitos resumos citam o nome antigo (`SHEETS.task`, `js/shop.js`); ajudam quem conhece o PWA e confundem quem não conhece. Os catálogos guardam os dois (aliases).
- **Ligações por texto**: rotas em `router.push('/x')` e nomes de tabela em string não aparecem no grafo de imports; o `npm run impact` mostra essas citações à parte.
- **Hooks amplos**: antes do índice por membro, "pagar conta" levava ao `useDinheiro` inteiro (811 linhas); agora leva a `useDinheiro.pagarMes :102-133`.

## Casos em que uma correção local pede ler muito código (medido)

| Correção | Sem o índice (o que se abriria) | Com o índice (`npm run context`) |
|---|---|---|
| Valor do pagamento de uma conta | `dados/dinheiro.ts` 908 + `dinheiro/Janelas.tsx` 1.649 = 2.557 linhas | `useDinheiro.pagarMes` 32 linhas + `Pagar` 143 linhas + 3 regras de 1 linha |
| Registro de corrida | `eu/Registrar.tsx` 1.526 | `Corrida :406-492` 87 linhas |
| Custo mensal da dieta | `regras/habitos/dieta.ts` 851 | `listaDaDieta`, `precoDoAlimento`, `gastoReal`: ~85 linhas |
| Campo novo na tarefa | `tarefas/JanelaTarefa.tsx` 1.095 | `Form :128-700` (573 linhas: aqui o índice ajuda pouco; é o caso para separar) |
| Campo novo na conta | `dinheiro/Janelas.tsx` 1.649 | `FormDaConta :129-579` (451 linhas; idem) |

A medição completa (antes × depois, 6 casos) está em [medicao-contexto.md](../medicao-contexto.md).

## Organização dos testes
114 arquivos de unidade, quase todos sobre `regras/` (puro) e alguns sobre hooks; a web é testada abrindo todas as rotas (`testes-web/telas.js`).
Faltam testes de componente das janelas grandes (`FormDaConta`, `Form` da tarefa, `FormComum`) e testes contra um banco real (RLS, RPC): ver [testes.md](../testes.md).
O índice liga cada arquivo aos testes que o importam (`docs/index/TEST-MAP.json`), e o `npm run context` imprime o `npx jest` certo.

## Código possivelmente morto (56 exports sem uso fora do próprio arquivo)
Conferido por nome em `src/`, `__tests__/` e `testes-web/` (a busca por nome não vê uso dinâmico). "Só testes" = usado apenas em teste.
Exemplos: `JanelaTarefa.tsx#FormTarefaDaMeta` (sobra das Metas), `eu/Plus.tsx#VazioPlus`, `ui/Brilho.tsx#useDegradeDoMais` (o degradê saiu em 01/11),
`dados/anotarHabitos.ts#useAnotarHabitos`, `regras/habitos/agua.ts#sugestaoAgua` e `#lembreteAgua`, `regras/habitos/dieta.ts#diarioDaDieta`,
`regras/rotinaLigas.ts#conteudoDaLiga` (citado nas regras da Rotina como ponto de extensão; conferir), `tema/tokens.ts#TIPO`, `#ESPACO`, `#RAIO`.
Só em testes: `regras/anotar.ts#deUmaVez`, `#semRepetir`, `regras/ligas.ts#rival`, `regras/rotina.ts#momentosDe`. Lista inteira: `node scripts/contexto/diagnostico.js --mortos`.
Nenhum foi removido (fora do escopo desta etapa).

## Como refazer
```bash
node scripts/contexto/diagnostico.js                         # números gerais, complexidade, acoplamento, ciclos, fronteiras
node scripts/contexto/diagnostico.js --mortos --duplicados   # mais a lista de exports sem uso e os blocos repetidos
```
O script monta o índice na hora (~1 s) e não muda nada.
