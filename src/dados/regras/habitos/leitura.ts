/* Leitura (js/leitura.js): páginas por dia. cfg = { books: [{ id, t (nome), n (páginas, opcional), at (página atual), done (dia em que terminou),
   q (1 = quero ler), r (a nota, de 1 a 5) }], cur, ano (meta de livros no ano) };
   cada registro guarda as páginas do dia e, em note, o livro (um registro por livro por dia, somado). */
import { somarDias } from '../../../lib/datas';
import { cfgDe, type Ctx, fmt, type Habito, lerNumero, nasceu, num } from './base';
import { KIT } from './progresso';

export type Livro = { id: string; t: string; n?: number; at?: number; done?: string; q?: 1; r?: number };
export const LEITURA = { books: [] as Livro[], cur: null as string | null };
export const PAGINAS_PADRAO = 20;
export const CFG_LEITURA_MAX = 1700;

export const livros = (g: Habito) => (cfgDe(g, LEITURA).books || []) as Livro[];
export const livroAtual = (g: Habito) => {
  const c = cfgDe(g, LEITURA),
    b = livros(g);
  return b.find(x => x.id === c.cur && !x.done && !x.q) || b.filter(x => !x.done && !x.q).at(-1) || null;
};
const minhas = (g: Habito, c: Ctx) => c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu);
export const paginasDoDia = (g: Habito, c: Ctx, dia = c.hoje) =>
  minhas(g, c)
    .filter(e => e.on_day === dia)
    .reduce((s, e) => s + num(e.amount), 0);
export const paginas = (n: unknown) => {
  const v = Math.round(num(n));
  return `${fmt(v)} página${v === 1 ? '' : 's'}`;
};
export const terminadosEntre = (g: Habito, a: string, b: string) => livros(g).filter(x => x.done && x.done >= a && x.done < b).length;
/* ritmo: média de páginas por dia nos últimos 14 dias com leitura anotada (dia sem leitura não puxa para baixo) */
export function ritmoLeitura(g: Habito, c: Ctx) {
  const d: Record<string, number> = {},
    de = somarDias(c.hoje, -14);
  minhas(g, c)
    .filter(e => e.on_day > de)
    .forEach(e => (d[e.on_day] = (d[e.on_day] || 0) + num(e.amount)));
  const v = Object.values(d);
  return v.length ? v.reduce((a, x) => a + x, 0) / v.length : 0;
}
/* quantos dias faltam para terminar o livro no ritmo de agora (null sem total ou sem ritmo) */
export function previsao(g: Habito, c: Ctx) {
  const b = livroAtual(g),
    r = ritmoLeitura(g, c);
  if (!b?.n || !r) return null;
  const falta = Math.max(0, b.n - (b.at || 0));
  return { falta, dias: Math.ceil(falta / r) };
}
/* páginas do registro: pela página onde parou (modo 'p', com livro) ou pelo número lido */
export function paginasDoRegistro(g: Habito, f: { b?: string | null; mode?: 'p' | 'n'; pg?: string; n?: string }) {
  const b = livros(g).find(x => x.id === f.b);
  return b && f.mode !== 'n' ? Math.round(num(lerNumero(f.pg))) - (b.at || 0) : Math.round(num(lerNumero(f.n)));
}
/* confere o registro: devolve a frase de erro ou null */
export function erroDoRegistro(g: Habito, f: { b?: string | null; mode?: 'p' | 'n'; pg?: string; n?: string }) {
  const b = livros(g).find(x => x.id === f.b),
    porPagina = !!b && f.mode !== 'n',
    pg = Math.round(num(lerNumero(f.pg))),
    n = paginasDoRegistro(g, f);
  if (porPagina && b!.n && pg > b!.n) return `O livro tem ${fmt(b!.n)} páginas: escreva uma página até essa.`;
  if (!(n > 0 && n <= 2000)) return porPagina ? `Escreva uma página depois da ${fmt(b!.at || 0)}.` : 'Escreva quantas páginas você leu, como 20.';
  return null;
}
/* o banco aceita goals.cfg de até 2000 bytes: os livros terminados mais antigos saem quando passa (os que estão sendo lidos ficam) */
export function cfgDosLivros(g: Habito, books: Livro[], cur: string | null) {
  let bs = books.slice(-60);
  const tam = () => new TextEncoder().encode(JSON.stringify({ ...(g.cfg || {}), books: bs, cur })).length;
  while (tam() > CFG_LEITURA_MAX) {
    const i = bs.findIndex(x => x.done);
    if (i < 0) break;
    bs = bs.filter((_, j) => j !== i);
  }
  return { ...(g.cfg || {}), books: bs, cur };
}
/* o livro depois do registro: a página nova e, se chegou ao fim, o dia em que terminou */
export function livrosDepois(g: Habito, f: { b?: string | null; mode?: 'p' | 'n'; pg?: string; n?: string }, dia: string) {
  const b = livros(g).find(x => x.id === f.b);
  if (!b) return { books: livros(g), fim: false };
  const n = paginasDoRegistro(g, f),
    at = f.mode !== 'n' ? Math.round(num(lerNumero(f.pg))) : (b.at || 0) + n,
    fim = !!b.n && at >= b.n;
  return { books: livros(g).map(x => (x.id === b.id ? { ...x, at: b.n ? Math.min(at, b.n) : at, ...(fim ? { done: dia } : {}) } : x)), fim, livro: b };
}

