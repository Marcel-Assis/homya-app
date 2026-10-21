/* A ordem do jeito da pessoa (sortByOrder e saveOrder em js/ui.js do PWA), sem tela e sem rede (testado em __tests__/ordem.test.ts).
   user_state.orders[chave] = [ids], por pessoa: lido uma vez (get_orders) e gravado por set_order. As chaves que o banco aceita:
   goals, bills, freq, others. Item que não está na ordem (o novo) vai para o fim, na ordem em que veio. */
export const CHAVES_ORDEM = ['goals', 'bills', 'freq', 'others'] as const;
export type ChaveOrdem = (typeof CHAVES_ORDEM)[number];
export type Ordens = Partial<Record<ChaveOrdem, string[]>>;

export function ordenar<T extends { id: string }>(ordem: string[] | undefined, xs: T[]): T[] {
  if (!ordem?.length) return xs;
  const at = new Map(ordem.map((id, i) => [id, i]));
  return xs
    .map((x, i) => [x, at.has(x.id) ? at.get(x.id)! : 1e4 + i] as const)
    .sort((a, b) => a[1] - b[1])
    .map(a => a[0]);
}

/* a ordem a gravar: as que estão à vista, na ordem nova, e depois as de fora que continuam (manter: Contas guarda as de outro
   mês que ainda existem). Até 70 por lista, como no PWA (cabe no limite de user_state.orders) */
export function ordemNova(ids: string[], antes: string[] | undefined, manter?: (id: string) => boolean) {
  const fora = (antes ?? []).filter(id => !ids.includes(id) && !!manter?.(id));
  return [...ids, ...fora].slice(0, 70);
}

/* subir ou descer um item da lista (os botões do modo Ordenar, para quem não arrasta e para o leitor de tela) */
export function mover(ids: string[], id: string, passo: -1 | 1) {
  const i = ids.indexOf(id), j = i + passo;
  if (i < 0 || j < 0 || j >= ids.length) return ids;
  const out = [...ids];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}
