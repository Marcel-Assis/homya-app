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
  it('duas pessoas marcando a mesma conta no mesmo mês: frase simples, sem "não deu para salvar"', () => {
    expect(fraseDaRecusa('duplicate key value violates unique constraint "bill_payments_bill_id_month_key"')).toBe('Alguém da casa já marcou essa conta neste mês. A tela agora mostra o que vale.');
    expect(fraseDaRecusa('sem aceite de dados de saude')).toMatch(/Falta o seu aceite/); // v220: o banco recusa ciclo e remédio sem o aceite (e o humor, que saiu do app)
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

/* Regressões V01–V04 com armazenamento e sessão sintéticos. */
const mockSendFila = jest.fn();
const mockRecordsFila = new Map<string, Op[]>();
const mockLerFila = jest.fn(async (key: string, fallback: Op[]) => structuredClone(mockRecordsFila.get(key) ?? fallback));
const mockGravarFila = jest.fn(async (key: string, value: Op[] | null) => {
  if (value) mockRecordsFila.set(key, structuredClone(value));
  else mockRecordsFila.delete(key);
  return true;
});
let mockUid = 'a';
let mockErroSessao: { name: string; status: number } | null = null;
jest.mock('@react-native-community/netinfo', () => ({ addEventListener: jest.fn() }));
jest.mock('@/lib/guardado', () => ({
  ler: (...args: Parameters<typeof mockLerFila>) => mockLerFila(...args),
  gravar: (...args: Parameters<typeof mockGravarFila>) => mockGravarFila(...args),
}));
jest.mock('@/dados/supabase', () => {
  function req(op: Record<string, unknown>) {
    const q = { setHeader: (name: string, value: string) => {
      if (name === 'x-casa') { op.house = value; return q; }
      return mockSendFila({ ...op, token: value });
    }};
    return q;
  }
  return { solto: {
    auth: { getSession: async () => mockErroSessao ? { data: { session: null }, error: mockErroSessao } : ({ data: { session: { user: { id: mockUid }, access_token: mockUid } }, error: null }) },
    rpc: (rpc: string, args: object) => req({ rpc, args }),
    from: (table: string) => ({
      update: (patch: object) => ({ match: (where: object) => req({ table, patch, where }) }),
      insert: (row: object) => req({ table, row }),
      upsert: (row: object, opts: object) => req({ table, row, upsert: opts }),
    }),
  }};
});

const ok = { status: 200, error: null };
const load = () => require('@/dados/fila') as typeof import('@/dados/fila');
const pendentes = (q: ReturnType<typeof load>) => {
  let s!: Parameters<Parameters<typeof q.ouvirFila>[0]>[0];
  q.ouvirFila(x => { s = x; })();
  return s;
};
const flush = async () => { for (let i = 0; i < 25; i++) await Promise.resolve(); };
function atrasar() {
  let ack!: (r: typeof ok) => void;
  mockSendFila.mockReturnValueOnce(new Promise(resolve => { ack = resolve; }));
  return () => ack(ok);
}

describe('R2: fila, sessão e persistência', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.useFakeTimers();
    mockUid = 'a';
    mockErroSessao = null;
    mockRecordsFila.clear();
    mockLerFila.mockReset().mockImplementation(async (key, fallback) => structuredClone(mockRecordsFila.get(key) ?? fallback));
    mockGravarFila.mockReset().mockImplementation(async (key, value) => {
      if (value) mockRecordsFila.set(key, structuredClone(value));
      else mockRecordsFila.delete(key);
      return true;
    });
    mockSendFila.mockReset().mockResolvedValue(ok);
  });
  afterEach(() => { jest.clearAllTimers(); jest.useRealTimers(); });

  test('V01: patch posterior ao envio chega em segundo envio', async () => {
    const q = load();
    await q.carregarFila('a');
    q.gravarLinha('tasks', { id: 't' }, { patch: { title: '2' } }, 'a');
    const ack = atrasar();
    const running = q.enviar();
    await flush();
    expect(mockSendFila).toHaveBeenCalledTimes(1);
    q.gravarLinha('tasks', { id: 't' }, { patch: { title: '3' } }, 'a');
    ack();
    await running;
    expect(mockSendFila.mock.calls.map(([op]) => op.patch.title)).toEqual(['2', '3']);
    expect(mockRecordsFila.has('homya-fila-a')).toBe(false);
  });

  test('V02: ACK de A após trocar para B não consome operação de B', async () => {
    const q = load();
    mockRecordsFila.set('homya-fila-b', [linha({ casa:'b', patch:{display_name:'B'} })]);
    await q.carregarFila('a');
    q.gravarLinha('tasks', { id:'a' }, { patch:{title:'A'} }, 'a');
    const ack = atrasar();
    const running = q.enviar();
    await flush();
    mockUid = 'b';
    await q.carregarFila('b');
    expect(pendentes(q).pendentes).toBe(1);
    ack();
    await running;
    expect(mockRecordsFila.has('homya-fila-a')).toBe(false);
    expect(mockRecordsFila.get('homya-fila-b')).toHaveLength(1);
    await q.enviar();
    expect(mockSendFila.mock.calls.map(([op]) => op.token)).toEqual(['Bearer a','Bearer b']);
    expect(pendentes(q).pendentes).toBe(0);
  });

  test('sessão do cliente divergente nunca envia com token de outra conta', async () => {
    const q = load();
    await q.carregarFila('a');
    q.gravarLinha('tasks', {id:'a'}, {patch:{title:'A'}}, 'a');
    mockUid = 'b';
    await q.enviar();
    expect(mockSendFila).not.toHaveBeenCalled();
    expect(pendentes(q)).toMatchObject({pendentes:1,semLogin:true});
    expect(mockRecordsFila.get('homya-fila-a')).toHaveLength(1);
  });

  test('login vencido sem rede para renovar: "sem internet", não "entre de novo", e envia quando a sessão volta', async () => {
    const q = load();
    await q.carregarFila('a');
    q.gravarLinha('tasks', {id:'a'}, {patch:{title:'A'}}, 'a');
    mockErroSessao = { name: 'AuthRetryableFetchError', status: 0 };
    await q.enviar();
    expect(mockSendFila).not.toHaveBeenCalled();
    expect(pendentes(q)).toMatchObject({pendentes:1,semLogin:false,semRede:true});
    mockErroSessao = null;
    await q.enviar();
    expect(mockSendFila).toHaveBeenCalledTimes(1);
    expect(pendentes(q).pendentes).toBe(0);
  });

  test('sessão recusada pelo servidor (não é rede) continua pedindo para entrar de novo', async () => {
    const q = load();
    await q.carregarFila('a');
    q.gravarLinha('tasks', {id:'a'}, {patch:{title:'A'}}, 'a');
    mockErroSessao = { name: 'AuthApiError', status: 400 };
    await q.enviar();
    expect(pendentes(q)).toMatchObject({pendentes:1,semLogin:true});
  });

  test('leitura tardia de A não substitui B', async () => {
    const q = load();
    let release!: (v: Op[]) => void;
    mockLerFila.mockReturnValueOnce(new Promise(resolve => { release = resolve; }));
    const a = q.carregarFila('a');
    mockUid = 'b';
    await q.carregarFila('b');
    release([linha({patch:{display_name:'A'}})]);
    await a;
    expect(pendentes(q).pendentes).toBe(0);
    await q.enviar();
    expect(mockSendFila).not.toHaveBeenCalled();
  });

  test.each(['23503','23505'])('V03: conflito %s não é ACK silencioso', async code => {
    const q = load();
    await q.carregarFila('a');
    const refusal = jest.fn();
    q.quandoRecusar(refusal);
    mockSendFila.mockResolvedValueOnce({ status:409,error:{code,message:'conflito'} });
    q.gravarLinha('tasks', {id:'t'}, {ins:{title:'X'}}, 'a');
    await q.enviar();
    expect(refusal).toHaveBeenCalledWith(expect.objectContaining({t:'tasks'}),'conflito');
    expect(pendentes(q).pendentes).toBe(0);
  });

  test('V04: falha de armazenamento mantém pendência e bloqueia rede até recuperação', async () => {
    const q = load();
    await q.carregarFila('a');
    mockGravarFila.mockResolvedValue(false);
    q.gravarLinha('tasks', {id:'t'}, {patch:{title:'X'}}, 'a');
    await q.enviar();
    expect(mockSendFila).not.toHaveBeenCalled();
    expect(pendentes(q)).toMatchObject({pendentes:1,semArmazenamento:true});
    mockGravarFila.mockImplementation(async (key,value) => {
      if (value) mockRecordsFila.set(key, structuredClone(value)); else mockRecordsFila.delete(key);
      return true;
    });
    await q.enviar();
    expect(mockSendFila).toHaveBeenCalledTimes(1);
    expect(pendentes(q)).toMatchObject({pendentes:0,semArmazenamento:false});
  });

  test('leitura corrompida não sobrescreve fila existente', async () => {
    const q = load();
    mockLerFila.mockRejectedValue(Error('storage'));
    await q.carregarFila('a');
    q.gravarLinha('tasks', {id:'t'}, {patch:{title:'X'}}, 'a');
    await q.enviar();
    expect(mockGravarFila).not.toHaveBeenCalled();
    expect(mockSendFila).not.toHaveBeenCalled();
    expect(pendentes(q)).toMatchObject({pendentes:1,semArmazenamento:true});
  });

  test('operação tentada continua imutável após resposta perdida', async () => {
    const q = load();
    await q.carregarFila('a');
    mockSendFila.mockResolvedValueOnce({status:503,error:{message:'indisponível'}});
    q.gravarLinha('tasks', {id:'t'}, {ins:{title:'X'}}, 'a');
    await q.enviar();
    expect(q.tirarDaFila(() => true)).toBe(false);
    q.gravarLinha('tasks', {id:'t'}, {patch:{title:'Y'}}, 'a');
    expect(pendentes(q).pendentes).toBe(2);
    await q.enviar();
    expect(mockSendFila.mock.calls.map(([op]) => op.row?.title ?? op.patch?.title)).toEqual(['X','X','Y']);
  });

  test('gravações locais não ultrapassam uma escrita anterior', async () => {
    const q = load();
    await q.carregarFila('a');
    let release!: (v:boolean)=>void;
    mockGravarFila.mockReturnValueOnce(new Promise(resolve => { release=resolve; }));
    q.gravarLinha('tasks',{id:'1'},{patch:{title:'A'}},'a');
    q.gravarLinha('tasks',{id:'2'},{patch:{title:'B'}},'a');
    expect(mockGravarFila).toHaveBeenCalledTimes(1);
    release(true);
    await flush();
    expect(mockGravarFila).toHaveBeenCalledTimes(2);
    expect(mockRecordsFila.get('homya-fila-a')).toHaveLength(2);
  });

  /* IA-085 (P0 da avaliação, 12/12/2026): a resposta da 1ª vez se perdeu; o reenvio da conta paga ou do gasto não grava em dobro */
  test('reenvio de inserção pelo id vira "insere se ainda não existe"; a 1ª vez continua inserção comum', async () => {
    const q = load();
    await q.carregarFila('a');
    mockSendFila.mockResolvedValueOnce({ status: 0, error: { message: 'sem rede' } });
    q.gravarLinha('bill_payments', { id: 'p1' }, { ins: { bill_id: 'b', month: '2026-12-01', paid: true } }, 'a');
    await q.enviar();
    await q.enviar();
    const [primeira, segunda] = mockSendFila.mock.calls.map(([op]) => op);
    expect(primeira.upsert).toBeUndefined();
    expect(segunda.upsert).toEqual({ onConflict: 'id', ignoreDuplicates: true });
    expect(segunda.row).toMatchObject({ id: 'p1', paid: true });
    expect(pendentes(q).pendentes).toBe(0);
  });
  test('reenvioSemDobro só vale para inserção pelo id, nunca para função do banco nem troca de linha', () => {
    const { reenvioSemDobro } = load();
    const base = { casa: 'a', em: 'x' };
    expect(reenvioSemDobro({ ...base, t: 'expenses', m: { id: 'g' }, ins: { amount: 1 } } as Op, true)).toBe(true);
    expect(reenvioSemDobro({ ...base, t: 'expenses', m: { id: 'g' }, ins: { amount: 1 } } as Op, false)).toBe(false);
    expect(reenvioSemDobro({ ...base, t: 'expenses', m: { id: 'g' }, patch: { amount: 1 } } as Op, true)).toBe(false);
    expect(reenvioSemDobro({ ...base, t: 'expenses', m: { id: 'g' }, ins: { amount: 1 }, up: 'id' } as Op, true)).toBe(false);
    expect(reenvioSemDobro({ ...base, rpc: 'complete_task', args: {} } as Op, true)).toBe(false);
  });
});

