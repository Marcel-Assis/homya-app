# Gamificação

Pontos da semana, meta e prêmio da casa, ligas mensais, bordas, surpresa do dia e moedas do Plus. Página do módulo: [modulos/gamificacao.md](modulos/gamificacao.md).

- **Ligas**: a temporada é o mês; sobe ao passar da marca (`MARCAS` em `regras/ligas.ts` = `league_marks` no banco); ninguém cai no mês; dia 1 todas voltam ao Bronze (`close_house_month`, cron `homya-liga-mensal`).
- **Pontos** vêm das tarefas (I11) e entram só com o placar ligado; escrita só por RPC `SECURITY DEFINER`.
- **Moedas** e **vídeo** seguem as regras de [monetizacao.md](monetizacao.md): nunca pontos por anúncio ou vídeo.
- Ver também `npm run context -- gamificacao` (regras, problemas e oportunidades).
