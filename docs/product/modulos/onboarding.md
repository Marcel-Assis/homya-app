# Boas-vindas, prévias e dicas (`onboarding`)

> Gerado por `npm run docs:gerar` a partir de [modulos.yaml](../catalogos/modulos.yaml), dos catálogos e do índice do código (main conferida: 35ebd24). Só o trecho "Notas" é escrito à mão.

Palavras que levam aqui: boas-vindas, começo, primeiros passos, como funciona, prévia, dica, dicas, tutorial, onboarding. Consulta rápida: `npm run context -- onboarding`.

## Notas (escritas à mão)

<!-- manual -->
- Começar e voltar sem preguiça (Gus 25/12/2026, DEC-M-246, prints em project-files/comecar-sem-preguica): a entrada pede só o nome e com quem mora; cada área (Casa, Compras, Finanças) monta-se na 1ª visita numa folha pulável (`components/comecar/MontarArea.tsx`, chaves de dica `mtcasa`, `mtcompras`, `mtfinancas`) e o guia da aba espera a folha fechar. Quem volta: `useVoltou` guarda o último dia aberto **por aparelho** (o `last_seen` do banco é regravado ao abrir e não serve); o cartão do Hoje (`DeVolta`) aparece com coisa velha, e a folha "Pôr em dia" da área abre sozinha uma vez por volta (14 dias fora ou vindo do cartão). O que é "velho" mora em `regras/comecar.ts#coisaVelha`. No Plus, o pedido vai ao chat por `/pedir?pedido=` e a Mya responde com o cartão em pacote (blocos que já existiam; nada novo no homya-mcp).
- Entrada na Seda (lote 8, Gus 04/12/2026): a tela inicial já mostra que a IA tira dúvidas e monta estratégias (`ExemploDaIa`); os exemplos nunca usam nome de pessoa.
- Boas-vindas inspiradas no Bevel (Gus 05/12/2026, DEC-M-037): Abertura (5 cartões, uma vez por aparelho, `homya-abertura-vista`) → entrar com a promessa de privacidade → "Prazer, nome!" (nome da Apple/Google; sem ele, o apelido) → perguntas → "Montando a casa" (a casa nasce aqui) → avisos (pula se já ligados ou sem push) → convite (só quem mora junto) → "Como conheceu" (v197, opcional) → "Tudo pronto". A tela `casas` segura as boas-vindas abertas até o "Começar", mesmo se a lista de casas recarregar.
- "Revezando entre vocês": quem cria ainda está sozinho(a) e o rodízio pede 2 pessoas; a tarefa nasce com `opts.rj` e o gatilho `members_revezar` (v197) põe quem entra no fim da vez. Desde a v199 (Gus 06/12), quem já saiu da casa deixa a vez quando alguém entra e não conta no limite de 6. As 3 tarefas prontas antigas (TRES) saíram: agora são as que a pessoa marca.
- As boas-vindas não têm campo de frase: quem chega ainda não tem a IA liberada (flag `homya_2`). Com ela, a 1ª vez no Hoje abre "Peça ao Homya" (`PecaAoHomya`, guardado no aparelho).
- Passeio de cada aba (Gus 12/12/2026, DEC-M-105): na 1ª visita a cada aba (só quem chegou depois da Seda; mesmas chaves `gs*` do guia antigo, então quem já viu não vê de novo), a aba escurece e só o ponto explicado acende. Hoje: o +, a Mya e a agenda. Casa: tarefas, Quem mora, Custos da casa (DEC-M-106). Compras: campo, lista, abas. Finanças: Montar o mês (ou o cartão), Casa/Pessoal/Tudo, setas. Pessoal: "Só você vê" e Criar um hábito. Ponto fora da tela = passo pulado; nenhum ponto = não abre (e a chave já ficou marcada). No Hoje, a janela "Peça ao Homya" espera o passeio fechar.
- Aba vazia com um botão só (`VazioSeda`): Hoje sem nada criado e sem os Primeiros passos à vista ("Seu dia está livre", Criar a primeira tarefa); Pessoal sem hábito ("Comece com um hábito", pílulas Beber água/Ler/Treinar). Casa (Montar a casa), Finanças (Montar o seu mês) e Compras (itens comuns) já tinham o primeiro passo.
<!-- /manual -->

## Funcionalidades (7)

Catálogo: [hoje.yaml](../catalogos/funcionalidades/hoje.yaml), [perfil.yaml](../catalogos/funcionalidades/perfil.yaml). Estado = o que existe no código; validação = o que comprova.

