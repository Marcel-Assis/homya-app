/* As gravações dos Filmes da casa, como js/filmes.js do PWA: o filme (movies) e a parte de cada um (movie_people: vou/não vou e a
   nota, cada pessoa só a própria linha) pela fila, com Desfazer. A busca no TMDB é a função filmes do servidor ({ q } devolve
   { results }, { id } devolve { movie } com a sinopse, a duração e os gêneros): precisa de internet. */
import { useCallback, useRef, useState } from 'react';

import { useDados } from './dados';
import { gravarLinha, novoId } from './fila';
import { jaTem, marcarVisto, minhaParte, type Achado, type Filme, type ParteDoFilme } from './regras/filmes';
import { supabase } from './supabase';

export function useBuscaDeFilmes() {
  const [res, setRes] = useState<Achado[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const seq = useRef(0),
    tempo = useRef<ReturnType<typeof setTimeout> | null>(null);
  /* espera um instante parado e pergunta ao servidor; a resposta de uma busca antiga não troca a nova */
  const buscar = useCallback((q: string) => {
    if (tempo.current) clearTimeout(tempo.current);
    setErro(null);
    const n = ++seq.current;
    if (q.trim().length < 2) {
      setRes([]);
      setBuscando(false);
      return;
    }
    setBuscando(true);
    tempo.current = setTimeout(async () => {
      const r = await supabase.functions.invoke('filmes', { body: { q: q.trim() } }).then(
        x => x,
        () => ({ data: null, error: true }),
      );
      if (n !== seq.current) return;
      setBuscando(false);
      if (r.error || !r.data) {
        setRes([]);
        setErro('A busca não respondeu agora. Tente de novo ou adicione só com o nome.');
      } else setRes(((r.data as { results?: Achado[] }).results ?? []) as Achado[]);
    }, 300);
  }, []);
  const limpar = useCallback(() => {
    seq.current++;
    if (tempo.current) clearTimeout(tempo.current);
    setRes([]);
    setErro(null);
    setBuscando(false);
  }, []);
  return { res, erro, buscando, buscar, limpar };
}

export function useFilmes() {
  const { dados, eu, casaId, mudar } = useDados();
  const trocar = useCallback((id: string, p: Partial<Filme>) => mudar(d => ({ ...d, filmes: d.filmes.map(m => (m.id === id ? { ...m, ...p } : m)) })), [mudar]);
  const patch = useCallback(
    (m: Filme, p: Partial<Filme>) => {
      const antes = Object.fromEntries(Object.keys(p).map(k => [k, (m as Record<string, unknown>)[k] ?? null])) as Partial<Filme>;
      trocar(m.id, p);
      gravarLinha('movies', { id: m.id }, { patch: p }, casaId);
      return () => {
        trocar(m.id, antes);
        gravarLinha('movies', { id: m.id }, { patch: antes }, casaId);
      };
    },
    [trocar, casaId],
  );

  /* entra em "Para ver"; o que já está na lista volta como ja. Com o TMDB, a sinopse e a duração chegam depois */
  const adicionar = useCallback(
    (p: { tmdb_id?: number | null; title: string; year?: number | null; poster?: string | null; genres?: string[] }): { m?: Filme; ja?: Filme; desfazer?: () => void } => {
      if (!eu || !casaId) return {};
      const ja = jaTem(dados.filmes, p);
      if (ja) return { ja };
      const m: Filme = {
        id: novoId(),
        tmdb_id: p.tmdb_id || null,
        title: String(p.title).replace(/\s+/g, ' ').trim().slice(0, 120),
        year: p.year || null,
        poster: p.poster || null,
        genres: (p.genres || []).slice(0, 6),
        overview: null,
        runtime: null,
        session_at: null,
        watched_on: null,
        watched_by: [],
        created_by: eu,
        created_at: new Date().toISOString(),
      };
      mudar(d => ({ ...d, filmes: [...d.filmes, m] }));
      gravarLinha('movies', { id: m.id }, { ins: { ...m, household_id: casaId } }, casaId);
      if (m.tmdb_id)
        supabase.functions.invoke('filmes', { body: { id: m.tmdb_id } }).then(
          r => {
            const x = (r.data as { movie?: { overview?: string; runtime?: number; genres?: string[] } } | null)?.movie;
            if (!x) return;
            const p2 = { overview: x.overview || null, runtime: x.runtime || null, genres: (x.genres?.length ? x.genres : m.genres).slice(0, 6) };
            trocar(m.id, p2);
            gravarLinha('movies', { id: m.id }, { patch: p2 }, casaId);
          },
          () => {},
        );
      return {
        m,
        desfazer: () => {
          mudar(d => ({ ...d, filmes: d.filmes.filter(x => x.id !== m.id) }));
          gravarLinha('movies', { id: m.id }, { del: true }, casaId);
        },
      };
    },
    [eu, casaId, dados.filmes, mudar, trocar],
  );

  /* a sua parte: só a própria linha (a chave é o filme e a pessoa) */
  const minha = useCallback(
    (m: Filme, p: Partial<Pick<ParteDoFilme, 'going' | 'rating'>>) => {
      if (!eu || !casaId) return;
      const cur = minhaParte(m, dados.pessoasFilmes, eu);
      const row: ParteDoFilme = { movie_id: m.id, user_id: eu, going: cur?.going ?? null, rating: cur?.rating ?? null, ...p, updated_at: new Date().toISOString() };
      mudar(d => ({ ...d, pessoasFilmes: [...d.pessoasFilmes.filter(x => !(x.movie_id === m.id && x.user_id === eu)), row] }));
      gravarLinha('movie_people', { movie_id: m.id, user_id: eu }, { ins: { ...row, household_id: casaId }, up: 'movie_id,user_id' }, casaId);
    },
    [eu, casaId, dados.pessoasFilmes, mudar],
  );
  /* tocar na estrela grava; de novo na mesma, tira a nota. Quem dá nota assistiu */
  const nota = useCallback(
    (m: Filme, v: number) => {
      if (!eu) return null;
      const antes = minhaParte(m, dados.pessoasFilmes, eu)?.rating ?? null,
        nova = antes === v ? null : v;
      minha(m, { rating: nova });
      if (!(m.watched_by || []).includes(eu)) patch(m, { watched_by: [...(m.watched_by || []), eu].slice(0, 12) });
      return nova;
    },
    [eu, dados.pessoasFilmes, minha, patch],
  );
  const visto = useCallback((m: Filme) => (eu ? patch(m, marcarVisto(m, dados.pessoasFilmes, eu)) : () => {}), [eu, dados.pessoasFilmes, patch]);
  const naoVisto = useCallback((m: Filme) => patch(m, { watched_on: null, watched_by: [], session_at: null }), [patch]);
  /* quem marca a sessão vai */
  const sessao = useCallback(
    (m: Filme, at: string) => {
      const d = patch(m, { session_at: at });
      if (!m.session_at && eu && minhaParte(m, dados.pessoasFilmes, eu)?.going == null) minha(m, { going: true });
      return d;
    },
    [eu, dados.pessoasFilmes, patch, minha],
  );
  const semSessao = useCallback((m: Filme) => patch(m, { session_at: null }), [patch]);
  const quemViu = useCallback(
    (m: Filme, u: string) => {
      const w = new Set(m.watched_by || []);
      if (w.has(u)) w.delete(u);
      else w.add(u);
      patch(m, { watched_by: [...w].slice(0, 12) });
    },
    [patch],
  );
  const genero = useCallback((m: Filme, g: string) => patch(m, { genres: [g] }), [patch]);
  const excluir = useCallback(
    (m: Filme) => {
      mudar(d => ({ ...d, filmes: d.filmes.filter(x => x.id !== m.id) }));
      gravarLinha('movies', { id: m.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, filmes: [...d.filmes, m] }));
        gravarLinha('movies', { id: m.id }, { ins: { ...m, household_id: casaId } }, casaId);
      };
    },
    [casaId, mudar],
  );
  return { filmes: dados.filmes, pessoas: dados.pessoasFilmes, eu, adicionar, minha, nota, visto, naoVisto, sessao, semSessao, quemViu, genero, excluir };
}
