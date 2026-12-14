/* A análise de cada hábito e o painel da semana (Gus 10/12/2026, DEC-M-063): como você está, o que a gente percebeu (só com dias
   suficientes e diferença que se nota), a ideia da semana, a perda do Grátis e a semana em dia. */
import '../src/dados/regras/habitos';
import type { Ctx, Habito } from '../src/dados/regras/habitos';
import { comoEsta, descobertas, diasAteDescobrir, fraseDaPerda, ideiaDaSemana } from '../src/dados/regras/habitos/analise';
import { habitoNaSemana, ligacoesDaSemana, semanaEmDia, seuRitmo } from '../src/dados/regras/habitos/produtividade';
import { deYmd, somarDias } from '../src/lib/datas';

const HOJE = '2026-12-09'; // quarta
const agua = { id: 'a', title: 'Beber água', kind: 'water', target: 2000, unit: 'ml', period: 'day', cfg: {}, status: 'active', created_by: 'eu', created_at: '2026-09-01', private: true } as unknown as Habito;
const treino = { id: 't', title: 'Treino', kind: 'habit', target: 3, period: 'week', cfg: {}, status: 'active', created_by: 'eu', created_at: '2026-09-01', private: true } as unknown as Habito;
/* o humor saiu do app (DEC-M-200): as ligações com o sono usam a água, que também é uma média do dia */
const copos = { id: 'h', title: 'Beber água', kind: 'water', target: 2000, unit: 'ml', period: 'day', cfg: {}, status: 'active', created_by: 'eu', created_at: '2026-09-01', private: true } as unknown as Habito;
const sono = { id: 's', title: 'Sono', kind: 'sleep', target: 8, period: 'week', cfg: {}, status: 'active', created_by: 'eu', created_at: '2026-09-01', private: true, sleep: { mode: 'hours', bed: '23:00', wake: '07:00', days: [0, 1, 2, 3, 4, 5, 6] } } as unknown as Habito;

type E = [string, string, number, string?];
const ctx = (habitos: Habito[], es: E[], extra: Partial<Ctx> = {}) =>
  ({
    eu: 'eu',
    hoje: HOJE,
    agora: new Date(HOJE + 'T12:00:00'),
    habitos,
    entradas: es.map(([g, d, v, note], i) => ({ id: String(i), goal_id: g, user_id: 'eu', on_day: d, amount: v, note: note ?? null, created_at: d + 'T10:00:00' })),
    conclusoes: [],
    idas: [],
    membros: [{ user_id: 'eu' }],
    tarefas: [],
    ...extra,
  }) as unknown as Ctx;
const dias = (n: number) => Array.from({ length: n }, (_, i) => somarDias(HOJE, -(i + 1)));
const fds = (d: string) => [0, 6].includes(deYmd(d).getDay());
const texto = (t: { t: string }[] | null) => (t ?? []).map(x => x.t).join('');

test('a água que cai no fim de semana vira descoberta, com a ideia do lembrete', () => {
  const c = ctx([agua], dias(42).map(d => ['a', d, fds(d) ? 1200 : 2000] as E));
  const ds = descobertas(agua, c);
  const f = ds.find(d => d.id === 'fds');
  expect(f?.titulo).toBe('O fim de semana fica mais fraco');
  expect(f?.detalhe).toBe('1,2 L por dia no sábado e no domingo, contra 2 L nos outros dias');
  expect(ideiaDaSemana(ds)).toMatch(/sábado e no domingo/);
});

test('sem 14 dias de registro não há descoberta: diz quanto falta', () => {
  const c = ctx([agua], dias(10).map(d => ['a', d, fds(d) ? 1000 : 2500] as E));
  expect(descobertas(agua, c)).toEqual([]);
  expect(diasAteDescobrir(agua, c)).toBe(4);
});

test('ritmo igual todo dia: nada inventado', () => {
  const c = ctx([agua], dias(42).map(d => ['a', d, 1900] as E));
  expect(descobertas(agua, c)).toEqual([]);
});

test('como você está compara a semana com a média dos 30 dias', () => {
  const es = dias(30).map(d => ['a', d, d >= '2026-12-07' ? 1500 : 2000] as E);
  const t = texto(comoEsta(agua, ctx([agua], es)));
  expect(t).toMatch(/^Nesta semana: 1,5 L por dia, /);
  expect(t).toMatch(/menos que a sua média/);
});

