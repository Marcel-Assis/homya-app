/* Regras da fila de gravação: o que se junta, o que se anula e o que fazer com cada resposta do servidor. */
import { desfecho, enfileirar, fraseDaRecusa, type Op } from '../src/dados/fila-regras';

const em = '2026-10-21T10:00:00Z';
const linha = (o: Partial<Op> & Record<string, unknown>) => ({ t: 'members', m: { user_id: 'u', household_id: 'c' }, casa: 'c', em, ...o }) as Op;

describe('enfileirar', () => {
  test('duas mudanças na mesma linha viram uma só, com os dois campos', () => {
    let f = enfileirar([], linha({ patch: { display_name: 'Gu' } }));
    f = enfileirar(f, linha({ patch: { avatar: '🦊' } }));
    f = enfileirar(f, linha({ patch: { display_name: 'Gus' } }));
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ patch: { display_name: 'Gus', avatar: '🦊' } });
  });

  test('linha criada e apagada antes de chegar ao servidor nem vai', () => {
    let f = enfileirar([], { t: 'tasks', m: { id: 't1' }, ins: { title: 'Lixo' }, casa: 'c', em });
    f = enfileirar(f, { t: 'tasks', m: { id: 't1' }, del: true, casa: 'c', em });
    expect(f).toEqual([]);
  });

  test('mudança depois de criar entra na criação', () => {
    let f = enfileirar([], { t: 'tasks', m: { id: 't1' }, ins: { title: 'Lixo' }, casa: 'c', em });
    f = enfileirar(f, { t: 'tasks', m: { id: 't1' }, patch: { title: 'Lixo reciclável' }, casa: 'c', em });
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ ins: { title: 'Lixo reciclável' } });
  });

  test('não junta por cima de uma função do banco (a ordem importa)', () => {
    let f = enfileirar([], linha({ patch: { display_name: 'A' } }));
    f = enfileirar(f, { rpc: 'complete_task', args: { p_task_id: 't1' }, casa: 'c', em });
    f = enfileirar(f, linha({ patch: { display_name: 'B' } }));
    expect(f).toHaveLength(3);
  });

  test('linhas diferentes ficam separadas e não muda a fila de entrada', () => {
    const a = enfileirar([], linha({ patch: { display_name: 'A' } }));
    const b = enfileirar(a, { t: 'members', m: { user_id: 'outro', household_id: 'c' }, patch: { display_name: 'B' }, casa: 'c', em });
    expect(a).toHaveLength(1);
    expect(b).toHaveLength(2);
  });
});

describe('desfecho', () => {
  test.each([
    [200, false, 'ok'],
    [0, true, 'sem-rede'],
    [503, true, 'sem-rede'],
    [429, true, 'sem-rede'],
    [401, true, 'sem-login'],
    [403, true, 'recusada'],
    [400, true, 'recusada'],
  ] as const)('status %i (erro %s) = %s', (status, erro, esperado) => {
    expect(desfecho(status, erro)).toBe(esperado);
  });
});

describe('fraseDaRecusa', () => {
  it('a regra do banco, em português, vai como está', () => {
    expect(fraseDaRecusa('borda ainda não conquistada')).toBe('Não foi salvo: borda ainda não conquistada.');
    expect(fraseDaRecusa('Só um responsável pode mudar as configurações da casa')).toBe('Não foi salvo: só um responsável pode mudar as configurações da casa.');
  });
  it('o erro técnico vira uma frase sem termos internos', () => {
    expect(fraseDaRecusa('new row violates row-level security policy for table "households"')).toBe('Não deu para salvar uma mudança. Ela voltou ao que estava.');
    expect(fraseDaRecusa('')).toBe('Não deu para salvar uma mudança. Ela voltou ao que estava.');
  });
});


describe('IA-079: compactação com envio em andamento', () => {
  test('o patch em envio fica imutável e os patches seguintes se juntam depois dele', () => {
    const a = linha({ patch: { display_name: 'A' } });
    const b = enfileirar([a], linha({ patch: { display_name: 'B' } }), true);
    const c = enfileirar(b, linha({ patch: { avatar: 'C' } }), true);
    expect(c).toEqual([a, expect.objectContaining({ patch: { display_name: 'B', avatar: 'C' } })]);
    expect(c[0]).toBe(a);
  });
  test('apagar durante uma inserção não anula a inserção que já está saindo', () => {
    const a = linha({ ins: { display_name: 'A' } });
    const b = enfileirar([a], linha({ del: true }), true);
    expect(b).toHaveLength(2);
    expect(b[0]).toBe(a);
    expect(b[1]).toMatchObject({ del: true });
  });
  test('mesma tabela e filtro em casas diferentes não se misturam', () => {
    const a = linha({ patch: { display_name: 'A' } });
    const b = enfileirar([a], linha({ casa: 'outra', patch: { display_name: 'B' } }));
    expect(b).toHaveLength(2);
    expect(b[0]).toBe(a);
    expect(b[1]).toMatchObject({ casa: 'outra', patch: { display_name: 'B' } });
  });
});

/* Regressão V01 da auditoria independente: mock de resposta atrasada, sem rede real. */
const mockSendFila = jest.fn();
const mockRecordsFila = new Map<string, Op[]>();
jest.mock('@react-native-community/netinfo', () => ({ addEventListener: jest.fn() }));
jest.mock('@/lib/guardado', () => ({
  ler: async (key: string, fallback: Op[]) => structuredClone(mockRecordsFila.get(key) ?? fallback),
  gravar: async (key: string, value: Op[] | null) => {
    if (value) mockRecordsFila.set(key, structuredClone(value));
    else mockRecordsFila.delete(key);
    return true;
  },
}));
jest.mock('@/dados/supabase', () => ({
  solto: {
    from: (table: string) => ({
      update: (patch: object) => ({
        match: (where: object) => ({ setHeader: (_: string, house: string) => mockSendFila({ table, patch, where, house }) }),
      }),
    }),
  },
}));

describe('V01: envio real da fila com ACK atrasado', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.useFakeTimers();
    mockRecordsFila.clear();
    mockSendFila.mockReset().mockResolvedValue({ status: 200, error: null });
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });
  test('mudança posterior durante o envio chega em segundo envio e não é perdida', async () => {
    const q = require('@/dados/fila') as typeof import('@/dados/fila');
    await q.carregarFila('a');
    q.gravarLinha('tasks', { id: 't' }, { patch: { title: '2' } }, 'a');
    let acknowledge!: (response: { status: number; error: null }) => void;
    mockSendFila.mockReturnValueOnce(new Promise(resolve => { acknowledge = resolve; }));
    const running = q.enviar();
    expect(mockSendFila).toHaveBeenCalledWith({ table: 'tasks', patch: { title: '2' }, where: { id: 't' }, house: 'a' });
    q.gravarLinha('tasks', { id: 't' }, { patch: { title: '3' } }, 'a');
    expect(mockRecordsFila.get('homya-fila-a')).toHaveLength(2);
    acknowledge({ status: 200, error: null });
    await running;
    expect(mockSendFila.mock.calls.map(([op]) => op.patch.title)).toEqual(['2', '3']);
    expect(mockRecordsFila.has('homya-fila-a')).toBe(false);
  });
});
