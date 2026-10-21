/* Os filmes da casa, sem tela e sem rede (testado em __tests__/filmes.test.ts), como js/filmes.js do PWA: "Para ver" e
   "Assistidos" por gênero, a sessão marcada com quem vai, a nota de cada pessoa (1 a 5) e a média da casa. A busca vem do TMDB pela
   função filmes do servidor; sem internet ou sem achar, o filme entra só com o nome. Tabelas movies e movie_people (a parte de
   cada um: vou/não vou e a nota; cada pessoa grava só a própria linha). */
import { curto, diaLocal, diasEntre, DIAS_SEMANA, hojeStr, ymd } from '@/lib/datas';

export const IMG_TMDB = 'https://image.tmdb.org/t/p/';
export const GENEROS = ['Ação', 'Animação', 'Aventura', 'Comédia', 'Documentário', 'Drama', 'Família', 'Fantasia', 'Ficção científica', 'Musical', 'Romance', 'Suspense', 'Terror'];
/* a sessão continua "marcada" até 3 h depois do horário; depois pergunta se assistiram */
export const DEPOIS_DA_SESSAO = 3 * 36e5;

export type Filme = {
  id: string;
  tmdb_id: number | null;
  title: string;
  year: number | null;
  poster: string | null;
  genres: string[];
  overview: string | null;
  runtime: number | null;
  session_at: string | null;
  watched_on: string | null;
  watched_by: string[];
  created_by: string | null;
  created_at: string;
};
export type ParteDoFilme = { movie_id: string; user_id: string; going: boolean | null; rating: number | null; updated_at?: string };
/* o que a busca devolve (função filmes: { results }) */
export type Achado = { tmdb_id: number; title: string; year: number | null; poster: string | null; genres: string[] };

export const pessoasDo = (m: Filme, ps: ParteDoFilme[]) => ps.filter(p => p.movie_id === m.id);
export const minhaParte = (m: Filme, ps: ParteDoFilme[], eu: string) => ps.find(p => p.movie_id === m.id && p.user_id === eu) ?? null;
/* quem assistiu: os marcados e quem deu nota */
export const quemViu = (m: Filme, ps: ParteDoFilme[]) => [...new Set([...(m.watched_by || []), ...pessoasDo(m, ps).filter(p => p.rating).map(p => p.user_id)])];
export const quemVai = (m: Filme, ps: ParteDoFilme[]) => pessoasDo(m, ps).filter(p => p.going).map(p => p.user_id);
export function media(m: Filme, ps: ParteDoFilme[]) {
  const r = pessoasDo(m, ps)
    .map(p => p.rating)
    .filter((x): x is number => !!x);
  return r.length ? r.reduce((a, b) => a + b, 0) / r.length : null;
}
export const textoDaMedia = (v: number) => (Math.round(v * 10) / 10).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const ms = (iso: string) => Date.parse(iso);
export const proximas = (ms_: Filme[], agora = Date.now()) =>
  ms_.filter(m => !m.watched_on && m.session_at && ms(m.session_at) > agora - DEPOIS_DA_SESSAO).sort((a, b) => String(a.session_at).localeCompare(String(b.session_at)));
export const passadas = (ms_: Filme[], agora = Date.now()) => ms_.filter(m => !m.watched_on && m.session_at && ms(m.session_at) <= agora - DEPOIS_DA_SESSAO);
/* assistido nos últimos 30 dias, por você (marcado ou foi na sessão) e ainda sem a sua nota */
export const semMinhaNota = (ms_: Filme[], ps: ParteDoFilme[], eu: string, hoje = hojeStr()) =>
  ms_.filter(m => m.watched_on && !minhaParte(m, ps, eu)?.rating && (m.watched_by || []).includes(eu) && diasEntre(String(m.watched_on).slice(0, 10), hoje) <= 30);

const p2 = (n: number) => String(n).padStart(2, '0');
/* "hoje 20:00", "amanhã 21:30", "sáb, 18/10 20:00" */
export function quando(iso: string, hoje = hojeStr()) {
  const d = new Date(iso),
    dia = ymd(d),
    n = diasEntre(hoje, dia),
    hm = `${p2(d.getHours())}:${p2(d.getMinutes())}`;
  return `${n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `${DIAS_SEMANA[d.getDay()].slice(0, 3)}, ${curto(dia)}`} ${hm}`;
}
export const duracao = (min: number | null) => (min ? `${Math.floor(min / 60) ? `${Math.floor(min / 60)} h ` : ''}${min % 60 ? `${min % 60} min` : ''}`.trim() : '');

