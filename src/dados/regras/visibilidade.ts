/* Quem vê o que nasce (Gus, 06/12/2026: "quero que a parte pessoal seja totalmente pessoal"): o que se cria a partir do Pessoal
   (a aba e as páginas dela: Rotina, hábitos, Minhas listas) nasce "Só eu"; nas outras abas, o padrão de cada formulário continua.
   A pessoa sempre pode trocar no "Quem vê", que fica à vista no formulário (não mais escondido em Mais opções). */
const DO_PESSOAL = ['/eu', '/rotina', '/habito'];

/** A rota é do Pessoal? ('/eu', '/eu/listas', '/rotina/…', '/habito/…'; não '/euforia') */
export const ehDoPessoal = (rota: string | null | undefined): boolean =>
  !!rota && DO_PESSOAL.some(p => rota === p || rota.startsWith(`${p}/`));
