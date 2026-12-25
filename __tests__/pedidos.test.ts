/* Para você responder: os pedidos de todas as áreas, na ordem do PWA (o que trava alguém primeiro), e o que o Hoje e o sino contam */
import { INFO_VAZIA, type CtxCasa } from '../src/dados/regras/casa';
import { numeroDoSino, pedidos, pedidosDoHoje, type Entrada } from '../src/dados/regras/pedidos';

const hoje = '2026-10-21';
const membros = [
  { user_id: 'eu', display_name: 'Gus', avatar: null, role: 'adult' },
  { user_id: 'ma', display_name: 'Marcel', avatar: null, role: 'adult' },
];
const ctx = (o: Partial<CtxCasa> = {}): CtxCasa => ({
  eu: 'eu',
  hoje,
  agora: new Date(hoje + 'T12:00:00'),
  info: INFO_VAZIA,
  membros,
  tarefas: [],
  conclusoes: [],
  metas: {},
  votos: [],
  ...o,
});
const entrada = (o: Partial<Entrada> = {}): Entrada => ({
  ctx: ctx(),
  jogo: true,
  solo: false,
  dinheiro: true,
  missoes: [],
  seq: null,
  notas: [],
  carros: [],
  abastecimentos: [],
  itensCarro: [],
  filmes: [],
  pessoasFilmes: [],
  visto: '',
  ...o,
});
const nota = (id: string, due_on: string | null, o = {}) => ({
  id,
  body: id,
  folder: null,
  private: false,
  pinned: false,
  archived: false,
  items: null,
  remind_at: null,
  reminded_at: null,
  due_on,
  created_by: 'eu',
  created_at: hoje + 'T08:00:00',
  updated_at: null,
  ...o,
});
const missao = { id: 'm', ws: '2026-10-19', created_by: 'ma', partner: 'eu', kind: 'each' as const, target: 5, status: 'open' as const, created_at: hoje, accepted_at: null, done_at: null };

test('a missão em dupla trava alguém e vem antes; a surpresa com vídeo saiu (Gus 04/12/2026)', () => {
  const ps = pedidos(entrada({ missoes: [missao], seq: { n: 12, falta: 1 } }));
  expect(ps.map(p => [p.k, p.texto])).toEqual([
    ['dupla', 'Marcel chamou você para uma missão em dupla'],
    ['sequencia', 'Faça mais 1 tarefa hoje'],
  ]);
  expect(ps[0].sub).toBe('5 tarefas cada · +10 pts');
  expect(ps[1].sub).toBe('para manter a sequência de 12 dias');
  /* o Hoje: a sequência (vence hoje) no alto; a dupla na linha, que conta todos */
  const H = pedidosDoHoje(ps);
  expect(H.alto?.k).toBe('sequencia');
  expect(H.resto.map(p => p.k)).toEqual(['dupla']);
  expect(H.n).toBe(2);
  /* sem Pontos e ranking, nada disso aparece */
  expect(pedidos(entrada({ jogo: false, missoes: [missao], seq: { n: 12, falta: 1 } }))).toEqual([]);
});

test('anotações: só as suas, que vencem em até 7 dias ou venceram há até 7, as 2 mais perto', () => {
  const ps = pedidos(
    entrada({
      notas: [
        nota('Seguro', '2026-10-25'),
        nota('IPVA', '2026-10-20'),
        nota('Longe', '2026-11-30'),
        nota('Velha', '2026-10-01'),
        nota('Da Bia', '2026-10-22', { created_by: 'ma' }),
        nota('Revisão', '2026-10-27'),
        nota('Guardada', '2026-10-22', { archived: true }),
      ] as never,
    }),
  );
  expect(ps.map(p => [p.texto, p.tom])).toEqual([
    ['IPVA', 'atrasado'],
    ['Seguro', undefined],
  ]);
});

