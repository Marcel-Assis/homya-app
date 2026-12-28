/* As páginas da Casa (Gus, 25/10): o acompanhamento dos Filmes (o Grátis vê 3 meses; filmes por mês, gênero e notas), a semana e o
   mês de cada um em Quem fez o quê e a busca que leva às páginas. Hoje é terça, 21/10/2026. */
import { buscar, ATALHOS } from '../src/dados/regras/busca';
import { INFO_VAZIA, type CtxCasa } from '../src/dados/regras/casa';
import { listaDeFilmes, resumoDosFilmes, type Filme, type ParteDoFilme } from '../src/dados/regras/filmes';
import { quemFezAgora } from '../src/dados/regras/pontos';

const H = '2026-10-21';
const AGORA = new Date('2026-10-21T15:00:00').getTime();
const filme = (id: string, p: Partial<Filme>): Filme => ({
  id,
  tmdb_id: null,
  title: id,
  year: null,
  poster: null,
  genres: [],
  overview: null,
  runtime: null,
  session_at: null,
  watched_on: null,
  watched_by: ['eu'],
  created_by: 'eu',
  created_at: '2026-01-01T10:00:00Z',
  ...p,
});
const fs = [
  filme('a', { watched_on: '2026-10-03', genres: ['Drama'] }),
  filme('b', { watched_on: '2026-09-12', genres: ['Animação'] }),
  filme('c', { watched_on: '2026-09-02', genres: ['Drama'] }),
  filme('d', { watched_on: '2026-04-10', genres: ['Comédia'] }),
  filme('e', { watched_on: '2025-12-20', genres: ['Comédia'] }),
  filme('f', {}),
];
const ps: ParteDoFilme[] = [
  { movie_id: 'a', user_id: 'eu', going: null, rating: 5 },
  { movie_id: 'b', user_id: 'eu', going: null, rating: 4 },
  { movie_id: 'a', user_id: 'ma', going: null, rating: 3 },
  { movie_id: 'f', user_id: 'ma', going: true, rating: null },
];

test('o Grátis vê os filmes dos últimos 3 meses; os de antes contam em antigos', () => {
  const L = listaDeFilmes(fs, ps, 'eu', false, AGORA, '2026-07-01');
  expect(L.historico.map(g => g[0])).toEqual(['Outubro', 'Setembro']);
  expect(L.antigos).toBe(2);
  expect(L.nVistos).toBe(5);
  const P = listaDeFilmes(fs, ps, 'eu', false, AGORA);
  expect(P.antigos).toBe(0);
  expect(P.historico.map(g => g[0])).toEqual(['Outubro', 'Setembro', 'Abril', 'Dezembro de 2025']);
});

test('o acompanhamento: filmes por mês (6), o gênero mais visto, a nota de cada um e o ano', () => {
  const R = resumoDosFilmes(fs, ps, H);
  expect(R.porMes.map(x => x.mes)).toEqual(['2026-05-01', '2026-06-01', '2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01']);
  expect(R.porMes.map(x => x.n)).toEqual([0, 0, 0, 0, 2, 1]);
  expect(R.genero).toBe('Comédia'); // empate em 2: a ordem do nome
  expect(R.porPessoa).toEqual([
    { u: 'eu', media: 4.5, n: 2 },
    { u: 'ma', media: 3, n: 1 },
  ]);
  expect(R.noAno).toBe(4);
});

const membros = [
  { user_id: 'eu', display_name: 'Gus', avatar: null, role: 'adult' },
  { user_id: 'ma', display_name: 'Marcel', avatar: null, role: 'adult' },
];
const feita = (id: string, user_id: string, dia: string, title = 'Lavar a louça') => ({ id, task_id: 't', title, user_id, completed_at: dia + 'T12:00:00', points: 10, on_time: true, private: false });
const ctx = (o: Partial<CtxCasa> = {}): CtxCasa => ({ eu: 'eu', hoje: H, agora: new Date(H + 'T15:00:00'), info: INFO_VAZIA, membros, tarefas: [], conclusoes: [], metas: {}, votos: [], ...o });

test('quem fez: a semana (desde segunda) e o mês de agora de cada um, quem fez mais primeiro', () => {
  const c = ctx({
    conclusoes: [feita('1', 'ma', '2026-10-21'), feita('2', 'ma', '2026-10-20', 'Tirar o lixo'), feita('3', 'ma', '2026-10-20', 'Tirar o lixo'), feita('4', 'eu', '2026-10-19'), feita('5', 'eu', '2026-10-05'), feita('6', 'eu', '2026-10-02'), feita('7', 'eu', '2026-09-30')],
  });
  const s = quemFezAgora(c, 'semana');
  expect(s.map(x => [x.m.user_id, x.n, x.p, x.maisFeita])).toEqual([
    ['ma', 3, 30, 'Tirar o lixo'],
    ['eu', 1, 10, 'Lavar a louça'],
  ]);
  const m = quemFezAgora(c, 'mes');
  expect(m.map(x => [x.m.user_id, x.n])).toEqual([
    ['eu', 3],
    ['ma', 3],
  ]);
});

test('a busca leva às páginas da Casa', () => {
  const ir = (q: string) => buscar(q)[0]?.ir;
  expect(ir('filmes')).toEqual({ rota: '/casa/filmes' }); // o Para assistir voltou à Casa (DEC-M-249)
  expect(ir('mural')).not.toEqual({ rota: '/casa/mural' }); // o Mural saiu (DEC-M-249)
  /* o placar fora de vista (DEC-M-035): a busca não leva mais a Pontos e prêmios */
  expect(ir('loja')).not.toEqual({ rota: '/casa/pontos' });
  expect(ir('anotacoes')).toEqual({ rota: '/notas' });
  expect(ATALHOS.find(a => a.id === 'notas')?.ir).toEqual({ rota: '/nota/nova' });
});
