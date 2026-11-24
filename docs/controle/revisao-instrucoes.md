# Revisão das instruções (AGENTS.md, CLAUDE.md, LEIA-ME.md) — 24/11/2026

## Tamanho do contexto global obrigatório (medido)
| Arquivo | Antes (main 35ebd24) | Depois | Carregado sempre? |
|---|---|---|---|
| CLAUDE.md | 31.651 bytes (181 linhas, 59 regras) | 359 bytes (só `@AGENTS.md`) | sim (Claude Code) |
| AGENTS.md | 2.598 bytes (só o template do Expo) | 5,7 mil bytes (regras globais + economia de tokens; o Expo foi para `padroes/expo.md`, sob demanda) | sim (Codex e outras; o Claude pelo import) |
| **Total que o Claude carrega em toda sessão** | **34.249 bytes** (CLAUDE + AGENTS, que o CLAUDE mandava ler) | **~6,1 mil bytes** | — |
| LEIA-ME.md | 66.739 bytes | 67.232 bytes (só a introdução corrigida e uma nota) | não (sob demanda) |

O que saiu do contexto global foi para lugares **lidos quando a tarefa pede**: [padroes/interface.md](../product/padroes/interface.md) (29 regras, 18 KB, antes de mexer em tela)
e o bloco "Notas" de 11 páginas de módulo (20 regras). O AGENTS.md diz quando ler cada um. Nenhum texto de regra foi reescrito, salvo a do banco (abaixo);
um script conferiu que os outros 58 itens estão, palavra por palavra, no destino.

## O que foi achado
| Tipo | Achado | O que foi feito |
|---|---|---|
| Desatualizado e contraditório | CLAUDE.md: "O banco é o do PWA (`casa-em-dia`)… mudança no banco é migração no `casa-em-dia`". Desde 01/11 o banco é o Supabase do app novo e o Gus proibiu mexer no `casa-em-dia` | regra reescrita no AGENTS.md com o estado real; o resto dela (ok do Marcel ou do Gus, regra de banco nunca só no app) mantido |
| Desatualizado | LEIA-ME: a introdução dizia "banco de testes próprio… até a troca final" | introdução corrigida, com ponteiro para HOMYA.md/AGENTS.md |
| Desatualizado | LEIA-ME: "a função `revenuecat` do `casa-em-dia` grava o plano"; em produção ela não existe | nota no lugar e item em [GAPS](GAPS.md) |
| Duplicado | regras de tela no CLAUDE.md e as mesmas descritas no LEIA-ME por data (ex.: Bolsos, Personalizar, Rotina) | a regra fica nas notas do módulo; o LEIA-ME fica como guia de uso e histórico (não é carregado sempre) |
| Específico demais para o global | 20 regras de um módulo só (Bolsos, Ligas, Moedas, Benefícios, Anúncios, Vídeo, Rotina, Remédio, Hoje, Resumo, Widgets, Sentry, admin…) | movidas para a página do módulo |
| Misturado | o item "Contraste AA" levava junto o rótulo da rosca, o menu de baixo e o Criar | mantido inteiro em padroes/interface.md (não se reescreveu texto aprovado); o contraste também ficou resumido no AGENTS.md |
| Fonte duplicada entre IAs | CLAUDE.md (Claude) e AGENTS.md (Codex) com conteúdos diferentes | AGENTS.md é a fonte única; o CLAUDE.md só importa |
| Decisão vista como proibição | regras com "nunca" sem condição de revisão | o motivo e a condição de revisão estão em [decisoes.yaml](../product/catalogos/decisoes.yaml) (`revisar_quando`) |

## Instruções locais por módulo (R11.6)
Avaliado e **não adotado agora**: um CLAUDE.md por pasta seria carregado sozinho ao abrir arquivos dela, mas duplicaria as notas dos módulos e
não vale para as outras IAs. Fica a página do módulo (`docs/product/modulos/<módulo>.md`), que o `npm run context` aponta. Rever se as IAs passarem a ignorar as notas.

