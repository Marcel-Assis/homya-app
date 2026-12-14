/* CÓPIA de src/dados/regras/receitaCompleta.ts (o deploy da função só leva esta pasta); mudou lá, mude aqui.
   A receita completa (v234, Gus 14/12/2026, DEC-M-203): o que recipes.info guarda além do nome, do que vai e do passo a passo.
   items e steps continuam sendo o que vai e o passo a passo; cada linha casa com o seu id e os seus detalhes pelo texto (a linha
   mudada ganha id novo, as outras guardam o que tinham), então o app e o conector podem mudar a receita sem se pisar.
   Sem tela e sem rede. A mesma conta está em supabase/functions/homya-mcp/receita-completa.ts (o deploy da função só leva aquela
   pasta); __tests__/mcp-mais.test.ts confere que as duas dão o mesmo. */

// @ts-ignore o Deno exige a extensão .ts
import { passosDe } from './receitas.ts';

export type Fogo = 'baixo' | 'medio' | 'alto';
/* um ingrediente: l = a linha de items ("200 g de farinha"); rec = a receita do molho ou da base que entra aqui */
export type IngredienteInfo = { id: string; l: string; nota?: string; opc?: boolean; rec?: string };
/* um passo: t = o texto do passo; min, temp ("180 °C"), fogo, uten (utensílio), tec (técnica), ponto (como saber que está pronto), dica */
export type PassoInfo = { id: string; t: string; min?: number; temp?: string; fogo?: Fogo; uten?: string; tec?: string; ponto?: string; dica?: string };
export type InfoReceita = {
  cat?: string[];
  dif?: 1 | 2 | 3;
  prep?: number;
  coz?: number;
  uten?: string[];
  dicas?: string;
  erros?: string;
  notas?: string;
  links?: string[];
  foto?: string;
  molho?: boolean;
  mac?: { p?: number; c?: number; g?: number };
  fav?: string[];
  ing?: IngredienteInfo[];
  pas?: PassoInfo[];
};

export const DIFICULDADE: Record<1 | 2 | 3, string> = { 1: 'Fácil', 2: 'Média', 3: 'Difícil' };
export const FOGO: Record<Fogo, string> = { baixo: 'fogo baixo', medio: 'fogo médio', alto: 'fogo alto' };
export const CATEGORIAS_MAX = 8;

const objeto = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
/* o id curto da linha (8 letras), como o das etapas dos projetos */
export const idCurto = (gerar: () => string) => gerar().replace(/-/g, '').slice(0, 8);

/** Casa cada linha com o que já existia de mesmo texto (o id e os detalhes); a linha nova ganha id novo. */
export function casarLinhas<T extends { id: string }>(linhas: string[], antes: T[], texto: (x: T) => string, novo: (l: string, id: string) => T, gerar: () => string): T[] {
  const usados = new Set<string>();
  return linhas.map(l => {
    const o = antes.find(x => texto(x) === l && !usados.has(x.id));
    if (o) {
      usados.add(o.id);
      return o;
    }
    let id = idCurto(gerar);
    while (usados.has(id) || antes.some(x => x.id === id)) id = idCurto(gerar);
    usados.add(id);
    return novo(l, id);
  });
}

/** O info da receita com ing e pas casados com items e steps de agora (o que o app mudou à mão também ganha id). */
export function infoCasada(r: { items: string[] | null; steps: string | null; info?: unknown }, gerar: () => string): InfoReceita {
  const i = objeto(r.info) as InfoReceita;
  const ing = casarLinhas<IngredienteInfo>(
    (r.items ?? []).map(l => String(l).trim()).filter(Boolean),
    Array.isArray(i.ing) ? i.ing.filter(x => x && typeof x.id === 'string' && typeof x.l === 'string') : [],
    x => x.l,
    (l, id) => ({ id, l }),
    gerar,
  );
  const pas = casarLinhas<PassoInfo>(
    passosDe(r.steps),
    Array.isArray(i.pas) ? i.pas.filter(x => x && typeof x.id === 'string' && typeof x.t === 'string') : [],
    x => x.t,
    (t, id) => ({ id, t }),
    gerar,
  );
  return { ...i, ing, pas };
}

/** O que a receita tem de detalhe, em palavras (para a tela e para a Mya): "Fácil · 20 min de preparo · 40 min no fogo". */
export function resumoDosDetalhes(i: InfoReceita): string[] {
  return [i.dif ? DIFICULDADE[i.dif] : null, i.prep ? `${i.prep} min de preparo` : null, i.coz ? `${i.coz} min no fogo` : null, i.molho ? 'Molho ou base' : null].filter((x): x is string => !!x);
}
/** O detalhe do passo em palavras: "10 min · fogo médio · 180 °C · na frigideira". */
export function detalheDoPasso(p: PassoInfo): string {
  return [p.min ? `${p.min} min` : null, p.fogo ? FOGO[p.fogo] : null, p.temp ?? null, p.uten ? `na ${p.uten}`.replace(/^na (o|panela de pressão|forno|liquidificador)/, 'no $1') : null].filter(Boolean).join(' · ');
}
export const ehFavorita = (i: InfoReceita, eu: string | null | undefined) => !!eu && Array.isArray(i.fav) && i.fav.includes(eu);
/** Marca ou tira a favorita de uma pessoa (só a dela; as outras ficam). */
export function comFavorita(i: InfoReceita, eu: string, sim: boolean): InfoReceita {
  const fav = (Array.isArray(i.fav) ? i.fav : []).filter(x => x !== eu);
  return { ...i, fav: sim ? [...fav, eu].slice(-50) : fav };
}