/* A estante (Goodreads, StoryGraph): lendo, quero ler e lidos. O "quero ler" entra no começo da lista, para o PWA (que pega o último
   não terminado) não o tomar pelo livro de agora; ao começar, ele vai para o fim. */
export type Estante = 'lendo' | 'quero' | 'lidos';
export const estanteDe = (b: Livro): Estante => (b.done ? 'lidos' : b.q ? 'quero' : 'lendo');
export const naEstante = (g: Habito, e: Estante) => {
  const L = livros(g).filter(b => estanteDe(b) === e);
  return e === 'lidos' ? L.sort((a, b) => (b.done || '').localeCompare(a.done || '')) : e === 'lendo' ? L.reverse() : L;
};
export const pctDoLivro = (b: Livro) => (b.done ? 1 : b.n ? Math.min(1, (b.at || 0) / b.n) : 0);
/* o que se leu de um livro: os dias, as páginas, o primeiro e o último dia */
export function leituraDoLivro(g: Habito, c: Ctx, id: string) {
  const es = minhas(g, c)
    .filter(e => e.note === id && num(e.amount) > 0)
    .sort((a, b) => a.on_day.localeCompare(b.on_day));
  const pags = es.reduce((a, e) => a + num(e.amount), 0),
    dias = new Set(es.map(e => e.on_day)).size;
  return { es, pags, dias, de: es[0]?.on_day ?? null, ate: es.at(-1)?.on_day ?? null, porDia: dias ? pags / dias : 0 };
}
export const lidosNoAno = (g: Habito, ano: string) => livros(g).filter(b => b.done && b.done.startsWith(ano)).length;
export const metaDoAno = (g: Habito) => Math.round(num(cfgDe(g, LEITURA as typeof LEITURA & { ano?: number }).ano)) || 0;
/* as mudanças da estante: devolvem os livros novos (o cfg sai por cfgDosLivros) */
export function livroNovo(g: Habito, t: string, n: number, at: number, quero: boolean): { books: Livro[]; b: Livro } {
  const b: Livro = { id: Math.random().toString(36).slice(2, 8), t: t.trim().slice(0, 80), ...(n > 0 ? { n } : {}), at: quero ? 0 : Math.max(0, at), ...(quero ? { q: 1 as const } : {}) };
  return { b, books: quero ? [b, ...livros(g)] : [...livros(g), b] };
}
export const comecarLivro = (g: Habito, id: string) => {
  const b = livros(g).find(x => x.id === id);
  if (!b) return livros(g);
  const { q: _q, ...resto } = b;
  return [...livros(g).filter(x => x.id !== id), { ...resto, at: b.at || 0 }];
};
export const terminarLivro = (g: Habito, id: string, dia: string) => livros(g).map(x => (x.id === id ? { ...x, done: dia, ...(x.n ? { at: x.n } : {}) } : x));
export const darNota = (g: Habito, id: string, r: number) => livros(g).map(x => (x.id === id ? { ...x, r } : x));
export const tirarLivro = (g: Habito, id: string) => livros(g).filter(x => x.id !== id);

KIT.read = {
  prog: (g, c) => {
    const T = num(g.target) || PAGINAS_PADRAO,
      cur = paginasDoDia(g, c),
      falta = Math.max(0, T - cur);
    return {
      cur,
      alvo: T,
      pct: cur / T,
      val: String(cur),
      de: `${T} páginas hoje`,
      log: minhas(g, c).map(e => ({ id: e.id, uid: e.user_id, v: num(e.amount), dia: e.on_day, em: e.created_at, entrada: true })),
      periodo: true,
      falta: falta ? `faltam ${paginas(falta)}` : 'alvo do dia batido!',
    };
  },
  hoje: (g, c) => paginasDoDia(g, c) < (num(g.target) || PAGINAS_PADRAO),
};
KIT.read.perf = (g, c) => {
  const T = num(g.target) || PAGINAS_PADRAO;
  return {
    nasceu: nasceu(g, c.hoje),
    rotulo: 'Páginas por período',
    fmt: n => `${fmt(Math.round(n))} pág.`,
    cfmt: n => fmt(Math.round(n)),
    alvo: { day: T, week: T * 7, month: T * 30 },
    val: (a, b) =>
      minhas(g, c)
        .filter(e => e.on_day >= a && e.on_day < b)
        .reduce((s, e) => s + num(e.amount), 0),
  };
};
