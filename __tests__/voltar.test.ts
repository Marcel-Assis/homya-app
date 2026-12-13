import { contaDaPessoa, diaPassado, evolucao, hojeContraSemanaPassada, linhaDasNovidades, mostrarFechar, novidadesDaCasa, rotuloDoFechado, sobrouDoDia } from '../src/dados/regras/voltar';
import { destinoDoAviso } from '../src/dados/regras/avisos';

const membros = [
  { user_id: 'eu', display_name: 'Gus Silva', avatar: null },
  { user_id: 'ana', display_name: 'Ana', avatar: null },
  { user_id: 'leo', display_name: 'Léo', avatar: null },
];
const conta = (id: string, x: Record<string, unknown> = {}) =>
  ({ id, household_id: 'h', title: id === 'luz' ? 'Luz' : 'Internet', amount: 100, due_day: 10, private: false, assigned_to: null, created_by: 'ana', recurring: true, active: true, ...x }) as never;
const base = {
  eu: 'eu', membros, desde: '2026-12-11T20:00:00Z', modo: 'meu' as const, tarefas: [] as never[], conclusoes: [] as never[], idas: [] as never[], itensIdas: [] as never[],
  contas: [conta('luz', { assigned_to: 'eu' }), conta('net', { assigned_to: 'leo' })],
  pagamentos: [
    { id: 'p1', bill_id: 'luz', month: '2026-12-01', amount: 182, paid: true, paid_by: 'ana', paid_on: '2026-12-11', created_at: '2026-12-11T21:00:00Z' },
    { id: 'p2', bill_id: 'net', month: '2026-12-01', amount: 99, paid: true, paid_by: 'leo', paid_on: '2026-12-11', created_at: '2026-12-11T22:00:00Z' },
  ] as never[],
};

describe('a casa se mexendo (DEC-M-127)', () => {
  it('com "meu", só a conta que é da pessoa; com "tudo", todas; com "nada", nenhuma', () => {
    expect(novidadesDaCasa(base).map(n => n.texto)).toEqual(['Ana pagou Luz']);
    expect(novidadesDaCasa({ ...base, modo: 'tudo' }).map(n => n.texto)).toEqual(['Léo pagou Internet', 'Ana pagou Luz']);
    expect(novidadesDaCasa({ ...base, modo: 'nada' })).toEqual([]);
  });
  it('a compra com o item que a pessoa pôs na lista e a tarefa dela', () => {
    const n = novidadesDaCasa({
      ...base,
      pagamentos: [],
      idas: [{ id: 'c1', purchased_on: '2026-12-12', store: null, total: 10, item_count: 2, priced_count: 0, created_by: 'leo', created_at: '2026-12-12T08:00:00Z' }] as never[],
      itensIdas: [{ id: 'i1', purchase_id: 'c1', title: 'Leite', quantity: null, price: null, added_by: 'eu' }] as never[],
      tarefas: [{ id: 't1', title: 'Louça', assigned_to: 'eu', created_by: 'ana' }, { id: 't2', title: 'Lixo', assigned_to: 'ana', created_by: 'ana' }] as never[],
      conclusoes: [
        { id: 'f1', task_id: 't1', title: 'Lavar a louça', user_id: 'ana', completed_at: '2026-12-12T09:00:00Z' },
        { id: 'f2', task_id: 't2', title: 'Lixo', user_id: 'ana', completed_at: '2026-12-12T09:30:00Z' },
        { id: 'f3', task_id: 't1', title: 'Lavar a louça', user_id: 'eu', completed_at: '2026-12-12T10:00:00Z' },
      ] as never[],
    });
    expect(n.map(x => x.texto)).toEqual(['Ana fez: Lavar a louça', 'Léo comprou leite']);
    const l = linhaDasNovidades(n, base.desde, '2026-12-12')!;
    expect(l.titulo).toBe('Ana fez: Lavar a louça e Léo comprou leite');
    expect(l.detalhe).toBe('Desde ontem na casa');
  });
  it('a conta que tem a ver com a pessoa segue a regra dos avisos', () => {
    expect(contaDaPessoa({ private: false, created_by: 'ana', assigned_to: 'leo', remind_also: ['eu'] }, 'eu', membros)).toBe(true);
    expect(contaDaPessoa({ private: false, created_by: 'ana', assigned_to: 'leo', remind_also: null }, 'eu', membros)).toBe(false);
    expect(contaDaPessoa({ private: false, created_by: 'ana', assigned_to: 'saiu', remind_also: null }, 'eu', membros)).toBe(true);
  });
});

