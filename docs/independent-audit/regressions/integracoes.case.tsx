import { abrirCasa } from '../../../__tests__/apoio/casa-falsa';
import { useCompras } from '@/dados/compras';
import { useIdas } from '@/dados/idas';
import { useRemedios } from '@/dados/remedios';
import { lerNota, gastoDaCompraFeita, pagoNaNota, type OutroItem } from '@/dados/regras/compras';
import { errosDoRemedio, linhasDoRemedio, primeiroDia, type FormRemedio } from '@/dados/regras/remedios';
import { etapaDoJejum } from '@/dados/regras/habitos/jejum';

const day = '2026-11-23';
const treatment: FormRemedio = {
  nome: 'Teste', dose: '', modo: 'w', semana: [5], cada: 2, horarios: [{ h: '08:00', d: '' }],
  inicio: day, ate: '2026-11-25', como: '', aviso: null, soEu: true,
};

test('V09 IA-019: um gasto manual idêntico não é a origem da compra', () => {
  const item = { title: 'Arroz', list: 'Lista', price: 10 } as OutroItem;
  const common = { user_id: 'eu', title: 'Arroz', amount: 10, day };
  const manual = { ...common, id: 'manual' };
  const linked = { ...common, id: 'ligado' };
  expect(gastoDaCompraFeita(item, [{ ...manual, user_id: 'outra' }, linked], 'eu', day)?.id).toBe('ligado');
  const selected = gastoDaCompraFeita(item, [manual, linked], 'eu', day);
  console.info('V09 IA-019', { selected: selected?.id });
  expect(selected?.id).toBe('ligado');
});

test('V09 IA-022: o total mostrado e o valor registrado precisam ser conciliados', async () => {
  const lida = lerNota('352611' + '0'.repeat(14) + '65' + '0'.repeat(22))!;
  const note = { items: [{ name: 'Arroz', total: 12 }], discount: 2, paid: 11, date: day };
  const home = await abrirCasa({}, useIdas);
  try {
    expect(pagoNaNota({ ...note, paid: null })).toBe(10);
    const result = await home.fazer(() => home.c.registrarNota(note, lida));
    expect(result?.repetida).toBe(false);
    console.info('V09 IA-022', { shown: pagoNaNota(note), local: result?.ida.total });
    expect(result?.ida.total).toBe(pagoNaNota(note));
  } finally {
    await home.fechar();
  }
});

test('V09 IA-083: caracterização da compra de bolso privado em duas operações', async () => {
  const home = await abrirCasa({
    shopping_items: [{ id: 's1', title: 'Arroz', quantity: '1 kg', checked: true, price: 12, added_by: 'eu' }],
  }, useCompras);
  try {
    const purchase = await home.fazer(() => home.c.finalizar('Mercado fictício', day, 'Pessoal'));
    expect(purchase).toMatchObject({ private: true, pocket: 'Pessoal', total: 12 });
    const [first, second, ...others] = home.fila;
    expect(first).toMatchObject({ rpc: 'finish_purchase', args: { p_id: purchase?.id } });
    expect(Object.keys('args' in first ? first.args : {})).not.toContain('pocket');
    expect(second).toMatchObject({ t: 'purchases', m: { id: purchase?.id }, patch: { private: true, pocket: 'Pessoal' } });
    expect(others).toHaveLength(0);
  } finally {
    await home.fechar();
  }
});

test('V11 IA-049: inserir horário intermediário preserva o ID do horário de 20h', async () => {
  const daily: FormRemedio = { ...treatment, modo: 'd', ate: '', horarios: [{ h: '08:00', d: '' }, { h: '20:00', d: '' }] };
  const previous = linhasDoRemedio(daily, 'grupo');
  const home = await abrirCasa({
    tasks: previous.map((row, i) => ({ ...row, id: i === 0 ? 'cedo' : 'tarde', household_id: 'casa-1', created_by: 'eu', status: 'open' })),
  }, useRemedios);
  try {
    expect(home.d.tarefas.find(task => task.id === 'tarde')?.due_time).toBe('20:00');
    await home.fazer(() => home.c.salvar(home.d.tarefas, { ...daily, horarios: [...daily.horarios, { h: '14:00', d: '' }] }, 'grupo'));
    const time = home.d.tarefas.find(task => task.id === 'tarde')?.due_time;
    console.info('V11 IA-049', { time, queue: home.fila });
    expect(time).toBe('20:00');
  } finally {
    await home.fechar();
  }
});

test('V11 IA-051: vigência termina antes do primeiro dia semanal selecionado', () => {
  const first = primeiroDia(treatment);
  expect(first).toBe('2026-11-27');
  expect(linhasDoRemedio({ ...treatment, ate: first }, 'grupo')[0].due_date).toBe(first);
  const errors = errosDoRemedio(treatment);
  const rows = linhasDoRemedio(treatment, 'grupo');
  console.info('V11 IA-051', { first, errors, due: rows[0]?.due_date });
  expect(Object.keys(errors).length > 0 || rows.length === 0).toBe(true);
});

test('V11 IA-048: a regra atribui etapa pelo relógio sem sinais fisiológicos', () => {
  expect(etapaDoJejum(23).prox?.nome).toBe('Autofagia');
  expect(etapaDoJejum(24).etapa[1]).toBe('Autofagia');
});

test('IA-065: o contexto de PausarDias exclui projeto, meta, rotina e objetivos financeiros', () => {
  const { ctxDe } = require('@/dados/habitos') as typeof import('@/dados/habitos');
  const data = {
    idas: [], itensIdas: [], entradas: [], conclusoes: [], membros: [], tarefas: [],
    habitos: ['steps', 'meta', 'rotina', 'save', 'debt', 'water'].map(kind => ({ id: kind, kind })),
  } as unknown as Parameters<typeof ctxDe>[0];
  expect(ctxDe(data, 'eu', day).habitos.map(habit => habit.kind)).toEqual(['water']);
});
