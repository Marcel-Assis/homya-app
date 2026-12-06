# IA do Homya (blocos, conector e chat) (`assistente`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: assistente, homya 2, homya core, ia, inteligência, conversa, chat, mcp, conector, oauth, chatgpt, claude, gemini, blocos, criar por frase. Consulta rápida: `npm run context -- assistente`.

## Notas (escritas à mão)

<!-- manual -->
- **Rumo (Gus, 04/12/2026, DEC-M-019, [ADR 0009](../decisoes/0009-foco-na-casa.md)):** o Homya volta ao foco da casa e a IA fica como o motor que monta as coisas por
  frase ("treino de perna seg e qui", "conta de luz todo dia 10, dividida"), sem a pessoa precisar de plano de IA por fora. A área escura `/h2` e o assistente da v190 saíram.
- **Blocos:** a IA nunca recebe SQL; só chama os blocos de `supabase/functions/homya-mcp/blocos.ts`, com o token da pessoa (RLS de sempre).
- **Dois caminhos, o mesmo motor:** o conector MCP (a IA da pessoa, OAuth do Supabase Auth, consentimento em `/oauth/consent`) e o chat (rota `/chat`, IA paga pelo Homya,
  livro de custo `private.ai_usage` da v190 e teto por pessoa). No chat, o que muda vira proposta e só se aplica com o toque em Aplicar, com Desfazer.
- **Flag:** `app_metadata.homya_2` (só o admin muda); hoje só a conta do Marcel.
- **Próximo:** a estratégia do plano com IA (custo por pedido, cota, preço) e a tela do pedido por frase no app normal, com prints antes.
<!-- /manual -->

## Funcionalidades (4)