/* F-027: dois moradores mudando a mesma coisa (P2 da avaliação crítica, 12/12/2026) */
describe('conflito entre moradores', () => {
  const { conflitou, novoVisto, semComparar, fraseDoConflito, jaTemAMudanca } = jest.requireActual('../src/dados/fila-regras');
  const tarefa = (o: Record<string, unknown> = {}) => ({ t: 'tasks', m: { id: 't1' }, casa: 'c', em, patch: { title: 'Lixo' }, visto: '2026-12-12T10:00:00.1+00:00', ...o }) as never;
  test('a mudança com visto que volta sem linha conflitou; sem visto, ou com a linha, não', () => {
    expect(conflitou(tarefa(), [])).toBe(true);
    expect(conflitou(tarefa(), [{ updated_at: 'x' }])).toBe(false);
    expect(conflitou(tarefa({ visto: undefined }), [])).toBe(false);
    expect(conflitou(tarefa({ patch: undefined, del: true }), [])).toBe(false);
    expect(conflitou({ rpc: 'x', args: {}, casa: 'c', em } as never, [])).toBe(false);
  });
  test('as próximas mudanças da mesma linha passam a comparar com o updated_at novo; as de outra linha, não', () => {
    const outra = tarefa({ m: { id: 't2' } });
    const f = novoVisto([tarefa(), outra], tarefa(), '2026-12-12T10:05:00+00:00');
    expect((f[0] as { visto: string }).visto).toBe('2026-12-12T10:05:00+00:00');
    expect((f[1] as { visto: string }).visto).toBe('2026-12-12T10:00:00.1+00:00');
  });
  test('duas mudanças da mesma linha juntas ficam com o visto da primeira', () => {
    let f = enfileirar([], tarefa());
    f = enfileirar(f, tarefa({ patch: { due_date: '2026-12-13' }, visto: '2026-12-12T11:00:00+00:00' }));
    expect(f).toHaveLength(1);
    expect((f[0] as { visto: string }).visto).toBe('2026-12-12T10:00:00.1+00:00');
  });
  test('linha nunca editada (updated_at nulo) também compara', () => {
    expect(conflitou(tarefa({ visto: null }), [])).toBe(true);
    const f = novoVisto([tarefa({ visto: null })], tarefa({ visto: null }), '2026-12-12T10:05:00+00:00');
    expect((f[0] as { visto: string }).visto).toBe('2026-12-12T10:05:00+00:00');
  });
  test('reenvio sem linha: se a linha já tem a mudança, foi a própria pessoa (número e data em outro formato contam)', () => {
    expect(jaTemAMudanca({ title: 'Lixo', amount: 10.5 }, { title: 'Lixo', amount: '10.5', updated_at: 'x' })).toBe(true);
    expect(jaTemAMudanca({ due_at: '2026-12-13T10:00:00Z' }, { due_at: '2026-12-13T10:00:00+00:00' })).toBe(true);
    expect(jaTemAMudanca({ title: 'Lixo' }, { title: 'Louça' })).toBe(false);
    expect(jaTemAMudanca({ title: 'Lixo' }, null)).toBe(false);
  });
  test('"Usar a minha" grava sem comparar, e o aviso fala simples', () => {
    const s = semComparar(Object.assign({}, tarefa() as object, { tentada: true }) as never);
    expect(s.visto).toBeUndefined();
    expect(s.tentada).toBeUndefined();
    expect(s.patch).toEqual({ title: 'Lixo' });
    expect(fraseDoConflito(tarefa())).toBe('Outra pessoa da casa mudou esta tarefa antes de você. Ficou a versão dela.');
  });
});