describe('fechar o dia (DEC-M-128)', () => {
  it('o botão só depois das 20h, com algo sobrando e sem fechar', () => {
    expect(mostrarFechar(19 * 60 + 59, 2, false)).toBe(false);
    expect(mostrarFechar(20 * 60, 2, false)).toBe(true);
    expect(mostrarFechar(21 * 60, 0, false)).toBe(false);
    expect(mostrarFechar(21 * 60, 2, true)).toBe(false);
  });
  it('o que sobra: o que se marca (o compromisso e o hábito não entram)', () => {
    const it = (tipo: string, x = {}) => ({ tipo, id: tipo, titulo: tipo, detalhe: [], estado: 'normal', hora: null, ...x }) as never;
    expect(sobrouDoDia([it('tarefa'), it('compromisso'), it('habito'), it('conta'), it('bloco', { dentro: [] })]).map((i: { tipo: string }) => i.tipo)).toEqual(['tarefa', 'conta']);
    expect(rotuloDoFechado(6, 1)).toBe('6 feitas · 1 amanhã');
    expect(rotuloDoFechado(1, 0)).toBe('1 feita');
  });
  it('o aviso da noite abre a folha no Hoje', () => {
    expect(destinoDoAviso('./?aba=hoje&fechar=1', '7').rota).toBe('/?fechar=7');
  });
});

describe('sua evolução: você contra você mesmo (DEC-M-126)', () => {
  const hoje = '2026-12-12'; // sábado
  it('hoje contra o mesmo dia da semana passada; pior fica quieto', () => {
    const c = (dia: string, u = 'eu') => ({ id: dia + Math.random(), task_id: null, title: 'x', user_id: u, completed_at: `${dia}T15:00:00` });
    expect(diaPassado(hoje)).toBe('no sábado passado');
    expect(diaPassado('2026-12-14')).toBe('na segunda passada');
    expect(hojeContraSemanaPassada([c(hoje), c(hoje), c(hoje), c('2026-12-05')], 'eu', hoje)).toBe('2 a mais que no sábado passado.');
    expect(hojeContraSemanaPassada([c(hoje), c('2026-12-05')], 'eu', hoje)).toBe('O mesmo que no sábado passado.');
    expect(hojeContraSemanaPassada([c(hoje), c('2026-12-05'), c('2026-12-05')], 'eu', hoje)).toBeNull();
    expect(hojeContraSemanaPassada([c(hoje, 'ana'), c(hoje, 'ana')], 'eu', hoje)).toBeNull(); // a dos outros não conta
  });
  it('água em %, contas em dia e só o que melhorou', () => {
    const agua = { id: 'g', kind: 'water', title: 'Água', unit: 'ml', created_by: 'eu', status: 'active' } as never;
    const e = (dia: string, ml: number) => ({ id: dia + ml, goal_id: 'g', user_id: 'eu', amount: ml, note: null, on_day: dia, created_at: dia });
    const contas = [conta('luz')];
    const pg = (mes: string, pagoEm: string) => ({ id: mes, bill_id: 'luz', month: mes, amount: 1, paid: true, paid_by: 'eu', paid_on: pagoEm });
    const r = evolucao({
      eu: 'eu', hoje, conclusoes: [], habitos: [agua], contas,
      entradas: [e('2026-12-08', 2240), e('2026-12-01', 2000)],
      pagamentos: [pg('2026-11-01', '2026-11-09'), pg('2026-10-01', '2026-10-10'), pg('2026-09-01', '2026-09-20')] as never[],
    });
    expect(r.find(x => x.id === 'agua')?.frase).toBe('12% mais água que na semana passada.');
    expect(r.find(x => x.id === 'contas')?.detalhe).toBe('há 2 meses seguidos');
    const pior = evolucao({ eu: 'eu', hoje, conclusoes: [], habitos: [agua], contas, entradas: [e('2026-12-08', 1000), e('2026-12-01', 2000)], pagamentos: [] });
    expect(pior).toEqual([]);
  });
});
