# Jornadas, integração entre módulos e personas (passadas 4, 5 e 7)

Método: as jornadas foram percorridas na web com os dados de exemplo (cenários cheio, novo, Grátis, sem casa, deslogado) e pelos 20 roteiros de toque.
Onde a jornada depende do aparelho, está marcado BLOQUEADO. Os números de uso vêm do banco de produção (leitura, 24/11/2026):
40 cadastros, 28 casas, 10 casas com 2 ou mais moradores, 15 pessoas ativas em 30 dias, 4 em 7 dias, nenhum dependente, nenhuma assinatura.

## 1. Jornadas principais

| # | Jornada | Passos | Onde trava | Achados |
|---|---|---|---|---|
| J1 | Instalar e começar | loja → Entrar (Apple, Google ou e-mail) → criar casa (`MontarCasa`) → Hoje vazio que ensina → primeira tarefa pelo + | ficha da loja promete o Anotar, que não existe mais; Prévia não abriu sem internet | F-003, F-035 |
| J2 | Esqueci a senha | Entrar › Esqueci a senha → e-mail → link | o link leva à web sem pedir a senha nova | F-002 |
| J3 | Trazer o segundo morador | Casa › Convidar (`JanelaConvidarAgora`) → código ou link `?convite=` → a pessoa entra e cai na casa | sem incentivo para convidar e sem medição do passo | F-026 |
| J4 | Dia comum | Hoje (capa Próxima, linha do tempo) → concluir na linha → estouro e vibração → "Dia fechado" | ok; anúncio acima da capa no Grátis | F-024 |
| J5 | Lista de compras até o gasto | Compras › Anotar item → abrir o item (preço, seção) → Mercado → carrinho → Finalizar → vira compra no Histórico e gasto em Dinheiro | abrir item sem preço quebra a tela; rodapé do Mercado translúcido | F-001, F-030 |
| J6 | Pagar conta | Dinheiro › conta → Pagar (`JanelaPagar`) → Desfazer → "Falta pagar" diminui | números diferentes entre as páginas | F-006 |
| J7 | Planejar o mês | Dinheiro › Montar o seu mês (`Etapas`) → renda, contas, limites → Plano → Análises | Análises borradas no Grátis; limite estourado verde | F-005, F-021 |
| J8 | Hábito com sequência | Criar › Hábito → registrar no Hoje → página do hábito → semana | "Sequência" com dois sentidos; sem dia livre | F-020, F-040 |
| J9 | Remédio | Criar › Remédio → horários no Hoje (`LinhaRemedio`) → tomar → parar tratamento | dado de saúde sem consentimento | F-011 |
| J10 | Casa justa | tarefas da casa → pontos → Quem fez o quê → liga do mês | "Em dia" com dois valores | F-019 |
| J11 | Mudar o acesso de alguém | Casa › Quem mora › morador → Dependente | um toque, sem aviso ao outro | F-009 |
| J12 | Assinar e cancelar | Seu perfil › Plus → `JanelaPlanos` → loja → cancelar | textos prometem aviso e cancelar no site; compra real BLOQUEADA | F-007, F-008 |
| J13 | Sair e voltar | Seu perfil › Sair → Entrar de novo | sai sem avisar do que não subiu | F-015 |
| J14 | Excluir o cadastro | Ajustes › fim › Excluir cadastro (`JanelaExcluir`) | funciona; caminho errado na ficha da loja | M-005, F-003 |
| J15 | Pedir ajuda | Seu perfil › Ajuda → busca → "onde" | caminhos antigos | F-016 |

## 2. Integração entre módulos (auditoria transversal)

| De → Para | O que acontece | Situação |
|---|---|---|
| Compras → Dinheiro | Finalizar a compra grava a compra e o gasto do mercado; a verba da Compras usa o plano de Dinheiro | funciona; barra da verba com cor errada (F-005) |
| Compras → Preços | cada compra guarda o preço por mercado; o item mostra o mais barato | funciona quando há preço; quebra quando não há (F-001) |
| Dieta → Compras | a dieta põe ingredientes na lista e usa o preço das compras | funciona; caminho inverso falta (F-041) |
| Hábitos → Tarefas | hábito de tarefas da casa e tarefas que o hábito põe em Tarefas; excluir pergunta o que sai junto | funciona (`JanelaExcluir`) |
| Rotina → Hoje | blocos da rotina entram na linha do tempo | funciona |
| Tarefas → Casa | tarefa feita dá pontos, enche "Em dia" e a liga | funciona; dois valores de "Em dia" (F-019) |
| Remédio → Tarefas → Hoje | cada horário é uma tarefa com `opts.rem` | funciona; não gasta o limite de repetir |
| Carro → Dinheiro | abastecer vira gasto e verba de combustível | funciona; + cobre valores (F-017) |
| Bolsos → todas as somas de dinheiro | o bolso escolhido filtra Dinheiro | não chega a Gastos, Categoria e "Conferir com o banco" (F-006) |
| Sino → todas as seções | pedidos (`HOJE_PEDIDOS`), votação, convites | funciona (roteiro 08 e 19) |
| Ajuda → todas as seções | "onde" e "ir" de cada pergunta | parte aponta para lugares antigos (F-016) |
| Plano (Grátis/Plus) → todas as seções | limites e travas | coerente no celular; web libera tudo (F-008); Análises do mês atual travadas (F-021) |
| Permissões → abas | dependente | aba Dinheiro aparece vazia (F-013) |
| Fila → todas as gravações | offline, Desfazer, recusa explicada | funciona (M-001); conflito sem aviso (F-027) |