test('a tarefa passada para você fica só no sino e conta até você abrir o sino', () => {
  const t = { id: 't', household_id: 'c', title: 'Lixo', due_date: '2026-10-22', due_time: null, status: 'open', assigned_to: 'eu', private: false, recurrence_days: null, created_by: 'ma', created_at: hoje + 'T10:00:00' };
  const antes = pedidos(entrada({ ctx: ctx({ tarefas: [t] }), visto: hoje + 'T09:00:00' }));
  expect(antes.map(p => [p.texto, p.sub, p.novo])).toEqual([['Marcel passou “Lixo” para você', 'para amanhã', true]]);
  expect(numeroDoSino(antes)).toBe(1);
  expect(pedidosDoHoje(antes)).toEqual({ alto: null, resto: [], n: 0 });
  const depois = pedidos(entrada({ ctx: ctx({ tarefas: [t] }), visto: hoje + 'T11:00:00' }));
  expect(numeroDoSino(depois)).toBe(0);
  expect(depois).toHaveLength(1);
});

test('filmes: a sessão de hoje pede a sua resposta; já respondeu, some', () => {
  const f = { id: 'f', tmdb_id: null, title: 'Duna', year: null, poster: null, genres: [], overview: null, runtime: null, session_at: hoje + 'T20:00:00', watched_on: null, watched_by: [], created_by: 'ma', created_at: hoje };
  const ps = pedidos(entrada({ filmes: [f] }));
  expect(ps.map(p => [p.texto, p.sub])).toEqual([['Sessão hoje 20:00: Duna', 'Você vai?']]);
  /* já é uma linha de Para hoje (filmesNoHoje): fica no sino e não conta de novo no Hoje */
  expect(pedidosDoHoje(ps).resto).toHaveLength(0);
  /* já respondeu: nada */
  expect(pedidos(entrada({ filmes: [f], pessoasFilmes: [{ movie_id: 'f', user_id: 'eu', going: true, rating: null }] }))).toEqual([]);
});

test('"Como foi sua semana?" só avisa (ord 3), no sino', () => {
  const ps = pedidos(entrada({ semana: { w: '2026-10-13', texto: 'Como foi sua semana?', sub: '4 tarefas feitas · marque em um toque' } }));
  expect(ps.map(p => [p.k, p.ord, p.hoje])).toEqual([['semana', 3, false]]);
  expect(numeroDoSino(ps)).toBe(1);
});

test('"Como foi sua semana?" sai do número do sino quando você abre o sino, e fica na lista até marcar', () => {
  const semana = { w: '2026-10-13', desde: hoje, texto: 'Como foi sua semana?', sub: '4 tarefas feitas · marque em um toque' };
  /* abriu o sino ontem, antes de o pedido aparecer: conta */
  expect(numeroDoSino(pedidos(entrada({ semana, visto: '2026-10-20T15:00:00' })))).toBe(1);
  /* abriu hoje, com o pedido à vista: o número some, o pedido continua */
  const depois = pedidos(entrada({ semana, visto: new Date(2026, 9, 21, 8).toISOString() }));
  expect(numeroDoSino(depois)).toBe(0);
  expect(depois.map(p => p.k)).toEqual(['semana']);
});

test('os pontos do dependente esperando o ok: só para o responsável, com quem fez e quantos pts, travando (ord 1)', () => {
  const ms = [...membros, { user_id: 'k', display_name: 'Lia', avatar: null, role: 'dependent' }];
  const cs = [{ id: 'c1', task_id: 't', title: 'Arrumar a cama', user_id: 'k', completed_at: hoje + 'T09:00:00Z', points: 0, held: 10 }];
  const [p] = pedidos(entrada({ ctx: ctx({ membros: ms, conclusoes: cs }) }));
  expect([p.k, p.texto, p.sub, p.ref, p.ord]).toEqual(['pontos', 'Lia fez “Arrumar a cama”', '10 pts esperando o seu ok', 'c1', 1]);
  expect(pedidos(entrada({ ctx: ctx({ eu: 'k', membros: ms, conclusoes: cs }) })).some(x => x.k === 'pontos')).toBe(false);
  expect(pedidos(entrada({ ctx: ctx({ membros: ms, conclusoes: [{ ...cs[0], held: null, points: 10 }] }) })).some(x => x.k === 'pontos')).toBe(false);
});