test('o que soma compara a semana passada inteira e diz o alvo', () => {
  const es: E[] = [];
  for (let w = 1; w <= 5; w++) [0, 2, 4].forEach(k => es.push(['t', somarDias('2026-12-07', -7 * w + k), 1]));
  const t = texto(comoEsta(treino, ctx([treino], es)));
  expect(t).toBe('Na semana passada: 3, igual à sua média (3 por semana). Bateu o alvo. Nesta semana, até agora: 0.');
});

test('dormir 7h ou mais anda junto com mais água', () => {
  const es: E[] = [];
  dias(40).forEach((d, i) => {
    const bom = i % 2 === 0;
    es.push(['s', d, bom ? 7.5 : 6, bom ? '23:00|07:30' : '01:00|07:00'], ['h', d, bom ? 2000 : 1000]);
  });
  const c = ctx([copos, sono], es);
  const l = descobertas(copos, c).find(d => d.id.startsWith('sono:'));
  expect(l?.titulo).toBe('Depois de dormir 7h ou mais, Beber água rende mais');
  expect(ligacoesDaSemana(c, '2026-12-07').some(x => x.id.startsWith('sono:'))).toBe(true);
});

test('a faixa do Grátis diz quantas descobertas já estão prontas', () => {
  const c = ctx([agua], dias(42).map(d => ['a', d, fds(d) ? 1200 : 2000] as E));
  expect(fraseDaPerda(agua, c, true)).toBe('Com os seus 42 dias de beber água, a gente já achou 1 coisa sobre o seu jeito, e a Mya tem 1 sugestão para você.');
});

test('semana em dia junta tarefas no prazo e hábitos no ritmo', () => {
  const conclusoes = [
    { id: 'k1', task_id: 'x', title: 'Lavar', user_id: 'eu', completed_at: '2026-12-07T09:00:00', on_time: true },
    { id: 'k2', task_id: 'y', title: 'Varrer', user_id: 'eu', completed_at: '2026-12-08T09:00:00', on_time: false },
  ];
  const tarefas = [{ id: 'z', title: 'Lixo', status: 'open', due_date: '2026-12-08', created_by: 'eu', assigned_to: null }];
  const c = ctx([treino], [['t', '2026-12-07', 1]], { conclusoes, tarefas } as unknown as Partial<Ctx>);
  // treino: 1 em 2 dias passados de 7, ritmo pede 3*2/7 = 0,86: em dia
  expect(habitoNaSemana(treino, c, '2026-12-07')).toBe(true);
  const S = semanaEmDia(c, '2026-12-07');
  expect(S).toMatchObject({ feitas: 2, noPrazo: 1, venceram: 1, habitos: { no: 1, de: 1 } });
  // tarefas 1/3 e hábitos 1/1: média 67%
  expect(S.pct).toBe(67);
});

test('seu ritmo acha a parte do dia em que as tarefas saem', () => {
  const conclusoes = dias(30).map((d, i) => ({ id: 'k' + i, task_id: 'x', title: 'T', user_id: 'eu', completed_at: `${d}T${i % 5 ? '09' : '20'}:00:00`, on_time: true }));
  const r = seuRitmo(ctx([], [], { conclusoes } as unknown as Partial<Ctx>), '2026-12-07');
  expect(r.find(x => x.id === 'hora')?.titulo).toBe('Você rende mais de manhã');
});

test('a noite sem anotação não conta como noite curta (Codex no #422)', () => {
  const es: E[] = [];
  dias(40).forEach((d, i) => {
    if (i < 12) es.push(['s', d, 8, '23:00|07:15']); // só noites boas anotadas
    es.push(['h', d, i < 12 ? 2000 : 1000]);
  });
  const c = ctx([copos, sono], es);
  expect(descobertas(copos, c).some(d => d.id.startsWith('sono:'))).toBe(false);
});

test('o hábito criado agora não conta nas semanas de antes (Codex no #422)', () => {
  const novo = { ...treino, created_at: '2026-12-08T10:00:00' } as Habito;
  const c = ctx([novo], []);
  expect(habitoNaSemana(novo, c, '2026-11-30')).toBeNull();
  // nasceu na terça: na quarta, o ritmo cobra 1 dia (terça), 3/7 de treino; sem nada, atrasado
  expect(habitoNaSemana(novo, c, '2026-12-07')).toBe(false);
});
