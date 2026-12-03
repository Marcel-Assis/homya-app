# Assistente (Homya 2.0) (`assistente`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: assistente, homya 2, ia, inteligência, intenção, replanejar, imprevisto, memória, planejador, conversa, jarvis, mcp, conector, oauth, chatgpt, gemini, orbe, obsidiana, minha vida, planejar. Consulta rápida: `npm run context -- assistente`.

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

## Funcionalidades (10)

Catálogo: [assistente.yaml](../catalogos/funcionalidades/assistente.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `assistente` | Assistente (Homya 2.0) | Hoje > atalho Assistente (só com a flag) > /hoje/assistente | escondida | todos |
| · `assistente.area-h2` | Área do Homya 2 e permissão da IA | Seu perfil > Homya 2 (/eu/homya2) e /oauth/consent | escondida | todos |
| · `assistente.chat-h2` | Chat com a IA do Homya (Homya 2) | Homya 2 › Hoje › Converse com o Homya (/h2/conversa); servidor na rota /chat da Edge Function homya-mcp | escondida | todos |
| · `assistente.conector` | Conector do Homya para a IA da pessoa (Homya 2) | Edge Function homya-mcp (MCP Streamable HTTP sem estado); login pelo OAuth 2.1 do Supabase Auth | escondida | todos |
| · `assistente.contrato` | Contrato da intenção e política de risco | — | escondida | todos |
| · `assistente.interpretar` | Interpretar o pedido (IA no servidor e intérprete local) | — | escondida | todos |
| · `assistente.memoria` | O que o assistente lembra | /hoje/memoria (link na tela do assistente) | escondida | todos |
| · `assistente.planejador` | Planejador do dia (replanejar) | — | escondida | todos |
| · `assistente.revisao` | Revisar e aplicar o que muda | /hoje/assistente | escondida | todos |
| · `assistente.visual-h2` | Visual e telas da área do Homya 2 | Seu perfil > Homya 2 (/h2, só com a flag) | escondida | todos |

### O que cada uma faz

- **Assistente (Homya 2.0)** (`assistente`): Pedido em texto vira intenção tipada; o app monta a proposta do dia; a pessoa revisa; o app executa pelas gravações de sempre. _Também: homya 2, ia, inteligência pessoal._
- **Área do Homya 2 e permissão da IA** (`assistente.area-h2`): Em Seu perfil › Homya 2 (só com a flag) a pessoa copia o endereço do conector, vê e desconecta as IAs, vê os blocos e o que cada IA fez; em /oauth/consent permite ou recusa a IA. _Também: homya 2, área fechada, conectar sua ia, ias conectadas, permitir acesso._
- **Chat com a IA do Homya (Homya 2)** (`assistente.chat-h2`): Na área /h2, a pessoa conversa com a IA do Homya (Claude Haiku 5.5, paga pelo Homya, com teto de custo). A IA lê a rotina, os hábitos, as metas e o dia, tira dúvidas (ex.: como criar um hábito) e propõe mudanças com os mesmos blocos do conector; nada muda sem a pessoa tocar em Aplicar, e o que foi aplicado tem Desfazer. _Também: chat, conversa, converse com o homya, pergunte ou peça, haiku, ia paga pelo homya, propostas, aplicar, desfazer._
- **Conector do Homya para a IA da pessoa (Homya 2)** (`assistente.conector`): A pessoa conecta a IA que já usa (Claude, ChatGPT...) ao Homya; a IA usa 24 blocos prontos com o login da própria pessoa, para ler (perfil, dia, vários dias, tarefas abertas e feitas, anotações, busca, hábitos, metas, rotina, renda, contas), criar (tarefa, compromisso, compras, anotação), concluir tarefa e, com a confirmação da pessoa, mudar e apagar tarefa, compromisso e anotação e tirar da lista. _Também: mcp, conector, conectar ia, chatgpt, claude, gemini, blocos, scratch, oauth._
- **Contrato da intenção e política de risco** (`assistente.contrato`): Esquema v1 validado no servidor e no app; tudo ou nada; ferramentas em lista fechada; nenhuma ação externa no MVP.
- **Interpretar o pedido (IA no servidor e intérprete local)** (`assistente.interpretar`): Edge Function com flag lida no servidor, teto mensal reservado antes da chamada e texto fora dos logs; sem chave ou sem rede, o intérprete local entende o básico.
- **O que o assistente lembra** (`assistente.memoria`): Fatos só da pessoa (rotina, preferência, restrição...), ver, acrescentar e apagar; apagar vale mesmo sem a flag. _Também: memória, fatos._
- **Planejador do dia (replanejar)** (`assistente.planejador`): Compromisso rígido nunca muda; só o que colide se move; o opcional sai no cansaço; nada some (vai para amanhã). _Também: imprevisto, dormi pouco, hoje não consigo, plantão._
- **Revisar e aplicar o que muda** (`assistente.revisao`): Cada mudança proposta tem a sua chave; nada se aplica sem o toque em Aplicar; aplica pelas gravações das telas (fila, RLS, Desfazer) e pede o retorno (resolveu, em parte, não). _Também: aplicar, desfazer, aprovar._
- **Visual e telas da área do Homya 2** (`assistente.visual-h2`): A área /h2 tem tema próprio (obsidiana e prata, só escuro), menu próprio (Hoje, Minha vida, Planejar, Perfil) e a forma da IA com quatro estados. O Hoje mostra o Insight do dia, Atividades, Tempo livre e Seu dia (Agenda ou Prioridades) a partir do mesmo "Para hoje" do app. _Também: visual premium, obsidiana, orbe, forma da ia, minha vida, planejar, insight do dia, tempo livre._

### Regras

Estado das regras das 10 funcionalidades: 1 nos-filhos, 9 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Sem a flag, a página diz "ainda não liberado" e a tela de permissão só deixa voltar para a IA. (`assistente.area-h2`; evidência: `src/app/oauth/consent.tsx#Consentimento`)
- O pedido de acesso que chega sem login fica guardado na aba e volta depois de entrar. (`assistente.area-h2`; evidência: `src/dados/homya2.ts#useRetomarConsentimento`)
- Os blocos de leitura rodam na hora; os que mudam o Homya viram proposta (no máximo 3 por resposta) e só são aplicados quando a pessoa toca em Aplicar; o cartão aprovado é a confirmação das destrutivas. (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/chat.ts#conversar`)
- O texto do cartão é montado pelo código (e o nome da coisa vem do banco, com o RLS da pessoa), nunca pela IA. (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/chat.ts#resumoDaProposta`)
- Cada mudança aplicada devolve o caminho de volta (apagar o que nasceu, voltar os campos de antes, recriar o apagado); concluir tarefa não tem desfazer pelo chat. (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/index.ts#antesDeAplicar`)
- Criar hábito é aplicado no app, pela fila (useHabitos), com a mesma regra da tela de hábitos. (`assistente.chat-h2`; evidência: `src/app/(abas)/h2/conversa.tsx#ConversaH2`)
- Custo reservado antes de chamar a IA e acertado depois (livro da v190); teto de US$ 1 por pessoa e US$ 15 no total por mês; sem a chave HOMYA_CHAT_ANTHROPIC_KEY, responde que a IA ainda não está ligada. (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/index.ts#rotaChat`)
- Mensagem da pessoa até 600 letras; vão só as 12 mais recentes; a conversa fica só no aparelho (nunca no banco nem em log). (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/chat.ts#lerConversa`)
- Só conta com app_metadata.homya_2 (nunca user_metadata); sem token responde 401 com o endereço da descoberta do OAuth. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/index.ts`)
- Lê e grava com o token da pessoa (RLS de sempre); a service_role só entra na rota /chat, e só para o livro de custo da IA. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/index.ts`)
- O que a IA cria é "só minha" por padrão; anotação é sempre só da pessoa; contas só são lidas. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#lerNovaTarefa`)
- Item que já está na lista de compras não entra de novo (sem diferença de acento ou maiúscula). (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#lerCompras`)
- Cada gravação vai para o registro h2_registro (sem o texto da conversa); guarda as 200 mais recentes. (`assistente.conector`; evidência: `supabase/migrations/20261203020000_v191_homya2_conector.sql`)
- Todo bloco tem título e as três anotações explícitas (readOnlyHint, destructiveHint, openWorldHint), como pedem os diretórios do ChatGPT e do Claude; os 7 que mudam ou apagam são destrutivos. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts`)
- Mudar e apagar (tarefa, compromisso, anotação) e tirar da lista só com confirmado=true, que a IA manda depois do sim da pessoa; tarefa, compromisso e anotação só se a pessoa criou (a mesma regra do app). (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#lerEdicaoTarefa`)
- Hábitos, metas, rotina, renda e contas são só lidos; as regras de hábito, rotina (tipoDoDia, linhaDoDia) e renda do mês são as do app, conferidas lado a lado no teste. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#tipoDoDiaDaRotina`)
- Toda leitura devolve também structuredContent no formato do outputSchema do bloco; a busca tira os curingas do SQL e o que quebraria o filtro. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#lerBusca`)
- O endereço público é https://homya.app/mcp; o Worker do site repassa para a função e os metadados do OAuth saem com esse endereço (só os da lista BASES_PUBLICAS). (`assistente.conector`; evidência: `worker/index.ts#destinoDe`)
- A verificação de domínio da OpenAI sai em homya.app/.well-known/openai-apps-challenge, da variável OPENAI_APPS_CHALLENGE do wrangler.jsonc (vazia = 404). (`assistente.conector`; evidência: `worker/index.ts`)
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
- O tema da área é só escuro e passa no contraste AA como o resto do app. (`assistente.visual-h2`; evidência: `src/tema/h2.ts#coresH2`)
- O tempo livre vai de agora até a hora de dormir da Rotina (sem Rotina, 23h), sem o turno que ainda falta e sem a previsão das tarefas. (`assistente.visual-h2`; evidência: `src/dados/regras/h2.ts#tempoLivre`)
- O Insight do dia é escolhido pelo código, sem IA; o que venceu vem antes de tudo. (`assistente.visual-h2`; evidência: `src/dados/regras/h2.ts#insightDoDia`)
- Com reduzir movimento, a forma da IA fica parada e o estado vai no nome lido pelo leitor de tela. (`assistente.visual-h2`; evidência: `src/components/h2/Orbe.tsx#Orbe`)
- Com uma IA conectada (Claude, ChatGPT ou Gemini), o botão do fim do Hoje abre a conversa nela e diz "Conectada"; sem conexão, leva ao Perfil. (`assistente.visual-h2`; evidência: `src/dados/regras/h2.ts#enderecoDaIa`)
- Sem a flag, /h2 diz que ainda não está liberado. (`assistente.visual-h2`; evidência: `src/app/(abas)/h2/_layout.tsx#AreaH2`)

## Código (21 arquivos, 2272 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/app/(abas)/h2/index.tsx` | 278 | Homya 2 › Hoje (Gus, 03/12): | HojeH2 |
| `src/app/(abas)/h2/conversa.tsx` | 218 | Homya 2 › Conversa (Gus, 03/12): | ConversaH2 |
| `src/components/h2/Orbe.tsx` | 183 | A forma da IA no Homya 2 (Gus, 03/12): | NOME_DO_ESTADO, Orbe |
| `src/dados/assistente.ts` | 169 | Homya 2.0 — o assistente no app (ADR 0005 e 0006): | useAssistenteLiberado, useAssistente, darRetorno, lerMemoria, salvarFato, apagarFato |
| `src/app/(abas)/hoje/assistente.tsx` | 153 | Homya 2.0 — o Assistente (ADR 0005 e 0006), só para quem tem a flag. | PaginaAssistente |
| `src/dados/regras/assistente/planejador.ts` | 146 | Homya 2.0 — planejador determinístico do dia (ADR 0006, especificação §3.3). | MARGEM, paraMinutos, planejarDia, mudancasReais |
| `src/app/(abas)/eu/homya2.tsx` | 128 | Homya 2 — a área fechada (só com a flag homya_2): | PaginaHomya2 |
| `src/dados/homya2.ts` | 102 | Homya 2 — a área fechada dentro do app (ADR 0005): | ENDERECO_CONECTOR, useHomya2Liberado, lerAcessos, desconectar, lerRegistro, apagarRegistro, consentimentoPendente, esquecerConsentimento, useRetomarConsentimen… |
| `src/dados/regras/assistente/operacoes.ts` | 97 | Homya 2.0 — da proposta às operações que a pessoa revisa (F13) e o app executa pelas gravações que já existem… | amanhaDe, operacoesDoDia, operacoesDiretas |
| `src/components/h2/Tela.tsx` | 92 | As peças da casca do Homya 2 (Gus, 03/12): | ALTURA_MENU_H2, Marca, TelaH2, CartaoH2, MenuH2 |
| `src/app/(abas)/hoje/memoria.tsx` | 91 | Homya 2.0 — o que o assistente lembra (F03, M-02, M-14): | PaginaMemoria |
| `src/dados/regras/h2.ts` | 89 | Homya 2: | duracao, FIM_PADRAO, tempoLivre, insightDoDia, vistasDoDia, proximosDias, enderecoDaIa |
| `src/app/oauth/consent.tsx` | 81 | Homya 2 — a tela onde a pessoa permite (ou não) que a IA dela use o Homya. | Consentimento |
| `src/app/(abas)/h2/perfil.tsx` | 77 | Homya 2 › Perfil: | PerfilH2 |
| `src/dados/chatH2.ts` | 72 | Homya 2 — o chat dentro do app (Gus, 03/12). | MAX_LETRAS, lerConversaLocal, guardarConversaLocal, apagarConversaLocal, mensagemDaPessoa, historicoParaEnviar, perguntar, aplicarNoServidor |
| `src/app/(abas)/h2/planejar.tsx` | 61 | Homya 2 › Planejar: | Planejar |
| `src/app/(abas)/h2/_layout.tsx` | 59 | Homya 2: | AreaH2 |
| `src/app/(abas)/h2/vida.tsx` | 53 | Homya 2 › Minha vida: | MinhaVida |
| `src/dados/regras/assistente/dia.ts` | 46 | Homya 2.0 — do que o app já tem (tarefas, compromissos e lista de compras) ao dia que o planejador entende e … | DURACAO_TAREFA, DURACAO_COMPROMISSO, INICIO_DO_DIA, FIM_DO_DIA, diaDoAssistente, fatosValidos |
| `src/dados/regras/assistente/revisao.ts` | 46 | Homya 2.0 — do pedido entendido (intenções v1) à revisão que a pessoa aprova (F13). | APLICAVEIS, revisaoDoPedido |
| `src/tema/h2.ts` | 31 | Homya 2: | coresH2, ORBE_H2 |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `memory_facts` (le).

Funções do banco: `assistente_feedback`, `assistente_memoria_apagar`, `assistente_memoria_salvar`, `assistente_registrar`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/assistente-operacoes.test.ts`, `__tests__/assistente-planejador.test.ts`, `__tests__/assistente-revisao.test.ts`, `__tests__/h2-regras.test.ts`, `__tests__/tokens.test.ts`. Rodar: `npx jest __tests__/assistente-operacoes.test.ts __tests__/assistente-planejador.test.ts __tests__/assistente-revisao.test.ts __tests__/h2-regras.test.ts __tests__/tokens.test.ts`.

## Decisões do proprietário (3)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-M-015` Gus, 03/12/2026: Reabrir o homya.app e desenvolver o Homya 2 dentro do Homya 1, numa área que só abre para contas escolhidas (Gus e Marcel), usando o banco atual: as tabelas novas ficam num canto separado (prefixo h2_), os dados de hoje são os mesmos e não… (thread "Reabrir o homya.app e criar área do Homya 2" (projeto Homya))
- `DEC-M-017` Gus, 03/12/2026: A área do Homya 2 tem visual próprio, só no modo escuro, premium e futurista, com tokens próprios e contraste AA conferido como os demais; o resto do app segue o tema Suave v5. Substitui o "sem tema próprio" da ADR 0005 (DEC-M-004). Layout… (docs/product/decisoes/0008-homya-2-conector.md)
- `DEC-M-018` Gus, 03/12/2026: O Homya 2 ganha um chat com a IA dentro do app, pago pelo Homya (nenhuma IA deixa usar a assinatura da pessoa em outro app): Claude Haiku 5.5 no dia a dia e Claude Sonnet 5.5 na revisão semanal do progresso. Mensagens curtas, teto de custo… (thread "Integrar chat com IA no Homya 2" (projeto Homya), cartão de decisão 03:31Z)
