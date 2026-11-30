# Assistente (Homya 2.0) (`assistente`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: assistente, homya 2, ia, inteligência, intenção, replanejar, imprevisto, memória, planejador, conversa, jarvis. Consulta rápida: `npm run context -- assistente`.

## Notas (escritas à mão)

<!-- manual -->
- **Fonte oficial e escopo:** [especificação](../../evolution/homya-2/especificacao.md), [escopo do MVP](../../evolution/homya-2/mvp.md), [estado](../../evolution/homya-2/execucao.md).
- **A IA interpreta, o código planeja, o banco aplica** (ADR 0006): a IA devolve só uma intenção tipada (`supabase/functions/assistente/contrato.ts`); o
  planejador (`src/dados/regras/assistente/`) calcula; as gravações passam pela fila e pelo RLS de sempre. Nenhuma tabela paralela para tarefas, planos ou compras.
- **Flag:** `app_metadata.homya_assistente` (só o admin muda); `user_metadata` nunca conta. Ler e apagar a própria memória vale mesmo sem a flag.
- **Custo:** teto de US$ 15/mês (Gus, 30/11) reservado antes de cada chamada (`assistente_ia_reservar`, v190); o texto do pedido nunca vai para log nem banco.
- **Sem IA:** o intérprete local entende o básico (imprevisto com horário, pouco sono, "hoje não consigo", compras) e nunca inventa.
- **Telas (lote 2):** `/hoje/assistente` (contar, revisar, resultado) e `/hoje/memoria`, entradas só com a flag. Nada se aplica sem o toque em Aplicar;
  o executor usa as gravações das telas (`useTarefas`, `useCompromissos`, `useCompras`), então fila, RLS e Desfazer são os de sempre.
  Plano e atividade ainda viram observação ("faça pela tela do plano"). A IA recebe só ref, título e origem; o id real fica no aparelho.
<!-- /manual -->

## Funcionalidades (6)