test('a casa que só você usa: um pedido para chamar de volta, uma vez, só para responsável', () => {
  const p = pedidos(entrada({ parados: ['ma'] })).find(x => x.k === 'parado');
  expect(p).toMatchObject({ texto: 'Faz 2 dias que Marcel não abre o Homya', quem: 'ma', hoje: true, ord: 1 });
  /* já respondeu (Chamar ou Agora não), ninguém parado ou só parte da casa parada: nada */
  expect(pedidos(entrada({ parados: ['ma'], paradoVisto: true })).some(x => x.k === 'parado')).toBe(false);
  expect(pedidos(entrada({ parados: [] })).some(x => x.k === 'parado')).toBe(false);
  const tres = [...membros, { user_id: 'an', display_name: 'Ana', avatar: null, role: 'adult' }];
  expect(pedidos(entrada({ ctx: ctx({ membros: tres }), parados: ['ma'] })).some(x => x.k === 'parado')).toBe(false);
  expect(pedidos(entrada({ ctx: ctx({ membros: tres }), parados: ['ma', 'an'] })).find(x => x.k === 'parado')?.texto).toBe('Faz 2 dias que Marcel e Ana não abrem o Homya');
  /* dependente não chama ninguém */
  const dep = [{ ...membros[0], role: 'dependent' }, membros[1]];
  expect(pedidos(entrada({ ctx: ctx({ membros: dep }), parados: ['ma'] })).some(x => x.k === 'parado')).toBe(false);
});

test('a liga perto da próxima nos últimos dias do mês fica no sino; no último vai inteira no Hoje', () => {
  const ranking = { ws: '2026-10-01', ends_at: '2026-11-01T03:00:00Z', league: 2, best: 2, public: true, up: 0, down: 0, mix: null, reached: null, rows: [], houses: 1, pts: 150 };
  const pen = pedidos(entrada({ ranking, agora: new Date('2026-10-30T12:00:00-03:00').getTime() }));
  expect(pen.some(p => p.k === 'liga')).toBe(true);
  expect(pedidosDoHoje(pen).n).toBe(0);
  const ult = pedidos(entrada({ ranking, agora: new Date('2026-10-31T12:00:00-03:00').getTime() }));
  expect(pedidosDoHoje(ult).alto?.k).toBe('liga');
});

test('com o placar fora de vista (DEC-M-035), saem a dupla e a sequência; o jogo ligado segue valendo para a liga', () => {
  expect(pedidos(entrada({ jogo: true, placar: false, missoes: [missao], seq: { n: 12, falta: 1 } }))).toEqual([]);
});

test('aberta a Liga na semana, o pedido da liga fica no sino mas sai do número e do Hoje (Gus 25/12/2026)', () => {
  const ranking = { ws: '2026-10-01', ends_at: '2026-11-01T03:00:00Z', league: 2, best: 2, public: true, up: 0, down: 0, mix: null, reached: null, rows: [], houses: 1, pts: 150 };
  const agora = new Date('2026-10-31T12:00:00-03:00').getTime();
  expect(numeroDoSino(pedidos(entrada({ ranking, agora })))).toBe(1);
  const vista = pedidos(entrada({ ranking, agora, ligaVista: '2026-10-01' }));
  expect(vista.some(p => p.k === 'liga')).toBe(true);
  expect(numeroDoSino(vista)).toBe(0);
  expect(pedidosDoHoje(vista).n).toBe(0);
  /* vista numa semana passada, conta de novo */
  expect(numeroDoSino(pedidos(entrada({ ranking, agora, ligaVista: '2026-09-24' })))).toBe(1);
});
