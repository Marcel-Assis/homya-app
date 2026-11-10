/* Os filmes da casa, sem tela e sem rede (testado em __tests__/filmes.test.ts): "Para ver", a sessão marcada com quem vai, e o
   Histórico (os assistidos por mês), com a nota de cada pessoa (1 a 5 estrelas) e a média da casa. Sem busca de fora (o TMDB saiu,
   Gus 25/10): o filme entra pelo nome, com o ano opcional no fim ("Duna 2021"). Tabelas movies e movie_people (a parte de cada um:
   vou/não vou e a nota; cada pessoa grava só a própria linha); tmdb_id, poster, overview e runtime ficam no banco para os
   filmes antigos, mas o app não mostra mais. */
import { curto, deYmd, diaLocal, diasEntre, DIAS_SEMANA, hojeStr, nomeMes, ymd } from '@/lib/datas';

export const GENEROS = ['Ação', 'Animação', 'Aventura', 'Comédia', 'Documentário', 'Drama', 'Família', 'Fantasia', 'Ficção científica', 'Musical', 'Romance', 'Suspense', 'Terror'];
/* a sessão continua "marcada" até 3 h depois do horário; depois pergunta se assistiram */
export const DEPOIS_DA_SESSAO = 3 * 36e5;

/* o tipo do que se assiste (Gus 10/11, v177: movies.kind); sem tipo (null) conta como filme */
export type TipoDoFilme = 'filme' | 'serie' | 'novela' | 'anime' | 'desenho' | 'teatro' | 'show' | 'outro';
export const TIPOS: [TipoDoFilme, string][] = [
  ['filme', 'Filme'],
  ['serie', 'Série'],
  ['novela', 'Novela'],
  ['anime', 'Anime'],
  ['desenho', 'Desenho'],
  ['teatro', 'Teatro'],
  ['show', 'Show'],
  ['outro', 'Outro'],
];
/* o nome do tipo para a linha e a página: filme (ou sem tipo) e outro não levam nome, para não repetir em toda linha nem dizer "Outro" */
export const nomeDoTipo = (m: { kind?: TipoDoFilme | null }) => (m.kind && m.kind !== 'filme' && m.kind !== 'outro' ? (TIPOS.find(t => t[0] === m.kind)?.[1] ?? '') : '');

export type Filme = {
  id: string;
  tmdb_id: number | null;
  title: string;
  year: number | null;
  poster: string | null;
  genres: string[];
  kind?: TipoDoFilme | null;
  overview: string | null;
  runtime: number | null;
  session_at: string | null;
  watched_on: string | null;
  watched_by: string[];
  created_by: string | null;
  created_at: string;
};
export type ParteDoFilme = { movie_id: string; user_id: string; going: boolean | null; rating: number | null; updated_at?: string };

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