Catálogo: [assistente.yaml](../catalogos/funcionalidades/assistente.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `assistente` | Assistente (Homya 2.0) | Hoje > atalho Assistente (só com a flag) > /hoje/assistente | escondida | todos |
| · `assistente.contrato` | Contrato da intenção e política de risco | — | escondida | todos |
| · `assistente.interpretar` | Interpretar o pedido (IA no servidor e intérprete local) | — | escondida | todos |
| · `assistente.memoria` | O que o assistente lembra | /hoje/memoria (link na tela do assistente) | escondida | todos |
| · `assistente.planejador` | Planejador do dia (replanejar) | — | escondida | todos |
| · `assistente.revisao` | Revisar e aplicar o que muda | /hoje/assistente | escondida | todos |

### O que cada uma faz

- **Assistente (Homya 2.0)** (`assistente`): Pedido em texto vira intenção tipada; o app monta a proposta do dia; a pessoa revisa; o app executa pelas gravações de sempre. _Também: homya 2, ia, inteligência pessoal._
- **Contrato da intenção e política de risco** (`assistente.contrato`): Esquema v1 validado no servidor e no app; tudo ou nada; ferramentas em lista fechada; nenhuma ação externa no MVP.
- **Interpretar o pedido (IA no servidor e intérprete local)** (`assistente.interpretar`): Edge Function com flag lida no servidor, teto mensal reservado antes da chamada e texto fora dos logs; sem chave ou sem rede, o intérprete local entende o básico.
- **O que o assistente lembra** (`assistente.memoria`): Fatos só da pessoa (rotina, preferência, restrição...), ver, acrescentar e apagar; apagar vale mesmo sem a flag. _Também: memória, fatos._
- **Planejador do dia (replanejar)** (`assistente.planejador`): Compromisso rígido nunca muda; só o que colide se move; o opcional sai no cansaço; nada some (vai para amanhã). _Também: imprevisto, dormi pouco, hoje não consigo, plantão._
- **Revisar e aplicar o que muda** (`assistente.revisao`): Cada mudança proposta tem a sua chave; nada se aplica sem o toque em Aplicar; aplica pelas gravações das telas (fila, RLS, Desfazer) e pede o retorno (resolveu, em parte, não). _Também: aplicar, desfazer, aprovar._

### Regras

Estado das regras das 6 funcionalidades: 1 nos-filhos, 5 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Campo, tipo ou ferramenta desconhecidos recusam o pedido inteiro. (`assistente.contrato`; evidência: `supabase/functions/assistente/contrato.ts#validarPedido`)
- Ferramenta fora da lista é bloqueada e sempre pede aprovação. (`assistente.contrato`; evidência: `supabase/functions/assistente/contrato.ts#riscoDe`)
- Sem reconhecer o pedido, responde "não sei fazer isso ainda"; nunca inventa ação. (`assistente.interpretar`; evidência: `supabase/functions/assistente/simulado.ts#interpretarLocal`)
- Modelo sem preço conhecido é contado caro, nunca barato. (`assistente.interpretar`; evidência: `supabase/functions/assistente/ia.ts#custoMicro`)
- Acrescentar só com a flag; ler e apagar sempre (direito do titular). (`assistente.memoria`; evidência: `src/app/(abas)/hoje/memoria.tsx#PaginaMemoria`)
- Item que ainda cabe no horário dele não se move (estabilidade). (`assistente.planejador`; evidência: `src/dados/regras/assistente/planejador.ts#planejarDia`)
- Compromisso não é movido pelo assistente; conflito entre rígidos é mostrado, não resolvido. (`assistente.planejador`; evidência: `src/dados/regras/assistente/operacoes.ts#operacoesDoDia`)
- A IA recebe só referência, título e origem dos itens de hoje; o id real fica no aparelho. (`assistente.revisao`; evidência: `src/dados/regras/assistente/dia.ts#diaDoAssistente`)
- Ferramenta que o app ainda não aplica (plano, atividade) vira observação, nunca ação. (`assistente.revisao`; evidência: `src/dados/regras/assistente/revisao.ts#revisaoDoPedido`)
- Replanejar outro dia que não hoje vira pergunta; nunca um plano inventado. (`assistente.revisao`; evidência: `src/dados/regras/assistente/revisao.ts#revisaoDoPedido`)
- A mesma execução não se aplica duas vezes; o registro guarda só tipos e contagens, nunca o texto. (`assistente.revisao`; evidência: `src/dados/assistente.ts#useAssistente`)

## Código (7 arquivos, 748 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/dados/assistente.ts` | 169 | Homya 2.0 — o assistente no app (ADR 0005 e 0006): | useAssistenteLiberado, useAssistente, darRetorno, lerMemoria, salvarFato, apagarFato |
| `src/app/(abas)/hoje/assistente.tsx` | 153 | Homya 2.0 — o Assistente (ADR 0005 e 0006), só para quem tem a flag. | PaginaAssistente |
| `src/dados/regras/assistente/planejador.ts` | 146 | Homya 2.0 — planejador determinístico do dia (ADR 0006, especificação §3.3). | MARGEM, paraMinutos, planejarDia, mudancasReais |
| `src/dados/regras/assistente/operacoes.ts` | 97 | Homya 2.0 — da proposta às operações que a pessoa revisa (F13) e o app executa pelas gravações que já existem… | amanhaDe, operacoesDoDia, operacoesDiretas |
| `src/app/(abas)/hoje/memoria.tsx` | 91 | Homya 2.0 — o que o assistente lembra (F03, M-02, M-14): | PaginaMemoria |
| `src/dados/regras/assistente/dia.ts` | 46 | Homya 2.0 — do que o app já tem (tarefas, compromissos e lista de compras) ao dia que o planejador entende e … | DURACAO_TAREFA, DURACAO_COMPROMISSO, INICIO_DO_DIA, FIM_DO_DIA, diaDoAssistente, fatosValidos |
| `src/dados/regras/assistente/revisao.ts` | 46 | Homya 2.0 — do pedido entendido (intenções v1) à revisão que a pessoa aprova (F13). | APLICAVEIS, revisaoDoPedido |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `memory_facts` (le).

Funções do banco: `assistente_feedback`, `assistente_memoria_apagar`, `assistente_memoria_salvar`, `assistente_registrar`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/assistente-operacoes.test.ts`, `__tests__/assistente-planejador.test.ts`, `__tests__/assistente-revisao.test.ts`. Rodar: `npx jest __tests__/assistente-operacoes.test.ts __tests__/assistente-planejador.test.ts __tests__/assistente-revisao.test.ts`.
