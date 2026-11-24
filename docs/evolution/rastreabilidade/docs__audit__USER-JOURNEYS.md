# Rastro de `main:docs/audit/USER-JOURNEYS.md`

Autor: Claude (auditoria de lançamento, PR #227). Branches que têm o arquivo: docs/independent-audit, audit/independent-validation, fix/ia-001-compras-sem-preco, audit/operacao-ci-cd, audit/backend-r0-r1, claude/project-thread-jxnte6, main.

| Linha | Tipo | Trecho | Destino |
|---|---|---|---|
| 3 | paragrafo | Método: as jornadas foram percorridas na web com os dados de exemplo (cenários cheio, novo, Grátis, sem casa, deslogado) e pelos 20… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 11 | tabela | ¦ J1 ¦ Instalar e começar ¦ loja → Entrar (Apple, Google ou e-mail) → criar casa (`MontarCasa`) → Hoje vazio que ensina → primeira tarefa… | EVO-CUSERJOURNE-001 |
| 12 | tabela | ¦ J2 ¦ Esqueci a senha ¦ Entrar › Esqueci a senha → e-mail → link ¦ o link leva à web sem pedir a senha nova ¦ F-002 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 13 | tabela | ¦ J3 ¦ Trazer o segundo morador ¦ Casa › Convidar (`JanelaConvidarAgora`) → código ou link `?convite=` → a pessoa entra e cai na casa ¦ sem… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 14 | tabela | ¦ J4 ¦ Dia comum ¦ Hoje (capa Próxima, linha do tempo) → concluir na linha → estouro e vibração → "Dia fechado" ¦ ok; anúncio acima da capa… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 15 | tabela | ¦ J5 ¦ Lista de compras até o gasto ¦ Compras › Anotar item → abrir o item (preço, seção) → Mercado → carrinho → Finalizar → vira compra no… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 16 | tabela | ¦ J6 ¦ Pagar conta ¦ Dinheiro › conta → Pagar (`JanelaPagar`) → Desfazer → "Falta pagar" diminui ¦ números diferentes entre as páginas ¦… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 17 | tabela | ¦ J7 ¦ Planejar o mês ¦ Dinheiro › Montar o seu mês (`Etapas`) → renda, contas, limites → Plano → Análises ¦ Análises borradas no Grátis;… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 18 | tabela | ¦ J8 ¦ Hábito com sequência ¦ Criar › Hábito → registrar no Hoje → página do hábito → semana ¦ "Sequência" com dois sentidos; sem dia livre… | EVO-CUSERJOURNE-002 |
| 19 | tabela | ¦ J9 ¦ Remédio ¦ Criar › Remédio → horários no Hoje (`LinhaRemedio`) → tomar → parar tratamento ¦ dado de saúde sem consentimento ¦ F-011 ¦ | EVO-CUSERJOURNE-003 |
| 20 | tabela | ¦ J10 ¦ Casa justa ¦ tarefas da casa → pontos → Quem fez o quê → liga do mês ¦ "Em dia" com dois valores ¦ F-019 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 21 | tabela | ¦ J11 ¦ Mudar o acesso de alguém ¦ Casa › Quem mora › morador → Dependente ¦ um toque, sem aviso ao outro ¦ F-009 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 22 | tabela | ¦ J12 ¦ Assinar e cancelar ¦ Seu perfil › Plus → `JanelaPlanos` → loja → cancelar ¦ textos prometem aviso e cancelar no site; compra real… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 23 | tabela | ¦ J13 ¦ Sair e voltar ¦ Seu perfil › Sair → Entrar de novo ¦ sai sem avisar do que não subiu ¦ F-015 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 24 | tabela | ¦ J14 ¦ Excluir o cadastro ¦ Ajustes › fim › Excluir cadastro (`JanelaExcluir`) ¦ funciona; caminho errado na ficha da loja ¦ M-005, F-003 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 25 | tabela | ¦ J15 ¦ Pedir ajuda ¦ Seu perfil › Ajuda → busca → "onde" ¦ caminhos antigos ¦ F-016 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 31 | tabela | ¦ Compras → Dinheiro ¦ Finalizar a compra grava a compra e o gasto do mercado; a verba da Compras usa o plano de Dinheiro ¦ funciona; barra… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 32 | tabela | ¦ Compras → Preços ¦ cada compra guarda o preço por mercado; o item mostra o mais barato ¦ funciona quando há preço; quebra quando não há… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 33 | tabela | ¦ Dieta → Compras ¦ a dieta põe ingredientes na lista e usa o preço das compras ¦ funciona; caminho inverso falta (F-041) ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 34 | tabela | ¦ Hábitos → Tarefas ¦ hábito de tarefas da casa e tarefas que o hábito põe em Tarefas; excluir pergunta o que sai junto ¦ funciona… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 35 | tabela | ¦ Rotina → Hoje ¦ blocos da rotina entram na linha do tempo ¦ funciona ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 36 | tabela | ¦ Tarefas → Casa ¦ tarefa feita dá pontos, enche "Em dia" e a liga ¦ funciona; dois valores de "Em dia" (F-019) ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 37 | tabela | ¦ Remédio → Tarefas → Hoje ¦ cada horário é uma tarefa com `opts.rem` ¦ funciona; não gasta o limite de repetir ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 38 | tabela | ¦ Carro → Dinheiro ¦ abastecer vira gasto e verba de combustível ¦ funciona; + cobre valores (F-017) ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 39 | tabela | ¦ Bolsos → todas as somas de dinheiro ¦ o bolso escolhido filtra Dinheiro ¦ não chega a Gastos, Categoria e "Conferir com o banco" (F-006) ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 40 | tabela | ¦ Sino → todas as seções ¦ pedidos (`HOJE_PEDIDOS`), votação, convites ¦ funciona (roteiro 08 e 19) ¦ | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 41 | tabela | ¦ Ajuda → todas as seções ¦ "onde" e "ir" de cada pergunta ¦ parte aponta para lugares antigos (F-016) ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 42 | tabela | ¦ Plano (Grátis/Plus) → todas as seções ¦ limites e travas ¦ coerente no celular; web libera tudo (F-008); Análises do mês atual travadas… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 43 | tabela | ¦ Permissões → abas ¦ dependente ¦ aba Dinheiro aparece vazia (F-013) ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 44 | tabela | ¦ Fila → todas as gravações ¦ offline, Desfazer, recusa explicada ¦ funciona (M-001); conflito sem aviso (F-027) ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 48 | paragrafo | Cada persona foi simulada com o cenário que mais se aproxima e com a leitura das regras. "Fricção" é o que atrapalha hoje; "Oportunidade" é… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 52 | tabela | ¦ Recém-instalado ¦ novo ¦ vazios que ensinam, + com 4 opções ¦ promessa da loja diferente; Prévia sem internet; esqueceu a senha não volta… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 53 | tabela | ¦ Baixa familiaridade digital ¦ novo, 320 px ¦ frases curtas, sem termos internos, botões grandes ¦ três camadas de filtro em Tarefas;… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 54 | tabela | ¦ Mora sozinho(a) ¦ cheio com casa de 1 (regras `solo`) ¦ liga vale sozinho; "Sua semana" ¦ aba Casa com coisas de casa dividida (mural,… | EVO-CUSERJOURNE-004 |
| 55 | tabela | ¦ Casal ¦ cheio (Gus e Marcel) ¦ contas da casa e pessoais por bolso; dividir gasto ¦ números de Dinheiro diferentes por página; rebaixar o… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 56 | tabela | ¦ Família com filhos ¦ regras de dependente ¦ permissões por item ¦ dependente vê Dinheiro vazio; não exclui o próprio gasto ¦ perfil de… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 57 | tabela | ¦ República ¦ cheio com 3 moradores ¦ placar, votação, Quem fez o quê ¦ conflito de gravação sem aviso; competição pode irritar ¦ placar… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 58 | tabela | ¦ Muito organizado ¦ hojex ¦ linha do tempo, rotina, personalizar ¦ Personalizar repete a lista ¦ atalhos e ordem por pessoa já existem ¦… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 59 | tabela | ¦ Desorganizado ¦ novo e hojex ¦ Hoje responde "o que faço agora?" ¦ sequência sem proteção derruba a motivação ¦ dia livre; Resumo do Hoje… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 60 | tabela | ¦ Usa uma função só (ex.: Compras) ¦ carrinho ¦ Compras completa, sem o + atrapalhar ¦ quebra ao abrir item sem preço ¦ lista como porta de… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 61 | tabela | ¦ Usa tudo ¦ cheio ¦ integração entre módulos ¦ Grátis bate nos limites rápido (é o desenho) ¦ plano anual primeiro ¦ F-021 ¦ | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 62 | tabela | ¦ Grátis ¦ Grátis ¦ limites claros, convite borrado no lugar ¦ Análises do mês travadas; anúncio acima da capa ¦ mostrar valor antes de… | EVO-CUSERJOURNE-005 |
| 63 | tabela | ¦ Plus ¦ cheio (web = Plus) ¦ sem limites, moedas, bolsos ¦ textos de cancelamento e aviso de teste errados ¦ lembrar o que o Plus fez no… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 64 | tabela | ¦ Voltou depois de parar ¦ código (`parado`, cópia do aparelho) ¦ dados do aparelho abrem na hora; Pausar por uns dias existe ¦ nada recebe… | sem proposta: linha de índice/estado que só referencia IDs já catalogados |
| 68 | item | - **Fogg (motivação × capacidade × gatilho)**: capacidade alta (um toque para concluir, + com 4 opções); gatilho depende de push, que no… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 69 | item | - **SDT**: autonomia (Personalizar, Só eu), competência (anéis, Dia fechado), vínculo (casa, mural). Risco à autonomia: mudar o acesso do… | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 70 | item | - **Aversão à perda e progresso dotado**: anéis e sequência funcionam; falta a rede de proteção (F-040). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 71 | item | - **Viés do padrão**: compartilhar preços ligado por padrão (F-022); "O Homya mostra primeiro" padrão "A casa toda" (F-033). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 72 | item | - **Reforço**: barra verde no estouro reforça o comportamento errado (F-005). | sem proposta: contexto, evidência ou método (sem ação proposta) |
| 73 | item | - **Padrões escuros**: nenhum encontrado na venda (o Plus não tem contagem regressiva falsa nem caminho escondido de cancelar no app); o… | sem proposta: contexto, evidência ou método (sem ação proposta) |
