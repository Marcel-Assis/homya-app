/* Guardar e quitar: o que já tem (lançamentos e a conta ligada), a visão, o ritmo e a conta "Guardar" (js/goals.js do PWA) */
import { dividaDoTopo, guardarDaVista, guardarPorMes, pagamentosQueContam, progresso, ritmo, type Lancamento, type Objetivo } from '../src/dados/regras/guardar';
import type { Conta, Pagamento } from '../src/dados/regras/hoje';

const obj = (o: Partial<Objetivo>): Objetivo => ({
  id: 'g1',
  title: 'Viagem',
  emoji: null,
  kind: 'save',
  target: 1000,
  due: null,
  private: false,
  contrib: 'all',
  contributors: [],
  bill_id: null,
  status: 'active',
  created_by: 'eu',
  created_at: '2026-09-01T10:00:00Z',
  ...o,
});
const lanc = (v: number, uid = 'eu', dia = '2026-10-01'): Lancamento => ({
  id: `e${v}${uid}`,
  goal_id: 'g1',
  user_id: uid,
  amount: v,
  note: null,
  on_day: dia,
  created_at: `${dia}T10:00:00Z`,
});
const pg = (id: string, bill: string, v: number, month: string, paid = true): Pagamento => ({
  id,
  bill_id: bill,
  month,
  amount: v,
  paid,
  paid_by: 'ela',
  paid_on: paid ? month : null,
});

test('soma o que foi lançado e os pagamentos da conta ligada; quem pôs quanto', () => {
  const g = obj({ bill_id: 'b1' });
  const P = progresso(
    g,
    [lanc(300), lanc(-50), lanc(100, 'ela')],
    [pg('p1', 'b1', 200, '2026-08-01'), pg('p2', 'b1', 200, '2026-09-01', false), pg('p3', 'x', 999, '2026-09-01')],
    [],
  );
  expect(P.tem).toBe(550);
  expect(P.falta).toBe('faltam R$ 450,00');
  expect(P.por).toEqual([
    { uid: 'ela', v: 300 },
    { uid: 'eu', v: 250 },
  ]);
  expect(P.log[0].conta).toBe(false); // o mais novo primeiro
});

test('dívida parcelada diz quantas parcelas faltam; batida diz quitada', () => {
  const conta = { id: 'b1', installments: 10 } as Conta;
  const g = obj({ kind: 'debt', bill_id: 'b1', target: 2000 });
  expect(progresso(g, [], [pg('p1', 'b1', 200, '2026-09-01'), pg('p2', 'b1', 200, '2026-10-01')], [conta]).falta).toBe('faltam 8 parcelas');
  expect(progresso(g, [lanc(2000)], [], [conta]).falta).toBe('quitada!');
});

test('a visão: Seu tem os seus e os da casa em que você põe; Da casa, só os da casa', () => {
  const gs = [
    obj({ id: 'a' }),
    obj({ id: 'b', private: true }),
    obj({ id: 'c', private: true, created_by: 'ela' }),
    obj({ id: 'd', contrib: 'me', created_by: 'ela' }),
    obj({ id: 'e', kind: 'habit' }),
  ];
  expect(guardarDaVista(gs, 'eu', 'eu').map(g => g.id)).toEqual(['a', 'b']);
  expect(guardarDaVista(gs, 'eu', 'casa').map(g => g.id)).toEqual(['a', 'd']);
  expect(guardarDaVista(gs, 'eu', 'tudo').map(g => g.id)).toEqual(['a', 'b', 'd']);
});

test('o ritmo até o prazo', () => {
  const g = obj({ due: '2026-12-31', created_at: '2026-07-01T00:00:00Z' });
  expect(ritmo(g, progresso(g, [], [], []), '2026-10-21')?.estado).toBe('atencao');
  expect(ritmo(g, progresso(g, [lanc(900)], [], []), '2026-10-21')?.frase).toMatch(/^Adiantado/);
  expect(ritmo(obj({ due: '2026-10-01' }), progresso(g, [], [], []), '2026-10-21')?.estado).toBe('atrasado');
  expect(ritmo(obj({}), progresso(g, [], [], []), '2026-10-21')).toBeNull();
});

test('guardar todo mês: o valor escrito ou o alvo dividido pelos meses; parcelada com prazo', () => {
  expect(guardarPorMes(1000, 300, null, '2026-10-21')).toEqual({ v: 300, parcelas: null });
  expect(guardarPorMes(1200, null, '2027-04-21', '2026-10-21')).toEqual({ v: 200, parcelas: 6 });
  expect(guardarPorMes(1000, null, null, '2026-10-21')).toBeNull();
});

test('os pagamentos recentes valem sobre a cópia velha', () => {
  const novo = pg('p1', 'b1', 250, '2026-10-01');
  expect(pagamentosQueContam([novo], [pg('p1', 'b1', 200, '2026-10-01', false), pg('p0', 'b1', 200, '2026-01-01')])).toEqual([novo, pg('p0', 'b1', 200, '2026-01-01')]);
});

test('a dívida do topo de Finanças: a mais perto de acabar, parcelas pagas e "+N" (EST-27)', () => {
  const conta = { id: 'b1', installments: 12 } as Conta;
  const cartao = obj({ id: 'g1', title: 'Cartão Nubank', kind: 'debt', bill_id: 'b1', target: 3000 });
  const emprestimo = obj({ id: 'g2', title: 'Empréstimo', kind: 'debt', target: 5000 });
  const viagem = obj({ id: 'g3', title: 'Viagem', kind: 'save', target: 1000 });
  const pagos = ['2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01', '2026-11-01', '2026-12-01'].map((m, i) => pg(`p${i}`, 'b1', 250, m));
  const prog = (g: Objetivo) => progresso(g, g.id === 'g2' ? [{ ...lanc(500), goal_id: 'g2' }] : [], pagos, [conta]);
  expect(dividaDoTopo([viagem, emprestimo, cartao], prog)).toEqual({
    id: 'g1',
    titulo: 'Cartão Nubank',
    contagem: '6 de 12',
    parte: 0.5,
    detalhe: 'faltam R$ 1.500,00 · +1 dívida',
  });
  // sem conta parcelada: a porcentagem; quitada ou sem dívida: nada
  expect(dividaDoTopo([emprestimo], prog)).toMatchObject({ contagem: '10%', detalhe: 'faltam R$ 4.500,00' });
  expect(dividaDoTopo([viagem], prog)).toBeNull();
  expect(dividaDoTopo([obj({ kind: 'debt', target: 100 })], g => progresso(g, [lanc(100)], [], []))).toBeNull();
});