## 3. Personas

Cada persona foi simulada com o cenário que mais se aproxima e com a leitura das regras. "Fricção" é o que atrapalha hoje; "Oportunidade" é o que faria a pessoa ficar.

| Persona | Cenário usado | O que dá certo | Fricção | Oportunidade | Achados |
|---|---|---|---|---|---|
| Recém-instalado | novo | vazios que ensinam, + com 4 opções | promessa da loja diferente; Prévia sem internet; esqueceu a senha não volta | primeira tarefa em 1 toque a partir do vazio | F-002, F-003, F-035 |
| Baixa familiaridade digital | novo, 320 px | frases curtas, sem termos internos, botões grandes | três camadas de filtro em Tarefas; letra grande não testada | menos escolhas na primeira semana | F-010, F-018 |
| Mora sozinho(a) | cheio com casa de 1 (regras `solo`) | liga vale sozinho; "Sua semana" | aba Casa com coisas de casa dividida (mural, votação) que não servem | esconder o que é de casa dividida por padrão | F-033 |
| Casal | cheio (Gus e Marcel) | contas da casa e pessoais por bolso; dividir gasto | números de Dinheiro diferentes por página; rebaixar o outro em um toque | Plus da casa (um paga, os dois usam) | F-006, F-009 |
| Família com filhos | regras de dependente | permissões por item | dependente vê Dinheiro vazio; não exclui o próprio gasto | perfil de criança com recompensas da casa (OurHome) | F-013, F-014 |
| República | cheio com 3 moradores | placar, votação, Quem fez o quê | conflito de gravação sem aviso; competição pode irritar | placar que se esconde por pessoa | F-027 |
| Muito organizado | hojex | linha do tempo, rotina, personalizar | Personalizar repete a lista | atalhos e ordem por pessoa já existem | F-031 |
| Desorganizado | novo e hojex | Hoje responde "o que faço agora?" | sequência sem proteção derruba a motivação | dia livre; Resumo do Hoje curto | F-040 |
| Usa uma função só (ex.: Compras) | carrinho | Compras completa, sem o + atrapalhar | quebra ao abrir item sem preço | lista como porta de entrada para o resto | F-001 |
| Usa tudo | cheio | integração entre módulos | Grátis bate nos limites rápido (é o desenho) | plano anual primeiro | F-021 |
| Grátis | Grátis | limites claros, convite borrado no lugar | Análises do mês travadas; anúncio acima da capa | mostrar valor antes de pedir | F-021, F-024, F-025 |
| Plus | cheio (web = Plus) | sem limites, moedas, bolsos | textos de cancelamento e aviso de teste errados | lembrar o que o Plus fez no mês | F-007 |
| Voltou depois de parar | código (`parado`, cópia do aparelho) | dados do aparelho abrem na hora; Pausar por uns dias existe | nada recebe a pessoa de volta (o que mudou na casa, a sequência perdida) | uma linha "Enquanto você estava fora" no Hoje (pede ok do Gus: é bloco novo) | F-040 |

## 4. Comportamento (Fogg, SDT, vieses)

- **Fogg (motivação × capacidade × gatilho)**: capacidade alta (um toque para concluir, + com 4 opções); gatilho depende de push, que no Android ainda não está pronto (memória do projeto) e foi BLOQUEADO para teste.
- **SDT**: autonomia (Personalizar, Só eu), competência (anéis, Dia fechado), vínculo (casa, mural). Risco à autonomia: mudar o acesso do outro em um toque (F-009).
- **Aversão à perda e progresso dotado**: anéis e sequência funcionam; falta a rede de proteção (F-040).
- **Viés do padrão**: compartilhar preços ligado por padrão (F-022); "O Homya mostra primeiro" padrão "A casa toda" (F-033).
- **Reforço**: barra verde no estouro reforça o comportamento errado (F-005).
- **Padrões escuros**: nenhum encontrado na venda (o Plus não tem contagem regressiva falsa nem caminho escondido de cancelar no app); o texto "Avisamos 2 dias antes" sem o aviso é o único risco (F-007).
