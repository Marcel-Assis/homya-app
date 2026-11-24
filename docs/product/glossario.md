# Glossário (palavras da tela → código)

| Na tela | No código / banco | Observação |
|---|---|---|
| Hoje | `src/app/(abas)/index.tsx`, `hoje` | página inicial |
| Pessoal | rota `/eu`, chaves `eu` | era "Eu" e "Você" |
| Casa | `household`, `households`, `casa` | o lar; até 6 moradores |
| Morador, responsável, dependente | `members` (`role`) | |
| Hábito | `goals` (kinds), `habitos` | o número do dia é o **alvo** |
| Projeto | `goals` kind `steps`, `projetos` | o de etapas |
| Objetivo | `goals` (save/debt), `dinheiro.guardar` | o de dinheiro |
| Meta | (saiu em 13/11) | linhas antigas ficam fora das telas (`FORA`) |
| Rotina | `goals` kind `rotina` | escala e tipos de dia |
| Conta | `bills`, `bill_payments` | só a conta a pagar; o cadastro é a conta no Homya |
| Gasto | `expenses` | do dia a dia |
| Compra / Histórico | `purchases`, `purchase_items` | o que já foi comprado |
| Bolso | `pockets`, `private` + `pocket` | Casa, Pessoal e os criados |
| Pontos, nível, saldo | `points`, RPCs de pontos | |
| Liga | `league_marks`, `house_seasons` | temporada = mês |
| Surpresa | `gift` | sorteio pelo uso |
| Moedas | `coin_ledger`, `coin_catalog`, `coin_redemptions` | só Plus |
| Anotar | `regras/anotar.ts` | o campo que separa e classifica |
| Fila | `src/dados/fila.ts` | gravação que funciona sem internet |
| Partes | `src/dados/partes.ts`, `regras/leitura.ts` | leitura só do que mudou |
| PWA | repositório `casa-em-dia` | o app antigo, aposentado em 01/11 |