| ID | Nome | Onde | Estado | Plano / plataforma |
|---|---|---|---|---|
| · `hoje.oquemudou` | O que mudou de lugar | — | removida | todos |
| · `hoje.primeirospassos` | Primeiros passos e Próximo passo | — | implementada | todos |
| `onboarding` | Boas-vindas e nova casa | — | implementada | todos |
| · `onboarding.dicas` | Dicas de uma vez | — | implementada | todos |
| · `onboarding.guias-seda` | Passeio de cada aba (o ponto de verdade aceso, uma vez) e a novidade para quem já usava | — | implementada | todos |
| · `onboarding.por-em-dia` | Voltar e pôr em dia (Que bom te ver de volta) | Hoje (o cartão) e o alto de Casa, Compras e Finanças (a linha Pôr em dia ou Montar) | implementada (__tests__/comecar.test.ts) | todos |
| · `onboarding.previas` | Como funciona (prévia de cada seção) | — | implementada | todos |

### O que cada uma faz

- **O que mudou de lugar** (`hoje.oquemudou`): Saiu na limpeza do layout novo (Gus, 04/12/2026: aprovou a lista da limpeza).
- **Boas-vindas e nova casa** (`onboarding`): Sem preguiça de cadastrar (Gus 25/12/2026, DEC-M-246): a 2ª tela pede só o nome e com quem mora; quem mora sozinho vai direto ao Hoje e quem mora junto vê só "Chamar quem mora comigo". Cada área se monta na 1ª visita (casa.montar, dinheiro.montarmes, compras: itens de costume e o limite do mercado), e quem volta depois de um tempo põe em dia (onboarding.por-em-dia). O texto a seguir é o desenho anterior. Vender o Homya pelo que se conecta (Gus 13/12/2026, DEC-M-142): a 1ª tela tem no alto quatro perguntas do dia a dia com a resposta (Alguém pagou a luz? De quem é a vez da louça? Quanto sobra no mês? O que tem pro jantar?), o título "A casa em ordem. A cabeça mais leve." e a frase do que o app faz para quem nunca o viu; os prints das lojas seguem a mesma ideia. Antes, Vender o Plus com a Finanças (Gus 12/12/2026, DEC-M-117): na 1ª tela, dois cartões de exemplo no alto (a luz paga e o Seu plano com o mês livre das dívidas, marcado Plus); na 2ª, a opção "O dinheiro do mês" com "O que você mais quer agora?" (a 1ª pergunta do check-up, em pílulas); na 3ª, o presente com a data e "Fazer o check-up", que abre o check-up já na 2ª pergunta (o destino passa pelas abas em memória, destinoDepois). Entrada em 3 telas (Gus 12/12/2026, P0 da avaliação, prints e1-e3, DEC-M-104): (1) entrar, com "Adeus cobrança no grupo da casa" e "Entrar com o código" (o código fica guardado para as boas-vindas); a Abertura de cinco cartões saiu; (2) o que resolver primeiro (contas, tarefas ou compras), o que a casa já tem (escrito pela leitura do Anotar ou tocado nas fichas) e Moro sozinho(a) · Moro com alguém; "Montar a casa" cria a casa com nome pronto, as contas sem dono, as tarefas ou os itens; (3) "A casa está pronta": quem paga cada conta (Eu pago; Meio a meio fica guardado no aparelho e vira divisão igual quando alguém entra, porque o banco pede 2 partes) e "Chamar quem mora comigo". Cor, avisos, presente e "Como conheceu" não estão mais nas boas-vindas. Antes (histórico): Abertura v2 antes de entrar (Gus, 10/12/2026, print 16-abertura-v2): uma história em 5 telas com a mesma casa de exemplo, a dor do grupo da casa, contas, tarefas, a Mya (com Quero testar e o presente de 14 dias) e o fechamento com a marca e os botões de entrar (a 5ª é a primeira tela do Entrar); depois de dar nome à casa, o passo "Deixe com a cara da casa" (print 22, DEC-M-068) sugere a cor da casa e o tema (Escuro, Claro, Igual ao celular) com a prévia da Mya na cor; cartões sólidos, sem o acerto nem os 7 dias grátis; "Prazer, nome!", as perguntas (com quem mora, nome da casa, as tarefas da casa com dias, horário e revezamento, o que resolver primeiro), "Montando a casa", avisos explicados antes do pedido do celular, convite, "Como conheceu" (opcional) e "Tudo pronto" (DEC-M-037). _Também: abertura, bevel, prazer, como conheceu, revezamento ao entrar, entrada em 3 telas, montar a casa, meio a meio._
- **Voltar e pôr em dia (Que bom te ver de volta)** (`onboarding.por-em-dia`): Gus 25/12/2026 (DEC-M-246, prints 5-voltar-por-area e 6-mya-reformula): quem volta encontra no alto do Hoje o cartão "Que bom te ver de volta!" (14 dias ou mais sem abrir neste aparelho) ou "Tem coisa velha aqui", com uma linha por área: contas que passaram, tarefas paradas (7 dias ou mais) e a lista com item de 30 dias ou mais. O toque leva à área, onde abre a folha "Pôr em dia": Finanças (Paguei todas; Paguei, Não paguei ou Cancelei em cada conta), Casa (Recomeçar todas de hoje; Recomeçar, Para hoje, Já fiz ou Tirar) e Compras (tocar no que ainda falta e tirar o resto). No Plus, o campo "Conte para a Mya o que mudou" manda o pedido ao chat, que responde com o cartão em pacote (Aplicar e Desfazer); no Grátis, a prévia do Plus com os números reais. "Agora não" esconde até amanhã. Enquanto o cartão está à vista, o que ficou velho sai da lista do Hoje. _Também: voltar, parei de usar, atualizar o app, coisa velha, pôr em dia, montar as compras._

