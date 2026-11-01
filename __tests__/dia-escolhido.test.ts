/* Outro dia no Hoje (Gus, 01/11), o Plano sem divisão e o gasto novo num mês que passou: as regras sem tela. */
import { diaEscolhido, resumoDoDiaEscolhido, type DadosDoDia } from '../src/dados/regras/diaEscolhido';
import { comDivisao, comSemPlano, semPlano } from '../src/dados/regras/plano';
import { diaDoGastoNovo } from '../src/dados/regras/dinheiro';

const EU = 'eu',
  OUTRO = 'ma',
  HOJE = '2026-11-01';
const membros = [
  { user_id: EU, display_name: 'Gus' },
  { user_id: OUTRO, display_name: 'Marcel' },
] as DadosDoDia['membros'];
const t = (id: string, o: Record<string, unknown> = {}) =>
  ({
    id,
    title: id,
    due_date: HOJE,
    due_time: null,
    status: 'open',
    assigned_to: null,
    private: false,
    recurrence_days: null,
    ...o,
  }) as unknown as DadosDoDia['tarefas'][number];
const conta = (id: string, o: Record<string, unknown> = {}) =>
  ({
    id,
    title: id,
    amount: 100,
    due_day: 5,
    recurring: true,
    month: null,
    active: true,
    variable: false,
    private: false,
    installments: null,
    start_month: '2026-01-01',
    assigned_to: null,
    created_at: '2026-01-01T10:00:00Z',
    ...o,
  }) as unknown as DadosDoDia['contas'][number];
const at = (dia: string, h: number) => new Date(`${dia}T${String(h).padStart(2, '0')}:15:00`).toISOString();

const base = (): DadosDoDia => ({
  tarefas: [
    t('Lavar o box', { due_date: '2026-10-30' }),
    t('Do Marcel', { due_date: '2026-10-30', assigned_to: OUTRO }),
    t('Revisão do carro', { due_date: '2026-11-03', due_time: '09:00:00' }),
    t('Lixo', { recurrence_days: 2 }),
  ],
  conclusoes: [
    {
      id: 'k1',
      task_id: 'x',
      title: 'Lavar a louça',
      user_id: EU,
      completed_at: at('2026-10-30', 20),
    },
    {
      id: 'k2',
      task_id: 'y',
      title: 'Varrer',
      user_id: EU,
      completed_at: at('2026-10-30', 8),
    },
    {
      id: 'k3',
      task_id: 'z',
      title: 'Do Marcel',
      user_id: OUTRO,
      completed_at: at('2026-10-30', 9),
    },
  ],
  contas: [conta('Aluguel', { due_day: 30 }), conta('Luz', { due_day: 3, variable: true, amount: null }), conta('Do Marcel', { due_day: 3, assigned_to: OUTRO })],
  pagamentos: [
    {
      id: 'p1',
      bill_id: 'Aluguel',
      month: '2026-10-01',
      amount: 2400,
      paid: true,
      paid_by: EU,
      paid_on: '2026-10-30',
    },
  ],
  compromissos: [
    {
      id: 'e1',
      title: 'Dentista',
      on_day: '2026-11-03',
      at_time: '15:30:00',
      end_day: null,
      private: false,
      created_by: OUTRO,
    },
  ] as DadosDoDia['compromissos'],
  membros,
  habitos: [{ id: 'hw', title: 'Beber água' }],
  entradas: [
    { id: 'w1', goal_id: 'hw', user_id: EU, amount: 250, on_day: '2026-10-30' },
    { id: 'w2', goal_id: 'hw', user_id: EU, amount: 250, on_day: '2026-10-30' },
  ],
});

describe('Outro dia no Hoje', () => {
  test('dia que passou: o que você fez, em ordem, e o que ficou para fazer', () => {
    const D = diaEscolhido(base(), EU, '2026-10-30', HOJE);
    expect(D.passou).toBe(true);
    expect(D.feitos.map(f => f.titulo)).toEqual(['Varrer', 'Lavar a louça', 'Aluguel', 'Beber água']);
    expect(D.feitos.find(f => f.tipo === 'conta')?.valor).toBe(2400);
    // a do Marcel não entra; a sua que vencia no dia e continua aberta, sim
    expect(D.itens.map(i => i.titulo)).toEqual(['Lavar o box']);
    expect(resumoDoDiaEscolhido(D)).toEqual({
      titulo: '4 coisas feitas',
      linha: '1 tarefa ficou para fazer',
    });
  });
  test('dia que vem: tarefas, a próxima vez da que se repete, compromisso e as suas contas que vencem', () => {
    const D = diaEscolhido(base(), EU, '2026-11-03', HOJE);
    expect(D.passou).toBe(false);
    expect(D.itens.map(i => i.titulo).sort()).toEqual(['Dentista', 'Lixo', 'Revisão do carro']);
    expect(D.itens.find(i => i.titulo === 'Lixo')).toMatchObject({
      previsto: true,
    });
    expect(D.contas.map(c => c.titulo)).toEqual(['Luz']);
    expect(D.contas[0].valor).toBeNull();
    expect(resumoDoDiaEscolhido(D)).toEqual({
      titulo: '4 coisas para fazer',
      linha: '1 conta vence',
    });
  });
  test('dia vazio', () => {
    const vazio = {
      ...base(),
      tarefas: [],
      conclusoes: [],
      contas: [],
      pagamentos: [],
      compromissos: [],
      entradas: [],
    };
    expect(resumoDoDiaEscolhido(diaEscolhido(vazio, EU, '2026-10-29', HOJE)).titulo).toBe('Nada marcado como feito');
    expect(resumoDoDiaEscolhido(diaEscolhido(vazio, EU, '2026-11-04', HOJE)).titulo).toBe('Nada marcado ainda');
  });
});

describe('Plano do mês sem divisão', () => {
  test('ficar sem plano guarda a divisão; escolher uma divisão volta a dividir', () => {
    const p = { p: [60, 30, 10], l: { Streaming: 80 } };
    const sem = comSemPlano(p);
    expect(semPlano(sem)).toBe(true);
    expect(sem.p).toEqual([60, 30, 10]);
    expect(sem.l).toEqual({ Streaming: 80 });
    const volta = comDivisao(sem, [50, 30, 20]);
    expect(semPlano(volta)).toBe(false);
    expect(volta).toEqual({ p: [50, 30, 20], l: { Streaming: 80 } });
    expect(semPlano(null)).toBe(false);
  });
});

describe('Gasto novo em outro mês', () => {
  test('no mês que passou, começa no último dia dele; no de agora e nos que vêm, hoje', () => {
    expect(diaDoGastoNovo('2026-09-01', HOJE)).toBe('2026-09-30');
    expect(diaDoGastoNovo('2026-02-01', HOJE)).toBe('2026-02-28');
    expect(diaDoGastoNovo('2026-11-01', HOJE)).toBe(HOJE);
    expect(diaDoGastoNovo('2026-12-01', HOJE)).toBe(HOJE);
    expect(diaDoGastoNovo(undefined, HOJE)).toBe(HOJE);
  });
});
