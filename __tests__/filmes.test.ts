/* Os Filmes da casa: a lista, a média, a sessão e o "já assistimos". Hoje é terça, 21/10/2026. */
import { duracao, instanteDaSessao, jaTem, listaDeFilmes, marcarVisto, media, quando, quemViu, textoDaMedia, valorDosFilmes, type Filme, type ParteDoFilme } from '../src/dados/regras/filmes';

const H = '2026-10-21';
const AGORA = new Date('2026-10-21T15:00:00').getTime();
const filme = (p: Partial<Filme>): Filme => ({
  id: Math.random().toString(36).slice(2),
  tmdb_id: null,
  title: 'Filme',
  year: null,
  poster: null,
  genres: [],
  overview: null,
  runtime: null,
  session_at: null,
  watched_on: null,
  watched_by: [],
  created_by: 'eu',
  created_at: '2026-10-01T10:00:00Z',
  ...p,
});

test('média e quem assistiu (marcados e quem deu nota)', () => {
  const m = filme({ watched_by: ['eu'] });
  const ps: ParteDoFilme[] = [
    { movie_id: m.id, user_id: 'eu', going: null, rating: 4 },
    { movie_id: m.id, user_id: 'ana', going: null, rating: 5 },
  ];
  expect(media(m, ps)).toBe(4.5);
  expect(textoDaMedia(4.5)).toBe('4,5');
  expect(quemViu(m, ps).sort()).toEqual(['ana', 'eu']);
  expect(media(filme({}), ps)).toBeNull();
});

test('a lista: a sessão sem resposta pergunta, a que passou pergunta se assistiram, o resto por gênero', () => {
  const s = filme({ title: 'Sessão', session_at: new Date('2026-10-21T20:00:00').toISOString() }),
    p = filme({ title: 'Passou', session_at: new Date('2026-10-20T20:00:00').toISOString() }),
    a = filme({ title: 'Ação 1', genres: ['Ação'] }),
    d = filme({ title: 'Drama 1', genres: ['Drama'] }),
    a2 = filme({ title: 'Ação 2', genres: ['Ação'] }),
    v = filme({ title: 'Visto', watched_on: '2026-10-10' });
  const L = listaDeFilmes([s, p, a, d, a2, v], [], 'eu', false, AGORA);
  expect(L.responder).toEqual([s]);
  expect(L.assistiram).toEqual([p]);
  expect(L.resto.map(([g]) => g)).toEqual(['Ação', 'Drama']);
  expect(L.nVistos).toBe(1);
  expect(L.nQuerem).toBe(5);
  /* morando sozinho, ninguém pergunta "você vai?" */
  expect(listaDeFilmes([s], [], 'eu', true, AGORA).marcadas).toEqual([s]);
});

test('a linha da Casa: a próxima sessão, senão quantos para ver', () => {
  const s = filme({ session_at: new Date('2026-10-21T20:00:00').toISOString() });
  expect(valorDosFilmes([s, filme({})], [], 'eu', H, AGORA)).toBe('hoje 20:00');
  expect(valorDosFilmes([filme({}), filme({})], [], 'eu', H, AGORA)).toBe('2 para ver');
  expect(valorDosFilmes([], [], 'eu', H, AGORA)).toBe('');
  expect(quando(new Date('2026-10-22T21:30:00').toISOString(), H)).toBe('amanhã 21:30');
});

test('não repete o filme e não marca sessão no passado', () => {
  const m = filme({ tmdb_id: 603, title: 'Matrix', year: 1999 });
  expect(jaTem([m], { tmdb_id: 603, title: 'x' })).toBe(m);
  expect(jaTem([m], { title: 'matrix', year: 1999 })).toBe(m);
  expect(jaTem([m], { title: 'Matrix', year: 2003 })).toBeNull();
  expect(instanteDaSessao('2026-10-21', '14:00', false, AGORA)[1]).toMatch(/já passou/);
  expect(instanteDaSessao('2026-10-21', '20:00', false, AGORA)[0]).toBe(new Date('2026-10-21T20:00:00').toISOString());
  expect(duracao(136)).toBe('2 h 16 min');
  expect(duracao(60)).toBe('1 h');
});

test('"já assistimos": quem disse que ia assistiu, no dia da sessão', () => {
  const m = filme({ session_at: new Date('2026-10-20T20:00:00').toISOString() });
  const ps: ParteDoFilme[] = [
    { movie_id: m.id, user_id: 'ana', going: true, rating: null },
    { movie_id: m.id, user_id: 'eu', going: false, rating: null },
  ];
  expect(marcarVisto(m, ps, 'eu', new Date(AGORA))).toEqual({ watched_on: '2026-10-20', watched_by: ['ana'] });
  expect(marcarVisto(filme({}), [], 'eu', new Date(AGORA))).toEqual({ watched_on: H, watched_by: ['eu'] });
});