### Regras

Estado das regras das 7 funcionalidades: 5 nao-verificado, 1 nos-filhos, 1 lido-no-codigo (critérios em [cobertura-semantica.md](../../controle/cobertura-semantica.md)).

- Quem escolhe "O dinheiro do mês" responde o objetivo nas boas-vindas porque o presente de 14 dias abre no "Montar a casa" (o check-up é só do Plus); "Fazer o check-up" abre /financas/checkup?objetivo=… e o check-up começa na 2ª pergunta. Sem o presente (no site), o check-up mostra a prévia do Grátis. (`onboarding`; evidência: `src/dados/regras/boasvindas.ts#checkupComObjetivo`)
- As contas escritas na 2ª tela passam pela mesma leitura do Anotar (lerConta); as fichas que não estão no texto entram com dia 10 e sem valor. (`onboarding`; evidência: `src/dados/regras/boasvindas.ts#contasDaEntrada`)
- Meio a meio com uma pessoa só na casa fica guardado no aparelho; quando a casa passa a ter 2 pessoas, a conta ganha a divisão igual (2 a 6 partes, como pede bills_split_check). (`onboarding`; evidência: `src/dados/regras/boasvindas.ts#divisaoIgual`)
- Os dias fora contam por aparelho (AsyncStorage), porque o last_seen do banco é regravado ao abrir; sem registro, só aparece o "Tem coisa velha aqui". (`onboarding.por-em-dia`; evidência: `src/dados/voltou.ts#useVoltou`)
- Conta que passou: os 12 meses antes do de agora, vencidos, sem pagamento nem "deixar no mês", de quem paga é a pessoa (ou sem dono), e nunca de antes de a conta existir. Paguei marca cada mês pago no dia em que venceu, sem virar gasto de hoje. (`onboarding.por-em-dia`; evidência: `src/dados/regras/comecar.ts#contasQuePassaram`)
- Recomeçar leva a tarefa que repete para a próxima vez a partir de hoje, sem contar atraso; a de uma vez vem para hoje. (`onboarding.por-em-dia`; evidência: `src/dados/regras/comecar.ts#dataAoRecomecar`)
- O pedido à Mya tem no máximo 1.900 letras e leva o que o Homya achou de velho. (`onboarding.por-em-dia`; evidência: `src/dados/regras/comecar.ts#pedidoDeVolta`)

## Código (25 arquivos, 3277 linhas)

Leia só o trecho: as linhas de cada símbolo estão no índice (`npm run context -- <arquivo>`).

