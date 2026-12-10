# Glossário (palavras da tela → código)

| Na tela | No código / banco | Observação |
|---|---|---|
| Hoje | `src/app/(abas)/index.tsx`, `hoje` | página inicial |
| Pessoal | rota `/eu`, chaves `eu` | era "Eu" e "Você" |
| Finanças | rota `/financas`, módulo `dinheiro`, `useDinheiro` | era "Dinheiro" até 06/12/2026; `/dinheiro` leva para `/financas` |
| Mya | peça `Mya` (`src/components/ui/mya`), módulo `assistente`, `supabase/functions/homya-mcp` | a IA do Homya (DEC-M-069, 071); no código segue "IA" (`usoIA`, `CampoIA`) |
| Sua Mya | `/eu/mya`, `AparenciaMya`, chave `homya-mya` no aparelho | a aparência da Mya (forma, olhos, brilho…) |
| Pedido (à Mya) | `PLAN_IA`, cota em % (`usoEmPorcento`) | cada mensagem que a Mya responde; só no Plus (DEC-M-062) |
| Presente de 14 dias | `abrirPresente`, `presenteQueAcabou` | Plus Casa sem cartão, uma vez (DEC-M-052, 064) |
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
| Lista (de Compras) | `shop_lists` (itens em `shop_others`) | existe mesmo vazia; Mercado, Farmácia (da casa) e Pessoal (só da pessoa) vêm prontas (v209) |
| Levar para outra casa | RPC `mudar_de_casa` | Mover (com o histórico) ou Copiar (do zero) tarefa, conta, hábito ou lista (v209, v210) |
| Tirar da casa | RPC `remover_morador` | só o responsável, nunca a si mesmo (v209) |
| Bolso | `pockets`, `private` + `pocket` | Casa, Pessoal e os criados |
| Pontos, nível, saldo | `points`, RPCs de pontos | |
| Liga | `league_marks`, `house_seasons` | temporada = mês |
| Surpresa | `gift` | sorteio pelo uso |
| Moedas | `coin_ledger`, `coin_catalog`, `coin_redemptions` | só Plus |
| Anotar | `regras/anotar.ts` | o campo que separa e classifica |
| Fila | `src/dados/fila.ts` | gravação que funciona sem internet |
| Partes | `src/dados/partes.ts`, `regras/leitura.ts` | leitura só do que mudou |
| PWA | repositório `casa-em-dia` | o app antigo, aposentado em 01/11 |
