# Criar (+) e busca (`busca`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: criar, botão mais, +, novo, busca, buscar, anotar, atalho de criar, sugeridas, adicionar, janela rápida. Consulta rápida: `npm run context -- busca`.

## Notas (escritas à mão)

<!-- manual -->
_Sem notas escritas à mão ainda. O que vale a pena dizer aqui: o porquê das regras, o que costuma dar errado, o que a pessoa espera._
<!-- /manual -->

## Funcionalidades (3)

Catálogo: [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `busca` | Criar (o +) e Anotar | — | implementada | todos |
| · `busca.adicionar` | Adicionar numa tela só (o +) | + (embaixo à direita) nas abas e páginas; no computador, o Adicionar do menu da lateral e a tecla N | implementada (__tests__/adicionar-rapido.test.ts) | todos · todas |
| · `busca.funcoes` | Buscar funções (Ajuda) | — | implementada | todos |

### O que cada uma faz

- **Criar (o +) e Anotar** (`busca`): O + abre direto a janela rápida Adicionar (DEC-M-217), no tipo da aba, com Tarefa · Gasto · Conta · Compra no alto (Gasto e Conta levam à página deles, DEC-M-256) e os outros tipos em Mais; desde 12/12/2026 (DEC-M-123) sem o campo da Mya, que fica no alto das abas e das páginas (DEC-M-171). O Anotar separa texto em itens de vários módulos. _Também: criar, botão mais, anotar, busca._
- **Adicionar numa tela só (o +)** (`busca.adicionar`): O + abre a tela Adicionar, inteira (DEC-M-257, Marcel, 31/12/2026): Tarefa · Gasto · Conta · Compra no alto e, embaixo, o formulário do tipo escolhido, com as opções dele. Trocar de tipo não abre outra janela, e o nome e o valor já escritos continuam. Substitui a janela rápida da DEC-M-217 e a página à parte da DEC-M-256. _Também: adicionar, janela rápida, um clique, um toque, mais._

### Regras

Estado das regras das 3 funcionalidades: 1 nos-filhos, 1 lido-no-codigo, 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- A tela abre no tipo da aba: Finanças na Conta, Compras na Compra, o resto na Tarefa; sem Finanças ligado, o Gasto e a Conta somem do alto. Nova conta (Finanças) e Novo gasto (Gastos), no mês de agora, abrem a mesma tela. (`busca.adicionar`; evidência: `src/dados/regras/adicionar.ts#tipoDaAba`)
- Cada tipo usa o mesmo formulário do módulo dele (a tarefa, o gasto e a conta completos); o que foi escrito passa de um tipo ao outro. (`busca.adicionar`; evidência: `src/components/noAdicionar.ts#useNoAdicionar`)
- Paguei a luz (revisão do produto, ok do Gus 22/12/2026, DEC-M-225): no Novo gasto (pago na hora e sem dividir), o nome de uma conta do mês ainda não paga ("Luz", "paguei a luz", "conta de água") marca essa conta como paga com o valor e o dia escritos, em vez de anotar um gasto que somaria com ela. Compara sem acento e sem "paguei/pago/a conta de"; só quando uma conta só bate; só a conta do mesmo Quem vê do gasto (o gasto Só eu só paga conta Só eu); a dividida e a "só eu" de outra pessoa ficam de fora. (`busca.adicionar`; evidência: `src/dados/regras/adicionar.ts#contaDoGasto`)
- No limite do Grátis, criar abre a janela do Plus com o motivo. (`busca.adicionar`; evidência: `src/components/AdicionarRapido.tsx#AdicionarRapido`)
- Os outros tipos (agenda, anotação, projeto) ficam no fim da tela, em Adicionar outra coisa. (`busca.adicionar`; evidência: `src/components/CriarJanela.tsx#CriarProvider`)

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I33` | busca → transversal | existente | O texto é separado e classificado (adivinhar) em compra, conta, gasto, compromisso, abastecimento, tarefa ou anotação, e cada parte grava no módulo dela, com Desfazer. |

## Código (7 arquivos, 940 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/anotar.ts` | 370 | O Anotar (o + do menu), sem tela e sem rede (testado em __tests__/anotar.test.ts). | TIPOS, tiposDe, MAX_PARTES, dobrar, chaveProduto, PREFIXO_NOTA, ehNota, separar, lerQuando, lerConta, lerQtd, lerGasto, lerAbastecer, adivinhar, parte, faltaNa… |
| `src/dados/regras/busca.ts` | 211 | Buscar no Homya, dentro do Anotar (escolha do Gus, 21/10: | FUNCOES, buscar, SO_DA_PESSOA, daCasa, GRUPOS_CRIAR, PRIMEIRO_DA_SECAO, gruposDaSecao, ORDEM_SUGERIDAS, sugeridas, secaoDaAba, ATALHOS, PRINCIPAIS_DO_CRIAR, pr… |
| `src/components/AdicionarRapido.tsx` | 138 | A janela do + (Gus 21/12/2026, DEC-M-217; Marcel 31/12/2026, DEC-M-257): | AdicionarRapido |
| `src/components/Criar.tsx` | 81 | O que o Anotar abre por cima (escolha do Gus, 21/10): | useMostrar, useIrPara, JanelasDoCriar |
| `src/components/CriarJanela.tsx` | 69 | Criar (o + do menu, em qualquer tela): | useAbrirCriar, useCriarDireto, CriarProvider |
| `src/dados/regras/adicionar.ts` | 44 | Adicionar a um toque (Gus 21/12/2026, DEC-M-217): | TIPOS_RAPIDOS, TITULO_DO_TIPO, tipoDaAba, tipoDoEndereco, tirarPaguei, contaDoGasto |
| `src/components/noAdicionar.ts` | 27 | O que os formulários de Tarefa, Gasto e Conta fazem de diferente dentro da janela do + (DEC-M-257): | useNoAdicionar |

## Testes

`__tests__/adicionar-rapido.test.ts`, `__tests__/anotar-habitos.test.ts`, `__tests__/anotar.test.ts`, `__tests__/busca.test.ts`, `__tests__/criar-secao.test.ts`, `__tests__/icone.test.ts`, `__tests__/ligacoes.test.tsx`, `__tests__/mcp-receitas.test.ts`, `__tests__/novo-habito.test.ts`, `__tests__/paginas-casa.test.ts`. Rodar: `npx jest __tests__/adicionar-rapido.test.ts __tests__/anotar-habitos.test.ts __tests__/anotar.test.ts __tests__/busca.test.ts __tests__/criar-secao.test.ts __tests__/icone.test.ts __tests__/ligacoes.test.tsx __tests__/mcp-receitas.test.ts __tests__/novo-habito.test.ts __tests__/paginas-casa.test.ts`.

## Problemas conhecidos (1, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-097` | P2 | parcial | Pendente | IA-097 — P2 hipótese produto; extensão F-003/P05 — CriarJanela.tsx 1–3, 42–50, 145–158 remove campo e mostra 4 sugestões + mais; regras/busca.ts 1–36 preserva … |

## Oportunidades de evolução (10)

Estados: em análise 10. Nada aqui está aprovado só por estar listado. Arquivo: [busca.yaml](../../evolution/oportunidades/busca.yaml).

- `EVO-CCOVERAGE-008` [em análise] J070
- `EVO-CINVENTORY-001` [em análise] J070
- `EVO-CINVENTORY-004` [em análise] Partes desligadas (O que você usa)
- `EVO-CINVENTORY-005` [em análise] - Busca dentro da Ajuda; "Sugeridas para você" no Criar; fichas de atalho em Pessoal, Casa e Dinheiro; Resumo…
- `EVO-COVERAGE-001` [em análise] J070
- `EVO-FINALREPOR-007` [em análise] P-05 Anotar
- `EVO-IA-097` [em análise; P2] Resolver IA-097: CriarJanela.tsx 1–3, 42–50, 145–158 remove campo e mostra 4 sugestões + mais; regras/busca.ts 1–36 preserva índice de…
- `EVO-OPERACAOCI-005` [em análise] 3. Se a integração não expuser essas operações, o titular pode criar um **fine-grained PAT com expiração** em…
- `EVO-P-05` [em análise] P-05 Captura: trazer de volta o Anotar como entrada universal
- `EVO-VCOVERAGERE-001` [em análise] J070

## Decisões do proprietário (4)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-007` Gus, 16/11/2026: abre o Criar (`CriarJanela.tsx`, Gus 16/11: sem campo de escrever; uma folha curta que sobe de baixo com as 4 opções da seção, `PRIMEIRO_DA_SECAO`, em pílulas duas por fileira, e o resto em Mais opções; cada opção abre a janela ou a página… (main:CLAUDE.md#L35)
- `DEC-M-217` Gus, 21/12/2026: O + abre direto a janela rápida Adicionar, no tipo da aba (Finanças: Gasto; Compras: Compra; o resto: Tarefa), com Tarefa · Gasto · Compra no alto, um campo com o teclado já aberto, pílulas prontas no lugar de campos e Salvar com Desfazer.… (thread "Adicionar tarefas e gastos a um clique" (projeto Homya): pedido às 07:03Z ("quero que seja a um clique"); às 07:07Z escolheu "B: o + abre direto a janela" no cartão de decisão; prints em project-files/adicionar-um-clique)
- `DEC-M-256` Marcel, 31/12/2026: O + de Finanças abre direto a página Conta do mês \| Gasto, já na aba Conta do mês. Nas outras abas, a janela do + tem Tarefa · Gasto · Conta · Compra no alto, e tocar em Gasto ou Conta leva à mesma página, com o nome já escrito: a janela c… (thread "Simplificar as telas do Homya" (projeto Homya): "eu aperto + e ele cria gasto, maior rolê pra criar uma conta" (05:57Z), "Quando aperto em detalhes vai pra uma página melhor, de conta e gasto" (05:59Z), "Essas três pílulas não estão alinhadas" (06:00Z) e "Publicar, abrindo em Conta" no cartão, com os prints (06:13Z))
- `DEC-M-257` Marcel, 31/12/2026: Tarefa, Gasto, Conta e Compra ficam na mesma tela Adicionar, inteira, cada um com as suas opções: tocar num tipo troca só o que está embaixo, sem abrir outra janela, e o nome e o valor já escritos continuam. O + de Finanças abre na Conta, … (thread "Simplificar as telas do Homya" (projeto Homya), 31/12/2026: "deixa todos iguais na mesma página com cada um com sua configuração, deixe preencher a tela toda também"; ok no cartão "Publicar tudo")