| Arquivo | Linhas | Resumo | Símbolos exportados |
|---|---|---|---|
| `src/components/comecar/MontarArea.tsx` | 349 | "Montar" cada área na primeira vez (Gus 25/12/2026: | useMontarArea, MontarArea |
| `src/components/entrada/Abertura.tsx` | 317 | A abertura antes de entrar, v2 (Gus, 10/12/2026, redesenho etapa 2, print 16-abertura-v2: | ABERTURA_VISTA, TELAS_DA_ABERTURA, MarcaHomya, PontosDaAbertura, Abertura |
| `src/dados/regras/boasvindas.ts` | 312 | Boas-vindas de quem ainda não tem casa (renderOnboarding, ONB_* e doOnboard em js/auth.js do PWA): | COM_QUEM, METAS, metasDe, metasNaPergunta, metasLigadas, PRIMEIRO_PASSO, ONDE_FICA, ondeFica, RESUMO, NOTA_PONTOS, resumoDe, ligadoNoResumo, FOCOS, passosDe, m… |
| `src/components/previas/Previas.tsx` | 274 | As prévias de cada seção (a peça Previa, em components/ui): | PREVIAS, useComoFunciona, PreviaDaSecao |
| `src/components/eu/BoasVindas.tsx` | 263 | Boas-vindas de quem ainda não tem casa. | BoasVindas |
| `src/dados/regras/comecar.ts` | 239 | Começar sem preguiça (Gus 25/12/2026, prints em project-files/comecar-sem-preguica, aprovados 04:48Z): | CHAVE_MONTAR, NOME_DA_AREA, CONTAS_DO_PACOTE, MAIS_CONTAS, contaEscrita, comConta, comContaColada, totalDasContas, erroDaContaPronta, BICHOS, tarefasDoPacote, … |
| `src/components/comecar/PorEmDia.tsx` | 220 | "Pôr em dia" de cada área para quem volta depois de um tempo (Gus 25/12/2026: | usePorEmDia, PorEmDia |
| `src/dados/boasvindas.ts` | 178 | Boas-vindas: | chaveMetas, comecarCasa, ficarComAConta, gravarComoConheceu, abrirPresente, tentarPresentePendente, pedirPresente |
| `src/components/comecar/Pecas.tsx` | 174 | As peças das folhas de começar (Montar e Pôr em dia, Gus 25/12/2026): | Caixinha, LinhaMarcar, Pilulas, Acoes, Grupo, Nota, Caixa, Link |
| `src/components/eu/NovaCasa.tsx` | 131 | Criar casa ou entrar com o código de convite (create_household e join_household, as mesmas funções do banco q… | NovaCasa |
| `src/components/comecar/DeVolta.tsx` | 121 | "Que bom te ver de volta!" no alto do Hoje (Gus 25/12/2026, prints 5-voltar-por-area e 6-mya-reformula, aprov… | useDeVolta, DeVolta |
| `src/dados/regras/passeios.ts` | 83 | Os textos e os pontos do passeio de cada aba, sem tela (a peça é ui/Passeio.tsx, a ligação com as abas é comp… | PASSEIOS |
| `src/components/previas/GuiasSeda.tsx` | 70 | O guia de uso de cada aba da Homya Seda (Gus 06/12/2026: | useGuiaDaAba, GuiaDaAba, OQueMudou |
| `src/dados/regras/passo.ts` | 70 | O Próximo passo (G16 do PWA: | STEP_BORDER, TRILHA_FEITA, trilha, ROTA_DO_PASSO, PP_FECHADO, PP_FIM, progressoDaTrilha, paraMarcar, novaEtapa |
| `src/components/comecar/Comecar.tsx` | 68 | O começo de cada área num lugar só (Gus 25/12/2026, prints 4-por-area-v2 e 5-voltar-por-area, aprovados 04:48… | useComecarDaArea, ComecarDaArea |
| `src/components/entrada/BotaoGoogleWeb.tsx` | 64 | O botão do Google no site (homya.app): | BotaoGoogleWeb |
| `src/components/entrada/PecaAoHomya.tsx` | 63 | A primeira vez no Hoje com a IA liberada (lote 8, Gus 04/12/2026, prints v38-entrada): | PECA_VISTO, EXEMPLOS_DA_IA, PecaAoHomya |
| `src/dados/dicas.ts` | 58 | As dicas de uma vez e as prévias "Como funciona": | useDicas |
| `src/dados/voltou.ts` | 57 | Quem volta depois de um tempo (Gus 25/12/2026, "parei de usar por um tempo, agora preciso atualizar o app com… | useVoltou |
| `src/components/entrada/CartoesDaEntrada.tsx` | 50 | O alto da 1ª tela da entrada: | PERGUNTAS_DA_ENTRADA, CartoesDaEntrada |
| `src/dados/meioAMeio.ts` | 41 | "Meio a meio" escolhido na 3ª tela da entrada (Gus 12/12/2026, print e3): | guardarMeioAMeio, useMeioAMeioPendente |
| `src/dados/regras/dicas.ts` | 33 | As dicas de uma vez (DicaUmaVez) e o "O que mudou" de quem vem do site (homya.app), sem tela e sem rede (test… | NOVATO, O_QUE_MUDOU, CHAVE_DICA, ehVeterano, mostraDica, juntarVistas, MUDOU_DE_LUGAR |
| `src/components/eu/DestinoDepois.tsx` | 18 | Abre, uma vez, o destino que as boas-vindas deixaram (src/dados/destinoDepois.ts): | DestinoDepois |
| `src/dados/destinoDepois.ts` | 15 | Para onde ir quando as abas abrirem (Gus 12/12/2026, "O dinheiro do mês" nas boas-vindas): | guardarDestino, tomarDestino |
| `src/dados/regras/guias.ts` | 9 | As regras do guia de uso das abas da Seda (components/previas/GuiasSeda.tsx), sem tela: | INICIO_DA_SEDA, jaUsava, CHAVES_DOS_GUIAS |

## Banco (o que o código deste módulo lê e grava)

Tabelas: `app_config` (le), `bills` (altera, insere), `households` (altera), `shopping_items` (insere), `tasks` (insere).

Funções do banco: `abrir_presente`, `create_household`, `get_orders`, `get_prefs`, `join_household`, `mark_guide_done`, `set_como_conheceu`, `set_hide`, `set_semana_ia`, `set_tela`.

Regras de linha (RLS), gatilhos e agendamentos: [banco.md](../banco.md).

## Testes

`__tests__/boasvindas.test.ts`, `__tests__/comecar.test.ts`, `__tests__/curadoria-hoje.test.ts`, `__tests__/dicas.test.ts`, `__tests__/guias-seda.test.ts`, `__tests__/passeio.test.ts`, `__tests__/passo.test.ts`, `__tests__/previas.test.tsx`, `__tests__/uso.test.ts`. Rodar: `npx jest __tests__/boasvindas.test.ts __tests__/comecar.test.ts __tests__/curadoria-hoje.test.ts __tests__/dicas.test.ts __tests__/guias-seda.test.ts __tests__/passeio.test.ts __tests__/passo.test.ts __tests__/previas.test.tsx __tests__/uso.test.ts`.

## Problemas conhecidos (1, das auditorias de 24/11)

Estado na main conferido em 35ebd24. Validação = resultado do Codex (FINDING-RESULTS). Nada aqui foi corrigido por esta documentação.

| ID | Prioridade | Estado | Validação | Resumo |
|---|---|---|---|---|
| `IA-103` | P2 | aberto | Pendente | IA-103 — P2 — regras/boasvindas.ts 75–94,119–124 e boasvindas.ts 83–105: 3 tarefas prontas recorrentes, opção começa ligada quando aplicável; regras/planos.ts … |

## Oportunidades de evolução (2)

Estados: em análise 2. Nada aqui está aprovado só por estar listado. Arquivo: [onboarding.yaml](../../evolution/oportunidades/onboarding.yaml).

- `EVO-FINALREPOR-008` [em análise] P-07 onboarding
- `EVO-IA-103` [em análise; P2] Resolver IA-103: regras/boasvindas.ts 75–94,119–124 e boasvindas.ts 83–105: 3 tarefas prontas recorrentes, opção começa ligada quando…

## Decisões do proprietário (8)

Decisão tem dono e data e pode ser revista com evidência (pelo proprietário).

- `DEC-M-037` Gus, 05/12/2026: As boas-vindas seguem a ideia do começo do Bevel, trocando saúde pela casa: cinco cartões antes de entrar (tarefas primeiro, depois contas, compras, orçamento e a IA), a tela de entrar com a promessa "Os dados da casa são da casa", "Prazer… (thread "Criar boas-vindas inspiradas no Bevel" (projeto Homya), prints em project-files/boas-vindas-bevel e mensagem do Gus às 07:21Z ("perfeito, pode fazer a migração do banco também pra termos o dado de como conheceu"))
- `DEC-M-040` Gus, 06/12/2026: Cada aba da Seda tem um guia de uso curto, em linguagem simples (frases curtas, sem termo técnico, dizendo onde tocar e o que acontece), que abre sozinho uma vez na primeira visita de quem chegou depois da Seda; o ? no alto da aba abre de … (thread "Ajustar visual, ícone e guia de uso" (projeto Homya), mensagens do Gus às 13:06Z ("o guia de uso está legal mas precisa explicar bem pra quem é leigo"; "o app todo precisa ter linguagem simples pros usuarios menos inteligentes conseguirem entender tudo") e 12:51Z ("o que mudou só continua pra quem tinha conta já"))
- `DEC-M-068` Gus, 10/12/2026: O Criar abre com o campo da Mya ("Ex.: luz dia 10, metade cada") e 6 quadradinhos de mesma altura (Tarefa, Conta, Gasto, Compra, Anotação, Agenda), o resto em pílulas. Nova tarefa e Nova conta escolhem dia, hora, repete, vence e quem faz o… (thread "Redesenhar as telas do Homya" (projeto Homya), mensagens do Gus às 04:22Z ("o tema deve ser sugerido no começo do uso"), 04:26Z ("ficou perfeito") e 04:27Z ("bem melhor, pode aplicar"), prints em project-files/redesenho/etapa2 (20-criar-e-pagar, 21-vazio-erro-carregando, 22-escolher-cor-no-comeco))
- `DEC-M-104` Gus, 12/12/2026: Entrada em 3 telas: (1) entrar, com "Adeus cobrança no grupo da casa" e "Entrar com o código" (a Abertura de cinco cartões sai); (2) o que resolver primeiro (contas, tarefas ou compras), o que a casa já tem (escrito ou tocado) e se mora so… (thread "Resolver os P0 da avaliação" (projeto Homya): prints e1-e3, c1, a1 e s1 (project-files/p0-avaliacao/prints); Gus "no compartilhar nao coloque a conta" e depois "de resto ok, rodei o sql")
- `DEC-M-105` Gus, 12/12/2026: Cada aba tem um passeio curto na primeira visita: a tela de verdade escurece, só o ponto explicado acende com um anel na cor da casa e um balão diz onde tocar e o que acontece (2 ou 3 passos, com Pular, Voltar, Próximo e Entendi). Entra no… (thread "Ambientar o usuário em cada aba" (projeto Homya), pedido do Gus às 10:45Z ("a ideia é ambientalizar o usuario no começo pra ele saber onde clicar e o que acontece") e ok aos prints às 10:56Z (project-files/ambientar-abas))
- `DEC-M-117` Gus, 12/12/2026: A Finanças vende o Plus: a 1ª tela da entrada mostra dois cartões de exemplo (a luz paga e o Seu plano com o mês livre das dívidas, marcado Plus); as boas-vindas ganham "O dinheiro do mês", com o objetivo do check-up em pílulas, e a 3ª tel… (thread "Vender o Plus com a Finanças" (projeto Homya): pedido do Gus às 13:50Z ("finanças está com uma base muito forte pra vender o plus") e "ok" às 14:42Z aos prints project-files/plus-com-financas/v1 (v1 a v5))
- `DEC-M-142` Gus, 13/12/2026: O diferencial do Homya nas lojas e na entrada é que uma coisa ajuda a outra, dito em frases do dia a dia para quem nunca viu o app, com contas (o aviso de pago), tarefas (quem é a vez) e o dinheiro do mês na frente; o cardápio entra por úl… (thread "Vender o Homya pelo que se conecta" (projeto Homya): mensagens do Gus às 10:16Z (recursos interligados como o maior diferencial, nos prints das lojas e no começo do app), 10:34Z ("deveria ser abrangente com todas as funcionalidades"), 10:37Z ("precisa explicar pra leigo"; contas, tarefas e o financeiro são o ponto mais forte) e 10:54Z ("ok" aos prints v3, project-files/vender-pelo-que-se-conecta/v3))
- `DEC-M-246` Gus, 25/12/2026: Começar e voltar sem preguiça. A entrada pede só o nome e com quem mora. Casa, Compras e Finanças se montam na 1ª visita numa folha pulável com o de costume já marcado e com valores de ponto de partida, "+ Outra" e "Mais comuns"; quem pulo… (thread "Tirar a preguiça de começar no Homya" (projeto Homya): "me deu uma preguiça de cadastrar tudo", "parei de usar por um tempo, agora preciso atualizar o app com a minha vida atual", "melhor um onboarding pulável de cada área", "deveria dar pra Mya reformular o app todo" (04:37Z a 04:47Z); "ok aprovado" aos prints 4-por-area-v2, 5-voltar-por-area e 6-mya-reformula de project-files/comecar-sem-preguica (04:48Z))
