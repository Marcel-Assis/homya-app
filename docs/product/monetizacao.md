# Monetização

> Decisões do Gus ("Acompanhamento e Plus", "Moedas do Plus", "Anúncios do Grátis", "Vídeo premiado"), que moravam no CLAUDE.md e hoje estão nas notas dos módulos. Detalhe: [modulos/plus.md](modulos/plus.md), [modulos/gamificacao.md](modulos/gamificacao.md).

| Peça | Como é hoje | Onde |
|---|---|---|
| Homya Plus | por pessoa, vale em todas as casas dela; R$ 14,90/mês ou R$ 119,90/ano, 7 dias grátis (LEIA-ME 25/10) | `src/dados/loja.ts`, `regras/loja.ts`, `plus` |
| Grátis | tudo o que se faz é livre; gráficos, médias e histórico antigo ficam borrados (`PreviaPlus`); limites: 30 tarefas por fazer, 60 gastos/mês, 3 contas e 3 tarefas que se repetem, 3 hábitos, 1 lista além do mercado | `useTravas`, `PLAN_LIMITS`, `plus.limites` |
| Web | Plus escondido e liberado para todos (`planoNoAparelho`) | `SoComPlanos` |
| Anúncios | um nativo por tela no Grátis, só no celular, responsável, depois de 7 dias, com `flags.anuncios`; **o SDK ainda não entrou** | `AnuncioDaTela`, `mostraAnuncio`, `plus.anuncios` |
| Moedas | só no Plus; o banco dá (`private.coin_award`, cron 06:15) e gasta (`coin_redeem`); sem Pix, sem mês grátis, sem sorteio, liga não dá moedas | `gamificacao.moedas`, `gamificacao.beneficios` |
| Vídeo premiado | enche a surpresa do dia no Grátis; nunca dá pontos | `plus.video` |

**Lacuna crítica**: não há a função `revenuecat` no Supabase de produção ([GAPS](../controle/GAPS.md)); a assinatura do celular não chegaria ao `user_plans`. Gate R6 da auditoria.
Estudos e propostas de preço e conversão: `npm run context -- plus` (bloco 7) e [docs/evolution](../evolution/README.md). Nada mudou nesta etapa.