/* o Histórico: os assistidos do mais recente para o mais antigo, um grupo por mês ("Outubro", com o ano quando não é o deste ano) */
export function historico(xs: Filme[], hoje = hojeStr()) {
  const g: [string, Filme[]][] = [];
  [...xs]
    .filter(m => m.watched_on)
    .sort((a, b) => String(b.watched_on).localeCompare(String(a.watched_on)) || a.title.localeCompare(b.title, 'pt-BR'))
    .forEach(m => {
      const d = String(m.watched_on).slice(0, 10),
        mes = nomeMes(d),
        rot = `${mes[0].toUpperCase()}${mes.slice(1)}${d.slice(0, 4) === hoje.slice(0, 4) ? '' : ` de ${d.slice(0, 4)}`}`;
      if (g.at(-1)?.[0] === rot) g.at(-1)![1].push(m);
      else g.push([rot, [m]]);
    });
  return g;
}
/* "Duna 2021" → nome e ano (o ano só quando vem no fim e é de um filme possível) */
export function lerFilme(t: string, ano = new Date().getFullYear()): { title: string; year: number | null } {
  const s = String(t).replace(/\s+/g, ' ').trim(),
    m = s.match(/^(.+?)\s*\(?((?:18|19|20)\d\d)\)?$/),
    y = m ? Number(m[2]) : null;
  return y && y >= 1888 && y <= ano + 3 ? { title: m![1].trim().slice(0, 120), year: y } : { title: s.slice(0, 120), year: null };
}
/* a lista da página: as sessões que esperam a sua resposta, as que passaram (assistiram?), as marcadas, o resto e o Histórico */
/* desde: o primeiro mês que o Grátis vê ("AAAA-MM-01", useTravas().histDesde); os vistos antes dele contam em antigos */
export function listaDeFilmes(ms_: Filme[], ps: ParteDoFilme[], eu: string, solo: boolean, agora = Date.now(), desde: string | null = null) {
  const querem = ms_.filter(m => !m.watched_on),
    todos = ms_.filter(m => m.watched_on),
    vistos = desde ? todos.filter(m => String(m.watched_on).slice(0, 10) >= desde) : todos;
  const pergunta = (m: Filme) => !solo && minhaParte(m, ps, eu)?.going == null;
  const responder = proximas(ms_, agora).filter(pergunta),
    assistiram = passadas(ms_, agora);
  const marcadas = querem.filter(m => m.session_at && !pergunta(m) && ms(m.session_at) > agora - DEPOIS_DA_SESSAO).sort((a, b) => String(a.session_at).localeCompare(String(b.session_at)));
  const resto = querem.filter(m => !m.session_at).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  return { responder, assistiram, marcadas, resto, historico: historico(vistos, hojeStr(new Date(agora))), nVistos: todos.length, antigos: todos.length - vistos.length, nQuerem: querem.length };
}
/* o acompanhamento dos filmes (do Plus): quantos por mês nos últimos 6, o gênero mais visto e a nota média que cada um dá */
export function resumoDosFilmes(ms_: Filme[], ps: ParteDoFilme[], hoje = hojeStr()) {
  const vistos = ms_.filter(m => m.watched_on);
  const mes0 = hoje.slice(0, 8) + '01';
  const porMes = Array.from({ length: 6 }, (_, i) => {
    const d = deYmd(mes0);
    d.setMonth(d.getMonth() - (5 - i));
    const k = ymd(d).slice(0, 7);
    return { mes: k + '-01', n: vistos.filter(m => String(m.watched_on).slice(0, 7) === k).length };
  });
  const gen: Record<string, number> = {};
  vistos.forEach(m => m.genres[0] && (gen[m.genres[0]] = (gen[m.genres[0]] || 0) + 1));
  const genero = Object.entries(gen).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))[0]?.[0] ?? null;
  const notas: Record<string, number[]> = {};
  const ids = new Set(vistos.map(m => m.id));
  ps.forEach(p => p.rating && ids.has(p.movie_id) && (notas[p.user_id] ||= []).push(p.rating));
  const porPessoa = Object.entries(notas)
    .map(([u, r]) => ({ u, media: r.reduce((a, b) => a + b, 0) / r.length, n: r.length }))
    .sort((a, b) => b.media - a.media || b.n - a.n);
  return { porMes, genero, porPessoa, noAno: vistos.filter(m => String(m.watched_on).slice(0, 4) === hoje.slice(0, 4)).length };
}
/* a linha "Para assistir" da Casa: a próxima sessão, o que falta nota ou quantos estão na fila */
export function valorDosFilmes(ms_: Filme[], ps: ParteDoFilme[], eu: string, hoje = hojeStr(), agora = Date.now()) {
  const p = proximas(ms_, agora)[0],
    sem = semMinhaNota(ms_, ps, eu, hoje).length,
    q = ms_.filter(m => !m.watched_on).length;
  return p ? quando(p.session_at as string, hoje) : sem ? `${sem} sem sua nota` : q ? `${q} na fila` : '';
}

/* o filme já está na lista: o mesmo nome (sem diferença de maiúsculas e acentos) e o mesmo ano, quando os dois têm ano */
const chave = (t: string) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
export const jaTem = (ms_: Filme[], p: { title: string; year?: number | null }) =>
  ms_.find(m => chave(m.title) === chave(p.title) && (!m.year || !p.year || m.year === p.year)) ?? null;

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
