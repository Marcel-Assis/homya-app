# Monetização

> Foto curta do que vale hoje. Regras e decisões do Plus: [modulos/plus.md](modulos/plus.md) e [decisoes.yaml](catalogos/decisoes.yaml).
> Rumo, contas por assinatura e o que testar: [estrategia.md](estrategia.md#6-monetização). Atualizada em 10/12/2026 (antes falava do Plus por pessoa de 25/10).

| Peça | Como é hoje | Onde |
|---|---|---|
| Homya Plus | Dois planos (DEC-M-052): Plus Casa R$ 24,90/mês ou R$ 219,90/ano, vale para todos da casa de quem assinou, 300 pedidos à IA por mês para a casa; Plus Só Eu R$ 14,90/mês ou R$ 129,90/ano, 100 pedidos só da pessoa (fora da venda até `SO_EU_A_VENDA`). Pacote +50 pedidos por R$ 4,90; a busca na web vale 3 pedidos | `PLAN_MONEY`, `PLAN_IA`, `TIPOS_A_VENDA` em `src/dados/regras/planos.ts`; `PEDIDOS_*` em `supabase/functions/homya-mcp/chat.ts` |
| Experimentar | Presente de 14 dias de Plus Casa sem cartão, com 10 pedidos à IA, só no app das lojas, uma vez por pessoa e por casa; o teste de 7 dias da loja saiu (DEC-M-052, v202) | `abrirPresente`, `presenteQueAcabou` |
| Grátis | Lista do mercado, agenda e tarefas; limites de 30 tarefas por fazer, 60 gastos/mês, 3 contas e 3 tarefas que se repetem, 3 hábitos, 1 lista além do mercado; Finanças inteira é do Plus (DEC-M-043); IA só no Plus, sem pedidos no Grátis (DEC-M-062) | `PLAN_LIMITS`, `useTravas`, `plus.limites` |
| Venda no app | Prévia real por aba, a caixa do que fica de fora, "Seu plano" no perfil, fim do presente no Hoje (DEC-M-036, 051, 052) | `CartaoDoResultado`, `perdasDoGratis`, `resumoDoPlano` |
| Web | Depois das lojas, o site é para usar no computador; o Plus comprado na loja vale pelo login (DEC-M-052). Até o dia das lojas, Plus escondido e liberado (`planoNoAparelho`) | `SoComPlanos` |
| Custo da IA | Teto geral do mês em `HOMYA_CHAT_TETO_GLOBAL_MICRO` (padrão US$ 4, DEC-M-031) e teto próprio de US$ 1 da Semana com IA (DEC-M-054) | `homya-mcp/index.ts`, `semana-ia/regras.ts` |
| Anúncios, vídeo premiado e moedas | Saíram do app (DEC-M-023); o banco das moedas fica até o ok | — |

**Pendente no dia das lojas**: publicar a função `revenuecat` (Casa por `plus_casa`, pacote `pedidos_50`), ligar `SO_EU_A_VENDA`, a web validar o Plus pelo login
e tirar os textos do teste de 7 dias. Os riscos de custo e as decisões abertas estão em [estrategia.md](estrategia.md#14-decisões-que-precisam-do-gus).
