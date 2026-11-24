import type { Op } from '@/dados/fila-regras';

const mockRecords = new Map<string, Op[]>();
const mockStore = jest.fn(async (key: string, value: Op[] | null) => {
  if (value) mockRecords.set(key, structuredClone(value));
  else mockRecords.delete(key);
  return true;
});
const mockSend = jest.fn();
jest.mock('@react-native-community/netinfo', () => ({ addEventListener: jest.fn() }));
jest.mock('@/lib/guardado', () => ({
  ler: async (key: string, fallback: Op[]) => structuredClone(mockRecords.get(key) ?? fallback),
  gravar: (...args: Parameters<typeof mockStore>) => mockStore(...args),
}));
jest.mock('@/dados/supabase', () => ({
  solto: {
    rpc: (rpc: string, args: object) => ({ setHeader: (_: string, house: string) => mockSend({ rpc, args, house }) }),
    from: (table: string) => ({
      update: (patch: object) => ({
        match: (where: object) => ({ setHeader: (_: string, house: string) => mockSend({ table, patch, where, house }) }),
      }),
      insert: (row: object) => ({ setHeader: (_: string, house: string) => mockSend({ table, row, house }) }),
    }),
  },
}));

const ok = { status: 200, error: null };
const load = () => require('@/dados/fila') as typeof import('@/dados/fila');
const key = (owner: string) => `homya-fila-${owner}`;
const pending = (queue: ReturnType<typeof load>) => {
  let value: Parameters<Parameters<ReturnType<typeof load>['ouvirFila']>[0]>[0] | undefined;
  queue.ouvirFila(state => { value = state; })();
  return value;
};
function delayedSuccess() {
  let acknowledge!: (response: typeof ok) => void;
  mockSend.mockReturnValueOnce(new Promise(resolve => { acknowledge = resolve; }));
  return () => acknowledge(ok);
}

beforeEach(() => {
  jest.resetModules();
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-11-24T12:00:00Z'));
  mockRecords.clear();
  mockSend.mockReset().mockResolvedValue(ok);
  mockStore.mockClear();
});
afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

test('controle: dois patches antes do envio são combinados e o último chega', async () => {
  const q = load();
  await q.carregarFila('a');
  q.gravarLinha('tasks', { id: 't' }, { patch: { title: '2' } }, 'a');
  q.gravarLinha('tasks', { id: 't' }, { patch: { title: '3' } }, 'a');
  await jest.advanceTimersByTimeAsync(600);
  expect(mockSend).toHaveBeenCalledTimes(1);
  expect(mockSend).toHaveBeenCalledWith({ table: 'tasks', patch: { title: '3' }, where: { id: 't' }, house: 'a' });
  expect(pending(q)).toMatchObject({ pendentes: 0 });
});

test('V01 IA-079: patch posterior ao envio precisa chegar ou continuar pendente', async () => {
  const q = load();
  await q.carregarFila('a');
  q.gravarLinha('tasks', { id: 't' }, { patch: { title: '2' } }, 'a');
  const acknowledge = delayedSuccess();
  const running = q.enviar();
  expect(mockSend).toHaveBeenCalledWith({ table: 'tasks', patch: { title: '2' }, where: { id: 't' }, house: 'a' });
  q.gravarLinha('tasks', { id: 't' }, { patch: { title: '3' } }, 'a');
  acknowledge();
  await running;
  const titlesSent = mockSend.mock.calls.map(([op]) => op.patch.title);
  const retained = mockRecords.get(key('a')) ?? [];
  console.info('V01', { titlesSent, retained, state: pending(q) });
  expect(titlesSent.at(-1) === '3' || retained.some(op => 'patch' in op && op.patch?.title === '3')).toBe(true);
});