/* grupo = primeiro gênero do filme; gênero com mais filmes primeiro, "Outros" no fim */
export function porGenero(xs: Filme[]) {
  const g: Record<string, Filme[]> = {};
  xs.forEach(m => (g[m.genres?.[0] || 'Outros'] ||= []).push(m));
  return Object.entries(g).sort(([a, x], [b, y]) => Number(a === 'Outros') - Number(b === 'Outros') || y.length - x.length || a.localeCompare(b, 'pt-BR'));
}
/* a lista da página: as sessões que esperam a sua resposta, as que passaram (assistiram?), as marcadas e o resto por gênero */
export function listaDeFilmes(ms_: Filme[], ps: ParteDoFilme[], eu: string, solo: boolean, agora = Date.now()) {
  const querem = ms_.filter(m => !m.watched_on),
    vistos = ms_.filter(m => m.watched_on);
  const pergunta = (m: Filme) => !solo && minhaParte(m, ps, eu)?.going == null;
  const responder = proximas(ms_, agora).filter(pergunta),
    assistiram = passadas(ms_, agora);
  const marcadas = querem.filter(m => m.session_at && !pergunta(m) && ms(m.session_at) > agora - DEPOIS_DA_SESSAO).sort((a, b) => String(a.session_at).localeCompare(String(b.session_at)));
  const resto = querem.filter(m => !m.session_at).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  const assistidos = [...vistos].sort((a, b) => (media(b, ps) || 0) - (media(a, ps) || 0) || String(b.watched_on).localeCompare(String(a.watched_on)));
  return { responder, assistiram, marcadas, resto: porGenero(resto), assistidos: porGenero(assistidos), nVistos: vistos.length, nQuerem: querem.length };
}
/* a linha "Filmes" da Casa: a próxima sessão, o que falta nota ou quantos para ver */
export function valorDosFilmes(ms_: Filme[], ps: ParteDoFilme[], eu: string, hoje = hojeStr(), agora = Date.now()) {
  const p = proximas(ms_, agora)[0],
    sem = semMinhaNota(ms_, ps, eu, hoje).length,
    q = ms_.filter(m => !m.watched_on).length;
  return p ? quando(p.session_at as string, hoje) : sem ? `${sem} sem sua nota` : q ? `${q} para ver` : '';
}

/* o filme já está na lista (pelo TMDB, ou pelo mesmo nome e ano) */
export const jaTem = (ms_: Filme[], p: { tmdb_id?: number | null; title: string; year?: number | null }) =>
  ms_.find(m => (p.tmdb_id && m.tmdb_id === p.tmdb_id) || (m.title.toLowerCase() === String(p.title).toLowerCase() && (m.year || null) === (p.year || null))) ?? null;

/* dia + hora → instante; não aceita horário que já passou */
export function instanteDaSessao(dia: string, hora: string, solo: boolean, agora = Date.now()): [string | null, string | null] {
  const t = /^\d\d:\d\d$/.test(hora) ? hora : '20:00',
    at = new Date(`${dia}T${t}:00`);
  if (!/^\d{4}-\d\d-\d\d$/.test(dia) || Number.isNaN(at.getTime())) return [null, 'Escolha o dia e a hora da sessão.'];
  if (at.getTime() < agora - 6e4) return [null, `Esse horário já passou. Escolha outro, ou toque no círculo se já ${solo ? 'assistiu' : 'assistiram'}.`];
  return [at.toISOString(), null];
}
/* "Já assistimos": vira assistido hoje (ou no dia da sessão); quem disse "vou" assistiu */
export function marcarVisto(m: Filme, ps: ParteDoFilme[], eu: string, agora = new Date()) {
  const vao = quemVai(m, ps);
  return {
    watched_on: m.session_at && Date.parse(m.session_at) < agora.getTime() ? diaLocal(m.session_at) : hojeStr(agora),
    watched_by: vao.length ? vao.slice(0, 12) : [eu],
  };
}
