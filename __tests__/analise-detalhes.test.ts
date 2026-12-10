/* O lote 2 das análises (Gus 10/12/2026, DEC-M-065): hora da água, como acordou, esforço e tempo do treino, hora do hábito.
   Só vira descoberta com registros suficientes e diferença que se nota. */
import '../src/dados/regras/habitos';
import type { Ctx, Habito } from '../src/dados/regras/habitos';
import { descobertasDosDetalhes, minutoDoRegistro } from '../src/dados/regras/habitos/detalhes';
import { comHora } from '../src/dados/regras/habitos/agua';
import { somarDias } from '../src/lib/datas';

const HOJE = '2026-12-09';
const base = { cfg: {}, status: 'active', created_by: 'eu', created_at: '2026-09-01', private: true };
const agua = { ...base, id: 'a', title: 'Beber água', kind: 'water', target: 2000 } as unknown as Habito;
const sono = { ...base, id: 's', title: 'Sono', kind: 'sleep', target: 8, sleep: { mode: 'hours', bed: '23:00', wake: '07:00', days: [0, 1, 2, 3, 4, 5, 6] } } as unknown as Habito;
const gym = { ...base, id: 'g', title: 'Treino', kind: 'gym', target: 3 } as unknown as Habito;
const med = { ...base, id: 'm', title: 'Meditar', kind: 'habit', target: 5 } as unknown as Habito;

type R = { g: string; d: string; v?: number; note?: string; info?: any; em?: string };
const ctx = (hs: Habito[], rs: R[]) =>
  ({
    eu: 'eu',
    hoje: HOJE,
    agora: new Date(HOJE + 'T12:00:00'),
    habitos: hs,
    entradas: rs.map((r, i) => ({ id: String(i), goal_id: r.g, user_id: 'eu', on_day: r.d, amount: r.v ?? 1, note: r.note ?? null, info: r.info ?? null, created_at: r.em ?? r.d + 'T10:00:00' })),
    conclusoes: [],
    idas: [],
    membros: [{ user_id: 'eu' }],
    tarefas: [],
  }) as unknown as Ctx;
const dias = (n: number) => Array.from({ length: n }, (_, i) => somarDias(HOJE, -(i + 1)));

test('a água concentrada depois das 18h vira atenção, com a ideia', () => {
  const c = ctx([agua], dias(10).map(d => ({ g: 'a', d, v: 1500, info: { h: [600, 1110, 1170, 1230, 1290, 1320] } })));
  const [x] = descobertasDosDetalhes(agua, c);
  expect(x.id).toBe('agua-noite');
  expect(x.titulo).toBe('Mais da metade da água fica para a noite');
  expect(x.detalhe).toMatch(/^60 copos com hora/);
  expect(x.ideia).toMatch(/ao acordar/);
});

test('poucos copos com hora: nada', () => {
  const c = ctx([agua], dias(3).map(d => ({ g: 'a', d, info: { h: [1200, 1260] } })));
  expect(descobertasDosDetalhes(agua, c)).toEqual([]);
});

test('acordar descansado quando deita no horário', () => {
  const rs: R[] = dias(10).map((d, i) => (i < 5 ? { g: 's', d, v: 7.5, note: '23:00|07:00', info: { a: 3 } } : { g: 's', d, v: 6, note: '01:00|07:15', info: { a: 1 } }));
  const [x] = descobertasDosDetalhes(sono, ctx([sono], rs));
  expect(x.id).toBe('acordou-horario');
  expect(x.detalhe).toBe('acordou descansado em 100% das noites em que deitou no horário, contra 0% quando deitou mais tarde');
});

test('sono sem "como acordou" suficiente: nada', () => {
  const rs: R[] = dias(5).map(d => ({ g: 's', d, v: 7, note: '23:00|07:00', info: { a: 1 } }));
  expect(descobertasDosDetalhes(sono, ctx([sono], rs))).toEqual([]);
});

test('treino no limite quase sempre e o tempo médio do treino', () => {
  const rs: R[] = dias(6).flatMap(d => [
    { g: 'g', d, v: 60, note: 'e1|3|10', info: { s: [[60, 10]], e: 4, i: '18:00' }, em: d + 'T18:20:00' },
    { g: 'g', d, v: 40, note: 'e2|3|10', info: { s: [[40, 10]], e: 3 }, em: d + 'T18:50:00' },
  ]);
  const ds = descobertasDosDetalhes(gym, ctx([gym], rs));
  expect(ds.find(x => x.id === 'esforco-limite')?.detalhe).toBe('6 de 12 exercícios nas últimas 4 semanas foram no limite');
  expect(ds.find(x => x.id === 'treino-tempo')?.titulo).toBe('Seus treinos duram 50 min em média');
});

test('o hábito comum que acontece de manhã; marcar outro dia não conta a hora', () => {
  const rs: R[] = dias(8).map(d => ({ g: 'm', d, em: d + 'T07:30:00' }));
  rs.push({ g: 'm', d: somarDias(HOJE, -9), em: HOJE + 'T21:00:00' });
  const [x] = descobertasDosDetalhes(med, ctx([med], rs));
  expect(x.titulo).toBe('Costuma acontecer de manhã');
  expect(x.detalhe).toBe('8 das 8 vezes que você marcou no próprio dia foram antes do meio-dia');
  expect(minutoDoRegistro({ on_day: '2026-12-01', created_at: '2026-12-02T08:00:00' } as any)).toBeNull();
});

test('comHora: soma a hora, tira a última, guarda 30 e mantém o resto do info', () => {
  expect(comHora(null, 250, 480)).toEqual({ h: [480] });
  expect(comHora({ h: [480, 600], kc: 2 }, -250)).toEqual({ h: [480], kc: 2 });
  expect(comHora({ h: [480] }, -250)).toBeNull();
  expect(comHora({ h: [1, 2] }, 250)).toEqual({ h: [1, 2] });
  expect(comHora({ h: Array.from({ length: 30 }, (_, i) => i) }, 10, 99)!.h).toHaveLength(30);
});
