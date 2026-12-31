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
| · `busca.adicionar` | Adicionar a um toque (o +) | + (embaixo à direita) nas abas e páginas; no computador, o Adicionar do menu da lateral e a tecla N | implementada (__tests__/adicionar-rapido.test.ts) | todos · todas |
| · `busca.funcoes` | Buscar funções (Ajuda) | — | implementada | todos |

### O que cada uma faz

- **Criar (o +) e Anotar** (`busca`): O + abre direto a janela rápida Adicionar (DEC-M-217), no tipo da aba, com Tarefa · Gasto · Conta · Compra no alto (Gasto e Conta levam à página deles, DEC-M-256) e os outros tipos em Mais; desde 12/12/2026 (DEC-M-123) sem o campo da Mya, que fica no alto das abas e das páginas (DEC-M-171). O Anotar separa texto em itens de vários módulos. _Também: criar, botão mais, anotar, busca._
- **Adicionar a um toque (o +)** (`busca.adicionar`): Um toque no + abre a janela Adicionar (Gus 21/12/2026, DEC-M-217, prints em project-files/adicionar-um-clique): Tarefa · Gasto · Conta · Compra no alto, um campo com o teclado aberto, pílulas prontas (dia, quem faz, o que costuma acabar) e Salvar, que fecha e mostra o aviso com Desfazer. Antes eram 2 toques (a grade do Criar e o formulário). Desde a DEC-M-256 (Marcel, 31/12/2026) o Gasto e a Conta abrem a página Conta do mês \| Gasto. _Também: adicionar, janela rápida, um clique, um toque, mais._

### Regras

