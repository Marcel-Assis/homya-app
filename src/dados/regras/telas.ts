/* Editar Hoje (G23 do PWA: telaCfg, telaOn e telaSet em js/ui.js; HOJE_DEF e HOJE_NAMES em js/home.js): o que cada pessoa liga
   e desliga numa tela, por pessoa e em todos os aparelhos (set_tela grava em user_state.orders.telas, v110). As mesmas chaves do PWA,
   para a escolha valer nos dois apps. Padrão enxuto; quem quer mais liga. A ordem é a do app (pesos fixos), nunca reordenada sozinha. */
export type Tela = { on: string[]; off: string[]; order: string[]; at: number };

/* os blocos do Hoje do app novo que a pessoa pode ligar: [chave, nome, padrão]. "hoje" (a capa Agora e o Depois) fica sempre */
export const BLOCOS_HOJE: [string, string, boolean][] = [
  ['mercado', 'Cartão de Compras no Resumo', true],
  ['proximos', 'Próximos dias', false],
  ['passo', 'Próximo passo', true],
  ['amanha', 'Amanhã, depois das 20h', true],
  ['casa', 'Cartão da casa no Resumo', true],
  /* o Resumo (os cartões das seções) logo abaixo do Seu dia, em vez do fim (Gus, 02/11) */
  ['resumoalto', 'Resumo no alto', false],
];
/* dentro de "Para hoje" (hojeInner do PWA): os hábitos de hoje e as contas que vencem, ligados por padrão */
export const DENTRO_DO_HOJE: [string, string, boolean][] = [
  ['habitos', 'Hábitos de hoje', true],
  ['contas', 'Contas que vencem', true],
];

/* Editar Compras (SHEET listaedit do PWA, as mesmas chaves): o que a pessoa esconde no Mercado. Tudo começa ligado */
export const BLOCOS_COMPRAS: [string, string, boolean][] = [
  ['mercado', 'Dia do mercado', true],
  ['verba', 'Verba na linha do mercado', true],
  ['previsao', 'Previsão de gasto', true],
  ['sugestao', 'Sugestões de repetir', true],
];

const VAZIA: Tela = { on: [], off: [], order: [], at: 0 };
export const telaDe = (telas: Record<string, Tela> | null | undefined, t: string): Tela => ({ ...VAZIA, ...(telas?.[t] ?? {}) });
export const ligadoNa = (c: Tela, k: string, padrao: boolean) => (c.on.includes(k) ? true : c.off.includes(k) ? false : padrao);
/* guarda só o que difere do padrão (como o PWA), para o padrão novo valer para quem nunca mexeu */
export function mudarNa(c: Tela, k: string, on: boolean, padrao: boolean, agora = Date.now()): Tela {
  return {
    ...c,
    on: [...c.on.filter(x => x !== k), ...(on && !padrao ? [k] : [])],
    off: [...c.off.filter(x => x !== k), ...(!on && padrao ? [k] : [])],
    at: agora,
  };
}