## Onde foi parar cada regra do CLAUDE.md antigo (linha no arquivo da main)
| Linha | Regra | Destino | Conteúdo |
|---|---|---|---|
| 7 | O banco é o do PWA | [AGENTS.md](../../AGENTS.md) | corrigido (o banco não é mais o do PWA) |
| 9 | Sair é só deste aparelho | [AGENTS.md](../../AGENTS.md) | texto original |
| 10 | Segredos | [AGENTS.md](../../AGENTS.md) | texto original |
| 11 | Toda gravação passa pela fila | [AGENTS.md](../../AGENTS.md) | texto original |
| 13 | Cores só por token | [AGENTS.md](../../AGENTS.md) | texto original |
| 15 | Identidade "Suave" | [interface.md](../product/padroes/interface.md) | texto original |
| 21 | Cores | [interface.md](../product/padroes/interface.md) | texto original |
| 28 | Contraste AA sempre | [interface.md](../product/padroes/interface.md) | texto original |
| 36 | A opção escolhida do segmentado em lilás (bg-primary, sobre o tril… | [interface.md](../product/padroes/interface.md) | texto original |
| 39 | Escolhas de uma janela em linhas | [interface.md](../product/padroes/interface.md) | texto original |
| 42 | Janela em dois níveis | [interface.md](../product/padroes/interface.md) | texto original |
| 45 | Aparência | [interface.md](../product/padroes/interface.md) | texto original |
| 46 | Um tema só | [interface.md](../product/padroes/interface.md) | texto original |
| 51 | Sem Metas | [habitos.md](../product/modulos/habitos.md) | texto original |
| 54 | Cartão de número, um só para toda seção | [interface.md](../product/padroes/interface.md) | texto original |
| 58 | Bolsos | [dinheiro.md](../product/modulos/dinheiro.md) | texto original |
| 63 | Ligas | [gamificacao.md](../product/modulos/gamificacao.md) | texto original |
| 70 | Anúncios do Grátis | [plus.md](../product/modulos/plus.md) | texto original |
| 75 | Moedas do Plus | [gamificacao.md](../product/modulos/gamificacao.md) | texto original |
| 79 | Benefícios | [gamificacao.md](../product/modulos/gamificacao.md) | texto original |
| 83 | Vídeo premiado | [plus.md](../product/modulos/plus.md) | texto original |
| 87 | Espaço | [interface.md](../product/padroes/interface.md) | texto original |
| 94 | Tamanhos de letra, um por papel | [interface.md](../product/padroes/interface.md) | texto original |
| 96 | Painel do admin | [perfil.md](../product/modulos/perfil.md) | texto original |
| 97 | Chaves do admin | [perfil.md](../product/modulos/perfil.md) | texto original |
| 100 | Rotina | [rotina.md](../product/modulos/rotina.md) | texto original |
| 101 | Remédio | [remedios.md](../product/modulos/remedios.md) | texto original |
| 102 | Uma porta só para personalizar | [interface.md](../product/padroes/interface.md) | texto original |
| 105 | Use as peças de `src/components/ui` | [AGENTS.md](../../AGENTS.md) | texto original |
| 106 | Um caminho para criar por tela | [interface.md](../product/padroes/interface.md) | texto original |
| 110 | Datas e horas num formato | [interface.md](../product/padroes/interface.md) | texto original |
| 112 | Excluir o que tem coisas ligadas | [interface.md](../product/padroes/interface.md) | texto original |
| 115 | Prévia da seção | [interface.md](../product/padroes/interface.md) | texto original |
| 116 | Movimento | [interface.md](../product/padroes/interface.md) | texto original |
| 126 | O que vem antes do nome numa linha | [interface.md](../product/padroes/interface.md) | texto original |
| 128 | Ícones só do Lucide (Icone), traço 2. Toque com pelo menos 44 px.… | [AGENTS.md](../../AGENTS.md) | texto original |
| 129 | Campos de número | [interface.md](../product/padroes/interface.md) | texto original |
| 132 | Teclado | [interface.md](../product/padroes/interface.md) | texto original |
| 135 | A rolagem vem antes do arrastar | [interface.md](../product/padroes/interface.md) | texto original |
| 136 | Aviso | [interface.md](../product/padroes/interface.md) | texto original |
| 137 | Tocar na aba aberta | [interface.md](../product/padroes/interface.md) | texto original |
| 138 | Janela que fecha | [interface.md](../product/padroes/interface.md) | texto original |
| 139 | Fichas numa linha só | [interface.md](../product/padroes/interface.md) | texto original |
| 140 | Atalhos | [interface.md](../product/padroes/interface.md) | texto original |
| 145 | Layout ou navegação novos: prints antes, e aplica só com o ok do Mar… | [AGENTS.md](../../AGENTS.md) | texto original |
| 146 | Pedir avaliação nas lojas | [perfil.md](../product/modulos/perfil.md) | texto original |
| 147 | O Hoje é uma linha do tempo | [hoje.md](../product/modulos/hoje.md) | texto original |
| 153 | O Resumo do Hoje | [hoje.md](../product/modulos/hoje.md) | texto original |
| 157 | Seu perfil pela foto | [perfil.md](../product/modulos/perfil.md) | texto original |
| 160 | Atalhos: até 4 à vista | [interface.md](../product/padroes/interface.md) | texto original |
| 162 | Página ou janela | [interface.md](../product/padroes/interface.md) | texto original |
| 168 | Erros no Sentry | [observabilidade.md](../product/modulos/observabilidade.md) | texto original |
| 169 | Tela que quebra | [interface.md](../product/padroes/interface.md) | texto original |
| 170 | Acompanhamento e Plus | [plus.md](../product/modulos/plus.md) | texto original |
| 172 | Widgets da tela inicial | [widgets.md](../product/modulos/widgets.md) | texto original |
| 175 | PR em rascunho primeiro; ao marcar como pronto, o CI (Testes) roda… | [AGENTS.md](../../AGENTS.md) | texto original |
| 176 | Telas da web no CI | [testes.md](../product/modulos/testes.md) | texto original |
| 179 | Plus na web | [plus.md](../product/modulos/plus.md) | texto original |
| 181 | Antes de enviar: npm run tipos, npm run lint e npm test. O lin… | [AGENTS.md](../../AGENTS.md) | texto original |