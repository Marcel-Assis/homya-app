jest.mock('../src/dados/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() }));
/* Montar cada área e pôr em dia (Gus 25/12/2026, DEC-M-243): o pacote pronto de cada área e o que ficou velho para quem volta */
import {
  areaVazia,
  coisaVelha,
  comConta,
  comContaColada,
  comTarefa,
  contaEscrita,
  CONTAS_DO_PACOTE,
  contasQuePassaram,
  dataAoRecomecar,
  erroDaContaPronta,
  linhasDeVolta,
  listaVelha,
  nomeDosMeses,
  pedidoDeVolta,
  semVelhas,
  tarefasDoPacote,
  tarefasParadas,
  temVelha,
  totalDasContas,
  trocarBicho,
  velhaDaArea,
} from '../src/dados/regras/comecar';
import { proximaData } from '../src/dados/regras/tarefas';

/* eslint-disable @typescript-eslint/no-explicit-any */
const HOJE = '2026-12-25';
const conta = (x: any) => ({ id: 'c1', title: 'Luz', amount: 180, due_day: 10, recurring: true, active: true, start_month: '2026-09-01', created_at: '2026-09-01T10:00:00Z', ...x }) as any;
const tarefa = (x: any) => ({ id: 't1', title: 'Lavar o banheiro', status: 'open', due_date: '2026-12-01', recurrence_days: 7, opts: null, assigned_to: null, ...x }) as any;
const item = (x: any) => ({ id: 'i1', title: 'Leite', checked: false, created_at: '2026-10-20T10:00:00Z', ...x }) as any;
const vazio = { contas: [], pagamentos: [], membros: [], tarefas: [], compras: [] } as any;

test('o pacote das Finanças: o de costume marcado, o total só das marcadas, sem repetir nome', () => {
  expect(CONTAS_DO_PACOTE.filter(c => c.marcada).map(c => c.titulo)).toEqual(['Aluguel', 'Luz', 'Água', 'Internet']);
  expect(totalDasContas(CONTAS_DO_PACOTE)).toBe(1800 + 180 + 90 + 120);
  const lista = comConta(CONTAS_DO_PACOTE, contaEscrita('  luz '));
  expect(lista).toHaveLength(CONTAS_DO_PACOTE.length); // "luz" já está: não entra de novo
  expect(comConta(CONTAS_DO_PACOTE, contaEscrita('Academia')).at(-1)).toMatchObject({ titulo: 'Academia', marcada: true, dia: '10' });
  // colada da planilha: a conta do pacote fica com o valor e o dia da pessoa
  const colada = comContaColada(CONTAS_DO_PACOTE, { titulo: 'luz', valor: '250', dia: '22', varia: false, marcada: true });
  expect(colada.find(c => c.titulo === 'Luz')).toMatchObject({ valor: '250', dia: '22', varia: false, marcada: true });
  expect(colada).toHaveLength(CONTAS_DO_PACOTE.length);
  expect(erroDaContaPronta({ titulo: 'X', valor: '', dia: '10', varia: false, marcada: true })).not.toBeNull();
  expect(erroDaContaPronta({ titulo: 'X', valor: '', dia: '10', varia: true, marcada: true })).toBeNull(); // a que varia pode ficar sem valor
  expect(erroDaContaPronta({ titulo: 'X', valor: '120', dia: '40', varia: false, marcada: true })?.[0]).toBe('dia');
});

test('o pacote da Casa: o bicho troca a tarefa dele, sem repetir nome', () => {
  expect(tarefasDoPacote('nenhum').some(t => /cachorro|gato/i.test(t.titulo))).toBe(false);
  const cao = tarefasDoPacote('cachorro');
  expect(cao.some(t => t.titulo === 'Passear com o cachorro')).toBe(true);
  const gato = trocarBicho(cao, 'cachorro', 'gato');
  expect(gato.some(t => t.titulo === 'Passear com o cachorro')).toBe(false);
  expect(gato.some(t => t.titulo === 'Limpar a caixa do gato')).toBe(true);
  expect(comTarefa(cao, { ...cao[0], id: 'x' })).toHaveLength(cao.length);
});

test('a área vazia abre a folha de montar uma vez', () => {
  expect(areaVazia('casa', { ...vazio, idas: [] })).toBe(true);
  expect(areaVazia('financas', { ...vazio, idas: [], contas: [conta({})] })).toBe(false);
  expect(areaVazia('compras', { ...vazio, idas: [{ id: 'ida' }] })).toBe(false);
});

test('as contas que passaram: só os meses de antes, sem pagas, deixadas, de outra pessoa ou de antes de existir', () => {
  const pg = [
    { bill_id: 'c1', month: '2026-09-01', paid: true, amount: 180 },
    { bill_id: 'c1', month: '2026-10-01', paid: false, left_unpaid: true },
  ];
  const r = contasQuePassaram({ contas: [conta({})], pagamentos: pg as any, membros: [] }, 'eu', HOJE);
  expect(r).toHaveLength(1);
  expect(r[0].meses).toEqual(['2026-11-01']); // setembro paga, outubro deixada, dezembro é o mês de agora
  expect(r[0].valor).toBe(180);
  expect(nomeDosMeses(['2026-10-01', '2026-11-01'])).toBe('outubro e novembro');
  // outra pessoa da casa paga: não é minha
  expect(contasQuePassaram({ contas: [conta({ assigned_to: 'leo' })], pagamentos: [], membros: [{ user_id: 'leo' }] as any }, 'eu', HOJE)).toEqual([]);
  // criada em dezembro: nada passou
  expect(contasQuePassaram({ contas: [conta({ start_month: '2026-12-01', created_at: '2026-12-20T00:00:00Z' })], pagamentos: [], membros: [] }, 'eu', HOJE)).toEqual([]);
});

test('as tarefas paradas: abertas, com 7 dias ou mais de atraso, minhas ou sem dono', () => {
  const ts = [tarefa({}), tarefa({ id: 't2', due_date: '2026-12-22' }), tarefa({ id: 't3', status: 'done' }), tarefa({ id: 't4', assigned_to: 'leo' })];
  expect(tarefasParadas(ts, HOJE, 'eu', [{ user_id: 'leo' }]).map(t => t.id)).toEqual(['t1']);
});

test('a tarefa que recomeça: a que repete vai para a próxima vez a partir de hoje; a de uma vez vem para hoje', () => {
  expect(dataAoRecomecar(tarefa({ recurrence_days: null }), HOJE, proximaData)).toBe(HOJE);
  const d = dataAoRecomecar(tarefa({}), HOJE, proximaData);
  expect(d >= HOJE).toBe(true);
  expect(d <= '2027-01-01').toBe(true);
});

test('a lista esquecida: com um item de 30 dias ou mais, a lista toda entra; o desde é o mais antigo', () => {
  expect(listaVelha([item({ created_at: '2026-12-20T00:00:00Z' })], HOJE).velhos).toEqual([]);
  const l = listaVelha([item({}), item({ id: 'i2', created_at: '2026-12-20T00:00:00Z' }), item({ id: 'i3', checked: true })], HOJE);
  expect(l.velhos.map(i => i.id)).toEqual(['i1', 'i2']);
  expect(l.desde).toBe('2026-10-20');
});

test('o cartão de volta: uma linha por área, o pedido para a Mya e o Hoje sem o que ficou velho', () => {
  const v = coisaVelha({ contas: [conta({})], pagamentos: [], membros: [], tarefas: [tarefa({})], compras: [item({})] } as any, 'eu', HOJE);
  expect(temVelha(v)).toBe(true);
  expect(velhaDaArea(v, 'casa')).toBe(true);
  expect(linhasDeVolta(v)).toEqual([
    ['financas', '1 conta que passou'],
    ['casa', '1 tarefa parada'],
    ['compras', 'lista de outubro'],
  ]);
  const p = pedidoDeVolta('agora moro com o Léo e não tenho mais o gato', 40, v);
  expect(p).toMatch(/^Fiquei 40 dias sem abrir/);
  expect(p).toContain('moro com o Léo');
  expect(p).toContain('cartão só');
  expect(p).toContain('Chamar quem mora comigo'); // convite fica fora da Mya (DEC-M-202)
  expect(pedidoDeVolta('x', 3, v)).not.toMatch(/Fiquei/);
  expect(pedidoDeVolta('a'.repeat(3000), null, v).length).toBeLessThanOrEqual(1900);
  const itens = [
    { tipo: 'conta', mes: '2026-11-01', c: { id: 'c1' } },
    { tipo: 'conta', mes: '2026-12-01', c: { id: 'c1' } },
    { tipo: 'tarefa', t: { id: 't1' } },
    { tipo: 'tarefa', t: { id: 'outra' } },
    { tipo: 'atrasadas' },
  ];
  expect(semVelhas(itens, v, HOJE)).toEqual([itens[1], itens[3]]);
  expect(temVelha(coisaVelha(vazio, 'eu', HOJE))).toBe(false);
});

test('o cartão em pacote da Mya em grupos: Criar, Mudar e Tirar só com tipos diferentes; o valor de antes da conta', () => {
  const { gruposDoPacote, grupoDoBloco, valorDeAntes } = jest.requireActual('../src/dados/chatH2');
  expect(['criar_tarefa', 'salvar_pet', 'criar_cuidado_do_pet', 'adicionar_compras'].map(grupoDoBloco)).toEqual(['criar', 'criar', 'criar', 'criar']);
  expect(['editar_conta', 'pagar_conta', 'editar_tarefa', 'adiar_tarefa'].map(grupoDoBloco)).toEqual(['mudar', 'mudar', 'mudar', 'mudar']);
  expect(['apagar_conta', 'tirar_da_lista', 'apagar_tarefa'].map(grupoDoBloco)).toEqual(['tirar', 'tirar', 'tirar']);
  expect(gruposDoPacote([{ bloco: 'criar_tarefa' }, { bloco: 'criar_tarefa' }])).toBeNull();
  const g = gruposDoPacote([{ bloco: 'apagar_conta' }, { bloco: 'criar_tarefa' }, { bloco: 'editar_conta' }]);
  expect(g.map(([k, l]: [string, unknown[]]) => [k, l.length])).toEqual([['criar', 1], ['mudar', 1], ['tirar', 1]]);
  const contas = [{ id: 'c1', amount: 1800 }];
  expect(valorDeAntes({ bloco: 'editar_conta', args: { conta_id: 'c1', valor: 2100 } }, contas)).toBe(1800);
  expect(valorDeAntes({ bloco: 'editar_conta', args: { conta_id: 'c1', valor: 1800 } }, contas)).toBeNull();
  expect(valorDeAntes({ bloco: 'editar_conta', args: { conta_id: 'c1', titulo: 'Casa' } }, contas)).toBeNull();
});