test('V02 IA-078: resposta de A não pode consumir a operação de B', async () => {
  const q = load();
  const operation = { t: 'tasks', m: { id: 'b' }, patch: { title: 'B' }, casa: 'b', em: new Date().toISOString() } as const;
  mockRecords.set(key('b'), [operation]);
  await q.carregarFila('a');
  q.gravarLinha('tasks', { id: 'a' }, { patch: { title: 'A' } }, 'a');
  const acknowledge = delayedSuccess();
  const running = q.enviar();
  await q.carregarFila('b');
  expect(mockSend).toHaveBeenCalledTimes(1);
  expect(pending(q)).toMatchObject({ pendentes: 1 });
  acknowledge();
  await running;
  const storedA = mockRecords.get(key('a'));
  const storedB = mockRecords.get(key('b'));
  const sent = mockSend.mock.calls.map(([op]) => op);
  console.info('V02', { storedA, storedB, sent, state: pending(q) });
  const operationSent = sent.some(op => op.house === 'b' && op.where.id === 'b' && op.patch.title === 'B');
  expect({
    releasedA: storedA === undefined,
    keptB: operationSent || !!storedB?.some(op => 'patch' in op && op.patch?.title === 'B'),
  }).toEqual({ releasedA: true, keptB: true });
});

test('V03 IA-080: FK 23503 em 409 não é confirmação da inserção', async () => {
  const q = load();
  await q.carregarFila('a');
  const refusal = jest.fn();
  q.quandoRecusar(refusal);
  mockSend.mockResolvedValueOnce({ status: 409, error: { code: '23503', message: 'foreign key' } });
  q.gravarLinha('tasks', { id: 't' }, { ins: { title: 'teste' } }, 'a');
  await q.enviar();
  expect(mockSend).toHaveBeenCalledTimes(1);
  console.info('V03', { refusals: refusal.mock.calls.length, state: pending(q) });
  expect(refusal.mock.calls.length > 0 || !!mockRecords.get(key('a'))?.length).toBe(true);
});

test('V04 IA-081: gravação local malsucedida precisa ser distinguida de alteração guardada', async () => {
  const q = load();
  await q.carregarFila('a');
  const refusal = jest.fn();
  q.quandoRecusar(refusal);
  q.gravarLinha('tasks', { id: 'controle' }, { patch: { title: 'controle' } }, 'a');
  const saved = pending(q);
  expect(mockRecords.get(key('a'))).toHaveLength(1);
  expect(q.tirarDaFila(() => true)).toBe(true);
  mockStore.mockClear().mockResolvedValueOnce(false);
  q.gravarLinha('tasks', { id: 't' }, { patch: { title: 'teste' } }, 'a');
  await Promise.resolve();
  expect(mockStore).toHaveBeenCalledTimes(1);
  expect(mockSend).not.toHaveBeenCalled();
  const failed = pending(q);
  const persisted = mockRecords.has(key('a'));
  const refusals = refusal.mock.calls.length;
  console.info('V04', { failed, persisted, refusals });
  if (!persisted && refusals === 0) expect(failed).not.toEqual(saved);
});

test('V09 IA-083: após ACK de finish_purchase, só o patch de bolso é refeito', async () => {
  const q = load();
  await q.carregarFila('a');
  const refusal = jest.fn();
  q.quandoRecusar(refusal);
  mockSend.mockResolvedValueOnce(ok)
    .mockResolvedValueOnce({ status: 503, error: { message: 'indisponível' } })
    .mockResolvedValueOnce({ status: 403, error: { message: 'recusa sintética' } });
  q.chamarFuncao('finish_purchase', { p_id: 'compra', p_items: [] }, 'a');
  q.gravarLinha('purchases', { id: 'compra' }, { patch: { pocket: 'Pessoal' } }, 'a');
  await q.enviar();
  expect(mockRecords.get(key('a'))).toEqual([expect.objectContaining({ t: 'purchases', m: { id: 'compra' } })]);
  expect(pending(q)).toMatchObject({ pendentes: 1, semRede: true });
  await q.enviar();
  expect(mockSend.mock.calls.map(([op]) => op.rpc ?? op.table)).toEqual(['finish_purchase', 'purchases', 'purchases']);
  expect(mockRecords.has(key('a'))).toBe(false);
  expect(refusal).toHaveBeenCalledWith(expect.objectContaining({ t: 'purchases' }), 'recusa sintética');
});
