# Histórico

> Legível para pessoas. O detalhe técnico está no `git log` e nos PRs; as decisões, em [decisoes.yaml](catalogos/decisoes.yaml).

## Linha do tempo
| Quando | O quê |
|---|---|
| até 31/10/2026 | o Homya era o PWA (`casa-em-dia`, JavaScript sem build); o app novo (Expo) nasce em fases 0 a 6 (LEIA-ME, seções "fase") |
| 01/11 | homya.app passa a ser a web do app novo (Cloudflare Workers); banco novo no Supabase com cópia do PWA (37 cadastros, 27 casas); PWA e banco antigo aposentados; identidade "Suave" |
| 02/11 | 25 PRs: bolsos (v174), Sentry, lint no CI, tipos do banco no cliente, campos de número sem vírgula |
| 04/11 | contas atrasadas acompanham até pagar (v176) |
| 10/11 | painel do admin de volta, web push, Dinheiro (renda, contas pagas, previsão do mercado), Para assistir |
| 12/11 | Rotina (escala, tipos de dia), projeto de UX (janelas em dois níveis, Personalizar), notificações à vista |
| 13/11 | Metas saem do app |
| 15–16/11 | Hoje em linha do tempo, Criar sem campo de texto, Remédio, menu Hoje · Pessoal · Casa · Compras · Dinheiro |
| 17/11 | Parar tratamento do remédio |
| 22/11 | Análises só com o que já saiu |
| 24/11 | auditoria antes das lojas (docs/audit, PR #227); esta base de conhecimento (branch `docs/product-knowledge-architecture`) |
| 24/11 | banco versionado no homya-app (ADR 0003, #230) e o pacote R1 de segurança e privacidade (#231) |
| 26–28/11 | CI por impacto (#234); planos pessoais e Programas no Hoje (#242 a #258) |
| 29/11–03/12 | "Homya 2": assistente com IA, conector da IA da pessoa (OAuth) e chat, atrás da flag `homya_2` (#290 a #337); hoje só histórico, menos o motor de blocos |
| 04/12 | foco na casa (ADR 0009, #338); identidade **Homya Seda** (DEC-M-020): Hoje, menu de vidro, todas as abas e subpáginas em lotes (#339 a #363); ficha das lojas da 1.0 (#360) |
| 05/12 | campo da IA acima do menu (#372), Plus que vende o resultado (#373), consentimento da IA (#368), Harmonia fora de vista e Mural à vista (#374) |
| 06/12 | linguagem simples no app todo (#381), Pessoal privado (#383), Dinheiro vira **Finanças** e fica no Plus (#385), IA só no Plus (#388), blocos da IA de hábitos, treino e divisão |
| 07/12 | dois planos, Plus Casa e Plus Só Eu, e o presente de 14 dias (DEC-M-052, #392, #397); Semana com a IA (#398, #401); aba Plus do painel do admin (#403); funções do Supabase publicadas pelo GitHub (#404) |
| 08/12 | IA mais esperta (#408); correções do Android e dos widgets; séries do treino (#416) |
| 10/12 | estratégia de produto (#417); funil no painel (#418); tela nova do Plus e análises só no Plus (DEC-M-064, #422, #423, #425); **redesenho** das 5 abas e das telas secundárias (DEC-M-066 a 068, #424, #426); a IA ganha nome e cara, a **Mya** (DEC-M-069, #427, #432, #436), e todo texto diz "Mya" (DEC-M-071, #435); Falta pagar sempre em destaque (DEC-M-070, #434); água pelo peso (#431); listas prontas, levar para outra casa e tirar morador (v209, v210, #433); Mya flutuante acima do + e mais personalizações (#437, #438) |

## PRs mesclados na `main` (de 02/11 a 22/11; os seguintes, resumidos na linha do tempo acima)
| Dia | PR | Título |
|---|---|---|
| 22/11 | #225 | Análises só com o que já saiu, sem previsão |
| 22/11 | #226 | Aviso do ícone novo: o X fecha e a notificação não conta como ícone antigo |
| 17/11 | #224 | Remédio: Parar tratamento, que termina hoje e guarda as doses tomadas |
| 17/11 | #223 | Hoje: abre sempre no alto, sem rolar sozinho até o Agora |
| 16/11 | #222 | Hoje: o feito fica riscado na hora dele e o Hoje abre no Agora |
| 16/11 | #221 | Remédio: os horários de hoje que já passaram ficam hoje |
| 16/11 | #220 | Menu com ícone em todas as abas, a foto de volta ao alto e tamanhos de letra num padrão |
| 16/11 | Merge remote-tracking branch 'origin/main' into claude/project-thread-v5onq7 | # Conflicts: #	src/dados/regras/ajuda.ts |
| 16/11 | #218 | Tarefas: Agenda abre no Mês e o Dia sai |
| 16/11 | Merge remote-tracking branch 'origin/main' into claude/project-thread-v5onq7 | # Conflicts: #	CLAUDE.md |
| 16/11 | #216 | Criar: Sugeridas para você abaixo das 4 da seção |
| 16/11 | #219 | Você e Casa: Parar de fumar segue a grade e cômodo sem tarefa não fica "em dia" |
| 16/11 | #217 | Remédio: horário começa vazio e aceita digitar; a ficha do atalho acende |
| 15/11 | #215 | Menu novo: Hoje · Compras · Dinheiro · Casa · Você |
| 15/11 | #214 | Criar sem campo de texto: 4 opções da seção e Mais opções |
| 15/11 | #210 | Liga: nome, borda e título da sua casa na hora, bordas girando e títulos no ranking |
| 16/11 | Merge remote-tracking branch 'origin/main' into claude/project-thread-edm9jc | # Conflicts: #	CLAUDE.md #	src/app/(abas)/index.tsx |
| 15/11 | #211 | Hoje em linha do tempo, Compras no menu |
| 15/11 | #213 | Criar: opções em linhas, duas por fileira |
| 15/11 | #212 | Remédio com horário e prazo: Criar › Remédio e a linha no Hoje |
| 12/11 | #209 | Tira Metas do app e põe a Rotina no menu, com a página completa |
| 12/11 | #206 | Projeto de UX: listas num cartão, janelas em dois níveis e uma porta só para personalizar |
| 12/11 | #208 | Rotina: bolinhas na faixa do Seu dia e "Tarefas sem hora" |
| 12/11 | #207 | Rotina sem pressupor trabalho: sem selo no Seu dia e Um dia normal primeiro |
| 12/11 | #205 | Rotina com foco (TDAH): um passo por vez, Mais opções do bloco e Dia difícil |
| 12/11 | #204 | Notificações à vista: ligar num toque no Hoje e no Seu perfil |
| 12/11 | #201 | Visual da Rotina no app todo: menu com ícones de traço, divisórias em maiúsculas, contorno nos cartões |
| 12/11 | #202 | Nota fiscal: abrir a página da nota no app, como no Safari |
| 12/11 | #203 | Rotina: a escala (12x36, 6x1…) e o dia do acordar ao dormir |
| 12/11 | #200 | Painel do admin: abre no navegador que já usa o app, e linha no Seu perfil |
| 10/11 | #195 | Constância: o dia com tarefa concluída conta, e o calendário com uma linha só de dias |
| 10/11 | #198 | Dinheiro: Sua renda no Pessoal, Contas pagas, previsão do mercado, conta repetida e Conferir com o banco |
| 10/11 | #197 | Casa: Filmes vira Para assistir, com o Tipo (filme, série, novela, anime…) |
| 10/11 | #199 | Notificações na web: ligar os avisos do homya.app |
| 10/11 | #194 | Painel do admin de volta em homya.app/admin.html, no banco novo |
| 10/11 | #196 | Hoje: Surpresa do dia na mesma pílula das outras linhas |
| 10/11 | #193 | Liga ganha página própria (Casa › Liga), fora de Pontos e prêmios |
| 08/11 | #192 | Mostra os passos da tarefa que tem tarefas dentro |
| 04/11 | #189 | Pessoal: o anel Hábitos conta o hábito em dia |
| 04/11 | #190 | Casa: nome da liga inteiro no resumo |
| 04/11 | #191 | Contas: a atrasada acompanha até ser paga, Deixar no mês dela e o valor de costume que fica |
| 02/11 | #187 | Tarefas: a que se repete fica riscada em Hoje depois de feita, e o filtro Hoje |
| 02/11 | #188 | Passos da tarefa no Hoje e em Tarefas; Resumo do Hoje no fim por padrão |
| 02/11 | #186 | Avisa quando o banco recusa uma gravação e põe o Título em Bordas e títulos |
| 02/11 | #184 | Lint: os 3 avisos do Hoje |
| 02/11 | #185 | Web: source maps no Sentry pelo build |
| 02/11 | #183 | Erros do app no Sentry |
| 02/11 | #178 | Hoje: passos da tarefa marcáveis e o Resumo das seções em cartões |
| 02/11 | #182 | Calorias de hoje na dieta, kcal gastas no treino, corrida e luta, e médias na Evolução |
| 02/11 | #181 | Tipos do banco no cliente do Supabase |
| 02/11 | #180 | Campos de número sem digitar vírgula, dois-pontos nem barra |
| 02/11 | #179 | Lint: corrige os avisos do ESLint sem mudar o comportamento |
| 02/11 | #175 | Treino e hábitos: corrigir o Registrar treino, as tarefas da agenda e o cartão da corrida |
| 02/11 | #177 | Liga: um ranking só, com a liga (elo) de cada casa |
| 02/11 | #176 | Anotação abre para ler; Salvar mais à vista |
| 02/11 | #173 | Lint no CI: regras de bug do sonarjs e dos hooks do React |
| 02/11 | #174 | Pessoal: a Constância numa linha da capa dos anéis |
| 02/11 | #170 | Bolsos: o + cria um bolso, renda e plano por bolso (v174) e só Pessoal e Casa no Grátis |
| 02/11 | #169 | Pergunta da semana sai ao responder; fichas sempre numa linha só |
| 02/11 | #172 | Tela vazia depois de uma versão nova e o voltar do Android |
| 02/11 | #171 | Sair do Homya tira o login só deste aparelho |
| 02/11 | #168 | Tarefas atrasadas à vista e Quem fez o quê de outros meses |
| 02/11 | #167 | Parar de: escolher o dia em que parou; anotação sem título não perde o texto |
| 02/11 | #166 | Web: o H novo na aba do navegador e nas notificações |
| 02/11 | #165 | Pessoal: cartão da sua meta e Constância sempre à vista |
| 02/11 | #164 | Pessoal: cartão "Adicionar hábito", como o "Adicionar cômodo" da Casa |

Para refazer esta lista: `git log main --merges --format="%ad|%s|%b" --date=format:%d/%m`.