Catálogo: [assistente.yaml](../catalogos/funcionalidades/assistente.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| `assistente` | IA do Homya (blocos, conector e chat) | Seu perfil › Conectar a sua IA (só com a flag); Edge Function homya-mcp | escondida | todos |
| · `assistente.area-h2` | Área do Homya 2 e permissão da IA | Seu perfil > Homya 2 (/eu/homya2) e /oauth/consent | escondida | todos |
| · `assistente.chat-h2` | Chat com a IA do Homya | Tela Peça ao Homya (/pedir, Homya Seda, prints v15 aprovados), aberta pelo campo da IA do Hoje para as contas com a flag homya_2; servidor na rota /chat da Edge Function homya-mcp | escondida | todos |
| · `assistente.conector` | Conector do Homya para a IA da pessoa (Homya 2) | Edge Function homya-mcp (MCP Streamable HTTP sem estado); login pelo OAuth 2.1 do Supabase Auth | escondida | todos |

### O que cada uma faz

- **IA do Homya (blocos, conector e chat)** (`assistente`): O motor de blocos do Homya: a IA (a da pessoa, pelo conector, ou a do Homya, pelo chat) só lê e muda o Homya com blocos prontos, pelo RLS da pessoa. Em testes, só para contas com a flag homya_2. _Também: homya 2, ia, inteligência, homya core, criar por frase._
- **Área do Homya 2 e permissão da IA** (`assistente.area-h2`): Em Seu perfil › Conectar a sua IA (só com a flag) a pessoa copia o endereço do conector, vê e desconecta as IAs, vê os blocos e o que cada IA fez; em /oauth/consent permite ou recusa a IA. _Também: homya 2, área fechada, conectar sua ia, ias conectadas, permitir acesso._
- **Chat com a IA do Homya** (`assistente.chat-h2`): A pessoa conversa com a IA do Homya (Claude Haiku 5.5, paga pelo Homya, com cota de pedidos por mês e teto de custo). A IA lê a rotina, os hábitos, as metas e o dia, tira dúvidas (ex.: como criar um hábito) e propõe mudanças com os mesmos blocos do conector; nada muda sem a pessoa tocar em Aplicar, e o que foi aplicado tem Desfazer. Antes do primeiro pedido, a janela Antes de começar diz o que vai para a Anthropic e pede o ok (regra 5.1.2 da Apple); sem o ok nada vai ao servidor, nem o uso do mês nem o pedido vindo do Hoje; desligar a chave IA do Homya em Seu perfil (Privacidade) pede de novo. _Também: chat, conversa, converse com o homya, pergunte ou peça, haiku, ia paga pelo homya, propostas, aplicar, desfazer._
- **Conector do Homya para a IA da pessoa (Homya 2)** (`assistente.conector`): A pessoa conecta a IA que já usa (Claude, ChatGPT...) ao Homya; a IA usa 37 blocos prontos com o login da própria pessoa, para ler (perfil, dia, vários dias, tarefas abertas e feitas, anotações, busca, hábitos, metas, rotina, renda, contas, gastos, plano do mês, o que lembra), criar (tarefa, compromisso, compras, anotação, conta, gasto), lembrar, concluir tarefa e, com a confirmação da pessoa, pagar e desmarcar conta, mudar e apagar tarefa, compromisso, anotação e conta, apagar gasto, mudar o plano do mês, esquecer e tirar da lista. _Também: mcp, conector, conectar ia, chatgpt, claude, gemini, blocos, scratch, oauth._

### Regras

Estado das regras das 4 funcionalidades: 1 nos-filhos, 3 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Sem a flag, a página diz "ainda não liberado" e a tela de permissão só deixa voltar para a IA. (`assistente.area-h2`; evidência: `src/app/oauth/consent.tsx#Consentimento`)
- O pedido de acesso que chega sem login fica guardado na aba e volta depois de entrar. (`assistente.area-h2`; evidência: `src/dados/homya2.ts#useRetomarConsentimento`)
- Memória de preferências (memory_facts da v190, liberada para a flag homya_2 pela v193): a IA propõe lembrar só o que a pessoa contou, pelo cartão; esquecer é destrutivo e volta com Desfazer; o que ela lembra vai em cada pedido; a pessoa vê e esquece em Seu perfil › Conectar a sua IA (toque, com Desfazer). Até 300 itens, só da pessoa, some com a conta. (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/blocos.ts#lerLembrar`)
- A resposta aparece aos poucos (Gus 04/12): o app pede com fluxo=true e o servidor manda uma linha JSON por pedaço de texto e, no fim, a resposta inteira com propostas, botões e fontes; a tela mostra a última volta que já tem texto, sem a linha » dos próximos pedidos. Onde o fetch não entrega em pedaços, vai do jeito de sempre, de uma vez. (`assistente.chat-h2`; evidência: `src/dados/chatH2.ts#textoAoVivo`)
- Mexer na proposta antes de aplicar (Gus 04/12, "Tirar linha e editar no cartão"): no pacote, cada linha aberta tem um X que a deixa riscada com Voltar, e o botão vira "Aplicar N"; tocar numa linha (ou no cartão único) abre os campos ali mesmo (nome, dia, hora, fim, repetir, valor, vencimento, conforme o bloco), com o erro embaixo do campo; o campo que não mudou fica como veio, e o fim do compromisso precisa de início e vem depois dele. Só tarefa, compromisso, conta, gasto e hábito são editáveis; o resumo novo segue o do servidor. (`assistente.chat-h2`; evidência: `src/dados/chatH2.ts#editarProposta`)
- Sugestões no Hoje (Gus 04/12): com a IA liberada, um cartão "A IA pode resolver" logo abaixo do campo da IA mostra até 3 coisas do dia (conta que vence hoje ou amanhã, 3+ tarefas atrasadas, tarefas da casa que repetem sem dono, casa sem contas, lista com 8+ itens), montadas no app sem chamar a IA; o toque abre o chat com o pedido já enviado (pedir?pedido=). (`assistente.chat-h2`; evidência: `src/dados/regras/sugestoesIA.ts#sugestoesDaIA`)
- Pesquisa na web pela busca da própria API (web_search_20250305 no Haiku), no máximo 2 por mensagem, só quando precisa de algo atual ou a pessoa pede; cada busca (US$ 0,01) entra no custo da pessoa e as fontes (só https, até 4; quando a resposta não cita nenhuma, os até 3 sites que a busca trouxe) aparecem como links embaixo da resposta (Gus 04/12, DEC-M-026). (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/chat.ts#fontesDa`)
- Os blocos de leitura rodam na hora; os que mudam o Homya viram proposta (até 12 por resposta; duas ou mais formam um pacote, num cartão só com um Aplicar e um Desfazer para tudo, aplicado numa ida só ao servidor) e só são aplicados quando a pessoa toca em Aplicar; o cartão aprovado é a confirmação das destrutivas. (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/chat.ts#conversar`)
- Cartão prometido (retorno de teste 06/12/2026: "é só tocar em Aplicar" sem cartão): se a resposta fala em Aplicar ou no cartão e nenhum bloco foi chamado, a IA é cobrada uma vez para chamar os blocos; se ainda assim não vier proposta, a resposta vira "Não consegui montar o cartão desta vez", nunca a promessa. As linhas "(Propostas: …)" do histórico que a IA copiar saem do texto. (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/chat.ts#prometeCartao`)
- O alto do chat (Hoje, Conversas, Nova conversa) fica parado acima da rolagem: a conversa abre no fim e o menu continua à vista (retorno de teste 06/12/2026). (`assistente.chat-h2`; evidência: `src/app/(abas)/pedir.tsx#Pedir`)
- O texto do cartão é montado pelo código (e o nome da coisa vem do banco, com o RLS da pessoa), nunca pela IA. (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/chat.ts#resumoDaProposta`)
- Cada mudança aplicada devolve o caminho de volta (apagar o que nasceu, voltar os campos de antes, recriar o apagado); concluir tarefa não tem desfazer pelo chat. (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/index.ts#antesDeAplicar`)
- Várias conversas (Gus 04/12, como no ChatGPT; guardadas só no aparelho, escolha do Gus): no alto do chat, um ícone abre a lista "Conversas" (título = primeiro pedido, a hora, ontem ou o dia, a aberta marcada, lixeira por linha) com "Nova conversa"; outro ícone começa uma nova. Abre a mais recente; ficam as 30 mais recentes; a conversa única de antes vira a primeira da lista. Trocar fica travado enquanto a IA responde. (`assistente.chat-h2`; evidência: `src/dados/chatH2.ts#juntarNoIndice`)
- Cota de pedidos (Gus 04/12, DEC-M-031, v195): cada mensagem que chega à IA é um pedido; Grátis tem 5 por mês (era 10 até 05/12) e Plus 400 (private.plus_de), mais o pacote extra do mês (private.ai_pedidos_extra, +100 por R$ 4,90, ainda sem cobrança: só o admin grava); falha do servidor não conta. Um teto geral em custo (HOMYA_CHAT_TETO_GLOBAL_MICRO, US$ 4 por mês) pausa a IA para todos antes de passar do orçamento. Ao bater, o chat avisa (quantos pedidos, que voltam no dia 1 e, para quem não é Plus, que no Plus são 400) e o resto do app segue igual. Embaixo do campo do chat, a pessoa vê quanto já usou no mês ("3 de 400 pedidos de IA usados em dezembro"; em alerta quando faltam 20% ou menos; quando acaba, o envio para), lido ao abrir pela rota /chat com uso=true (v196, não gasta pedido) e atualizado a cada resposta. O custo segue reservado antes e acertado depois (livro da v190); sem a chave HOMYA_CHAT_ANTHROPIC_KEY, responde que a IA ainda não está ligada. (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/index.ts#rotaChat`)
- Mensagem da pessoa até 600 letras; vão só as 12 mais recentes; a conversa fica só no aparelho (nunca no banco nem em log). (`assistente.chat-h2`; evidência: `supabase/functions/homya-mcp/chat.ts#lerConversa`)
- Rodapé compacto (Gus 05/12/2026, prints em project-files/chat-rodape-compacto): ao descer a conversa, saem as sugestões, a linha do uso e o menu de baixo, e fica só o campo do pedido, para sobrar área de leitura; ao subir (folga de 12 px para o tremor do dedo), perto do alto, ao tocar no campo, ao trocar de conversa ou ao sair do chat, tudo volta. A rolagem que o próprio app faz (ir ao fim quando a resposta cresce) e o quique do iPhone no fim não contam; com "reduzir movimento", troca sem animação. (`assistente.chat-h2`; evidência: `src/dados/regras/rodapeDoChat.ts#rodapeAoRolar`)
- Sugestões acima do campo (Gus 05/12/2026): os próximos pedidos que a última resposta trouxe; sem eles, até 4 que mudam com o dia: primeiro o que está acontecendo (os mesmos pedidos do cartão do Hoje: conta vencendo, tarefas atrasadas, sem dono, casa sem contas, lista cheia), depois os de costume pela hora (à noite, "O que tenho amanhã?" primeiro) e pelo que a casa tem (lista com itens, contas cadastradas). O que já foi pedido na conversa não aparece de novo. (`assistente.chat-h2`; evidência: `src/dados/regras/sugestoesIA.ts#sugestoesDoChat`)
- Só conta com app_metadata.homya_2 (nunca user_metadata); sem token responde 401 com o endereço da descoberta do OAuth. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/index.ts`)
- Lê e grava com o token da pessoa (RLS de sempre); a service_role só entra na rota /chat, e só para o livro de custo da IA. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/index.ts`)
- O que a IA cria é "só minha" por padrão (conta e gasto também); anotação é sempre só da pessoa. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#lerNovaTarefa`)
- Item que já está na lista de compras não entra de novo (sem diferença de acento ou maiúscula). (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#lerCompras`)
- Cada gravação vai para o registro h2_registro (sem o texto da conversa); guarda as 200 mais recentes. (`assistente.conector`; evidência: `supabase/migrations/20261203020000_v191_homya2_conector.sql`)
- Todo bloco tem título e as três anotações explícitas (readOnlyHint, destructiveHint, openWorldHint), como pedem os diretórios do ChatGPT e do Claude; os 13 que mudam, pagam ou apagam são destrutivos. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts`)
- Mudar e apagar (tarefa, compromisso, anotação) e tirar da lista só com confirmado=true, que a IA manda depois do sim da pessoa; tarefa, compromisso e anotação só se a pessoa criou (a mesma regra do app). (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#lerEdicaoTarefa`)
- Rotina e renda são só lidas; as regras de hábito, rotina (tipoDoDia, linhaDoDia) e renda do mês são as do app, conferidas lado a lado no teste. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#tipoDoDiaDaRotina`)
- Hábitos e metas pela IA (Gus, 04/12/2026, DEC-M-026, bloco 3; "sim" do Gus em 06/12 para seguir): editar_habito (nome, alvo, período do hábito, prazo), pausar_habito (a mesma pausa do app em cfg.pauses, conferida no teste; retomar volta; mudar os dias é retomar e pausar de novo, para o desfazer voltar exato), registrar_progresso (uma linha em goal_entries no dia, nunca no futuro; água, luta e os especiais só no app), apagar_registro (só o seu e só dos tipos que registrar_progresso refaz), apagar_habito (só sem registros: o que tem histórico se pausa) e criar_meta (guardar, número ou contar; só da pessoa por padrão). Só quem criou muda, pausa ou apaga; tudo vira cartão com desfazer. Criar hábito segue no app (criar_habito). (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#pausaDoHabito`)
- Dinheiro da casa (Gus, 04/12/2026, DEC-M-019): pagar conta grava o pagamento como o pagarMes do app (por você, hoje) e o gatilho push_bill_paid avisa a casa; conta nova com quem paga (pelo nome de quem mora na casa) e o tipo pelo nome; gasto com o tipo do app; apagar conta só sem pagamento; apagar gasto só de quem anotou. Os tipos de gasto e de conta são os do app, conferidos no teste. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#linhaConta`)
- Plano do mês pela IA (Gus, 04/12/2026, DEC-M-019): mudar_plano grava o mesmo households.money_plan das janelas do Dinheiro › Plano (divisão, dividir ou não a renda, parte do tipo, limite por tipo) e a verba do mercado; vale para a casa toda, pede confirmado=true e o desfazer volta os mesmos campos. ver_plano mostra os limites com o que já saiu (contas pagas e gastos). As listas de tipos e partes são as do app, conferidas no teste. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#lerMudarPlano`)
- Quem faz e revezar (retorno de teste 06/12/2026: a IA dizia que não dava para atribuir tarefa): criar_tarefa e editar_tarefa aceitam quem_faz (nome de quem mora na casa, "eu" ou o id; "" deixa sem responsável) e revezar (2 a 6 nomes na ordem, só em tarefa que repete; [] tira). Gravam como o app: assigned_to = de quem é a vez e opts.r = a ordem, que o banco passa adiante ao concluir; quem faz ou revezar deixam a tarefa da casa (a só sua fica sem responsável, como pede o banco); alguém de fora da ordem fica fixo e tira o revezamento. O dia e as tarefas abertas mostram de quem é cada uma e o revezamento. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#lerEdicaoTarefa`)
- Toda leitura devolve também structuredContent no formato do outputSchema do bloco; a busca tira os curingas do SQL e o que quebraria o filtro. (`assistente.conector`; evidência: `supabase/functions/homya-mcp/blocos.ts#lerBusca`)
- O endereço público é https://homya.app/mcp; o Worker do site repassa para a função e os metadados do OAuth saem com esse endereço (só os da lista BASES_PUBLICAS). (`assistente.conector`; evidência: `worker/index.ts#destinoDe`)
- A verificação de domínio da OpenAI sai em homya.app/.well-known/openai-apps-challenge, da variável OPENAI_APPS_CHALLENGE do wrangler.jsonc (vazia = 404). (`assistente.conector`; evidência: `worker/index.ts`)

## Código (11 arquivos, 1820 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/app/(abas)/pedir.tsx` | 828 | Peça ao Homya (Gus, 04/12/2026, prints v15 em homya-casa-visual/v15-pedido): | Pedir |
| `src/dados/chatH2.ts` | 411 | Homya 2 — o chat dentro do app (Gus, 03/12). | MAX_LETRAS, restaurarConversa, casaDaProposta, MAX_CONVERSAS, novaConversaId, tituloDaConversa, juntarNoIndice, quandoDaConversa, lerConversas, lerConversaLoca… |
| `src/app/(abas)/eu/homya2.tsx` | 147 | Homya 2 — a área fechada (só com a flag homya_2): | PaginaHomya2 |
| `src/dados/homya2.ts` | 120 | Homya 2 — a área fechada dentro do app (ADR 0005): | ENDERECO_CONECTOR, useHomya2Liberado, lerAcessos, desconectar, lerRegistro, apagarRegistro, lerMemoria, esquecerMemoria, voltarMemoria, consentimentoPendente, … |
| `src/app/oauth/consent.tsx` | 81 | Homya 2 — a tela onde a pessoa permite (ou não) que a IA dela use o Homya. | Consentimento |
| `src/dados/regras/sugestoesIA.ts` | 67 | Sugestões no Hoje (Gus 04/12, próximo lote da IA): | sugestoesDaIA, sugestoesDoChat |
| `src/components/seda/ConsentimentoIA.tsx` | 66 | A janela de consentimento da IA (regra 5.1.2(i) da Apple, Gus 05/12/2026): | ConsentimentoIA |
| `src/dados/usoIA.ts` | 37 | O último uso da IA que o servidor mandou, guardado no aparelho para o contador do campo das abas (regras em r… | guardarUso, useUsoGuardado |
| `src/dados/consentimentoIA.ts` | 24 | Consentimento da IA (regra 5.1.2(i) da Apple, Gus 05/12/2026): | VERSAO_CONSENTIMENTO_IA, lerConsentimentoIA, aceitarConsentimentoIA, retirarConsentimentoIA |
| `src/dados/regras/usoIA.ts` | 20 | O contador de pedidos da IA no campo de baixo das abas (varredura de UX, Gus 06/12/2026): | contadorDoCampo |
| `src/dados/regras/rodapeDoChat.ts` | 19 | O rodapé compacto do chat da IA (Gus, 05/12/2026: | PERTO_DO_ALTO, FOLGA_DO_DEDO, rodapeAoRolar |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `memory_facts` (le).

Funções do banco: `assistente_memoria_apagar`, `assistente_memoria_salvar`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/chat-pedido.test.ts`, `__tests__/consentimento-ia.test.ts`, `__tests__/rodape-do-chat.test.ts`, `__tests__/sugestoes-ia.test.ts`, `__tests__/uso-ia-campo.test.ts`. Rodar: `npx jest __tests__/chat-pedido.test.ts __tests__/consentimento-ia.test.ts __tests__/rodape-do-chat.test.ts __tests__/sugestoes-ia.test.ts __tests__/uso-ia-campo.test.ts`.

## Decisões do proprietário (2)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-M-026` Gus, 04/12/2026: A IA do Homya pesquisa na web (até 2 buscas por mensagem, só quando precisa de algo atual ou a pessoa pede, com as fontes como links), passa a receber o resumo dos últimos e dos próximos 7 dias em cada pedido, ganha memória de preferências… (thread "Fazer a IA do Homya mexer no app todo" (projeto Homya), cartão "Sigo a ordem da proposta: pesquisa, contexto, memória e sugestões?", opção "Seguir a ordem da proposta" (proposta https://claude.ai/artifact/LoaBRErJmGgUgnFkJDSGYb))
- `DEC-M-031` Gus, 04/12/2026, 05/12/2026: A IA do Homya tem cota de pedidos por mês: Grátis 5 (era 10; Gus, 05/12, cartão na thread "Preparar o Homya para as lojas"), Plus 400, e um pacote extra de +100 pedidos por R$ 4,90 (preparado no banco; a cobrança vem depois). Um teto geral… (thread "Fazer a IA do Homya mexer no app todo" (projeto Homya), mensagens do Gus "acha melhor termos um teto pra cada usuario...", "ou pagam a IA no plus" e "pode colocar")