Estado das regras das 3 funcionalidades: 1 nos-filhos, 1 lido-no-codigo, 1 nao-verificado (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- A janela abre no tipo da aba: em Finanças, direto na página Conta do mês \| Gasto, já na Conta (DEC-M-256); Compras na Compra, o resto (Hoje, Casa, Pessoal e as páginas) na Tarefa; sem Finanças ligado, o Gasto e a Conta somem do alto. (`busca.adicionar`; evidência: `src/dados/regras/adicionar.ts#tipoDaAba`)
- O Gasto e a Conta têm página própria: tocar neles no alto da janela leva o nome já escrito para a página, que tem as duas abas (DEC-M-256). Os widgets de gasto abrem a mesma página, na aba Gasto. (`busca.adicionar`; evidência: `src/dados/regras/adicionar.ts#temPagina`)
- Paguei a luz (revisão do produto, ok do Gus 22/12/2026, DEC-M-225): no Novo gasto (pago na hora e sem dividir), o nome de uma conta do mês ainda não paga ("Luz", "paguei a luz", "conta de água") marca essa conta como paga com o valor e o dia escritos, em vez de anotar um gasto que somaria com ela. Compara sem acento e sem "paguei/pago/a conta de"; só quando uma conta só bate; só a conta do mesmo Quem vê do gasto (o gasto Só eu só paga conta Só eu); a dividida e a "só eu" de outra pessoa ficam de fora. (`busca.adicionar`; evidência: `src/dados/regras/adicionar.ts#contaDoGasto`)
- A tarefa lê o que foi escrito ("lavar o carro sexta 18h") como o formulário completo; a pílula de dia vale quando não há dia escrito. Quem vê fica no alto (DEC-M-124) quando há com quem dividir; aberta do Pessoal nasce Só eu. (`busca.adicionar`; evidência: `src/components/AdicionarRapido.tsx#AdicionarRapido`)
- Mais detalhes abre o formulário completo de antes com o nome, o dia e o Quem vê já escolhidos (a compra não tem: o resto fica na lista de Compras); no limite do Grátis, Salvar abre o formulário, que mostra o Plus. (`busca.adicionar`; evidência: `src/components/CriarJanela.tsx#CriarProvider`)
- Os outros tipos (agenda, anotação, projeto…) ficam numa fileira Mais, na ordem do uso deste aparelho; no Pessoal, o Hábito vem primeiro (DEC-M-201). (`busca.adicionar`; evidência: `src/components/CriarJanela.tsx#CriarProvider`)

## Integrações (1)

| ID | De → para | Estado | Como |
|---|---|---|---|
| `I33` | busca → transversal | existente | O texto é separado e classificado (adivinhar) em compra, conta, gasto, compromisso, abastecimento, tarefa ou anotação, e cada parte grava no módulo dela, com Desfazer. |

## Código (6 arquivos, 1098 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/regras/anotar.ts` | 370 | O Anotar (o + do menu), sem tela e sem rede (testado em __tests__/anotar.test.ts). | TIPOS, tiposDe, MAX_PARTES, dobrar, chaveProduto, PREFIXO_NOTA, ehNota, separar, lerQuando, lerConta, lerQtd, lerGasto, lerAbastecer, adivinhar, parte, faltaNa… |
| `src/dados/regras/busca.ts` | 211 | Buscar no Homya, dentro do Anotar (escolha do Gus, 21/10: | FUNCOES, buscar, SO_DA_PESSOA, daCasa, GRUPOS_CRIAR, PRIMEIRO_DA_SECAO, gruposDaSecao, ORDEM_SUGERIDAS, sugeridas, secaoDaAba, ATALHOS, PRINCIPAIS_DO_CRIAR, pr… |
| `src/components/AdicionarRapido.tsx` | 209 | A janela rápida do + (Gus 21/12/2026, DEC-M-217, prints em project-files/adicionar-um-clique): | AdicionarRapido |
| `src/components/CriarJanela.tsx` | 160 | Criar (o + do menu, em qualquer tela). | useAbrirCriar, useCriarDireto, CriarProvider |
| `src/components/Criar.tsx` | 97 | O que o Anotar abre por cima (escolha do Gus, 21/10): | useMostrar, useIrPara, JanelasDoCriar |
| `src/dados/regras/adicionar.ts` | 51 | Adicionar a um toque (Gus 21/12/2026, DEC-M-217, prints em project-files/adicionar-um-clique): | TIPOS_RAPIDOS, temPagina, TITULO_DO_TIPO, tipoDaAba, tipoDoEndereco, SALVAR_DO_TIPO, tirarPaguei, contaDoGasto |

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

## Decisões do proprietário (3)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-007` Gus, 16/11/2026: abre o Criar (`CriarJanela.tsx`, Gus 16/11: sem campo de escrever; uma folha curta que sobe de baixo com as 4 opções da seção, `PRIMEIRO_DA_SECAO`, em pílulas duas por fileira, e o resto em Mais opções; cada opção abre a janela ou a página… (main:CLAUDE.md#L35)
- `DEC-M-217` Gus, 21/12/2026: O + abre direto a janela rápida Adicionar, no tipo da aba (Finanças: Gasto; Compras: Compra; o resto: Tarefa), com Tarefa · Gasto · Compra no alto, um campo com o teclado já aberto, pílulas prontas no lugar de campos e Salvar com Desfazer.… (thread "Adicionar tarefas e gastos a um clique" (projeto Homya): pedido às 07:03Z ("quero que seja a um clique"); às 07:07Z escolheu "B: o + abre direto a janela" no cartão de decisão; prints em project-files/adicionar-um-clique)
- `DEC-M-256` Marcel, 31/12/2026: O + de Finanças abre direto a página Conta do mês \| Gasto, já na aba Conta do mês. Nas outras abas, a janela do + tem Tarefa · Gasto · Conta · Compra no alto, e tocar em Gasto ou Conta leva à mesma página, com o nome já escrito: a janela c… (thread "Simplificar as telas do Homya" (projeto Homya): "eu aperto + e ele cria gasto, maior rolê pra criar uma conta" (05:57Z), "Quando aperto em detalhes vai pra uma página melhor, de conta e gasto" (05:59Z), "Essas três pílulas não estão alinhadas" (06:00Z) e "Publicar, abrindo em Conta" no cartão, com os prints (06:13Z))
