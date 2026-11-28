/* As ligações entre as áreas (o plano da reconstrução, "Mapa de telas e funções"): o que se faz numa área aparece nas outras.
   Cada teste abre uma casa de mentira com o DadosProvider de verdade (__tests__/apoio/casa-falsa.tsx), faz o que a pessoa faz,
   confere o que vai para o banco e o que cada área mostra na hora e depois de reler do banco. Hoje é quarta, 21/10/2026. */
import { abrirCasa, tabelasDa, type Banco } from './apoio/casa-falsa';
import { useCompras } from '../src/dados/compras';
import { useRemedios } from '../src/dados/remedios';
import { formDoRemedio } from '../src/dados/regras/remedios';
import { useNotas } from '../src/dados/notas';
import { useDados } from '../src/dados/dados';
import { paraDinheiro, useDinheiro } from '../src/dados/dinheiro';
import { ctxDe, useCtxHabitos, useHabitos } from '../src/dados/habitos';
import { carroNoHoje, habitosNoHoje } from '../src/dados/regras/hoje-mais';
import { useJogo } from '../src/dados/pontos';
import { ctxCasaDe } from '../src/dados/casa';
import { semana, metaAutomatica, inicioDaSemana } from '../src/dados/regras/casa';
import { lerTexto } from '../src/dados/regras/anotar';
import { produtos, sobraDaVerba } from '../src/dados/regras/compras';
import { mesDinheiro } from '../src/dados/regras/dinheiro';
import { carroDe, preco } from '../src/dados/regras/carro';
import { montarHoje } from '../src/dados/regras/hoje';
import { precoDoAlimento, type Alimento } from '../src/dados/regras/habitos/dieta';
import { notasDoHoje, type Nota } from '../src/dados/regras/notas';
import { somarDias } from '../src/lib/datas';

const H = '2026-10-21';
jest.useFakeTimers({
  now: new Date(`${H}T12:00:00`),
  doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask'],
});

const EU = 'eu',
  JANE = 'jane',
  CASA = 'casa-1';
const base = (): Banco => ({
  members: [
    { user_id: EU, household_id: CASA, display_name: 'Gus', avatar: null, role: 'admin', created_at: '2026-01-01T10:00:00Z' },
    { user_id: JANE, household_id: CASA, display_name: 'Jane', avatar: null, role: 'admin', created_at: '2026-01-02T10:00:00Z' },
  ],
  households: [{ id: CASA, name: 'Casa', goal_mode: 'auto', market_budget: 500, market_budget_period: 'month' }],
});

/* ---------- 1. O Anotar separa e grava cada parte no lugar dela ---------- */
describe('1. Anotar: cada parte vai para a área dela', () => {
  test('"leite, luz 150 dia 30, lixo amanhã, dentista sexta 15h" vira compra, conta, tarefa e compromisso', async () => {
    const casa = await abrirCasa(base());
    const ps = lerTexto('leite, luz 150 dia 30, lixo amanhã, dentista sexta 15h', { lista: [], frequentes: [] }, H);
    expect(ps.map(p => p.tipo)).toEqual(['compra', 'conta', 'tarefa', 'compromisso']);
    const r = await casa.fazer(() => casa.c.anotar(ps));
    expect(r.n).toBe(4);
    expect(tabelasDa(casa.fila)).toEqual(['shopping_items', 'bills', 'tasks', 'events']);

    await casa.enviar(); // a fila chegou ao banco e o app releu: tudo continua onde estava
    const d = casa.d;
    // Compras: o leite está na lista
    expect(d.compras.map(i => i.title)).toEqual(['Leite']);
    // Dinheiro: a luz está nas contas do mês, com o valor
    const M = mesDinheiro(paraDinheiro(d, null), '2026-10-01', EU, H);
    expect(M.lista.map(c => c.title)).toEqual(['Luz']);
    expect(M.contas).toBe(150);
    // Hoje: amanhã, a tarefa; na sexta, o compromisso (e a tarefa, que venceu); no dia 30, a conta
    const dia = (k: string) => montarHoje(d, EU, k, 600).itens.map(i => [i.tipo, i.titulo]);
    expect(dia('2026-10-22')).toEqual([['tarefa', 'Lixo']]);
    expect(dia('2026-10-23')).toEqual([['tarefa', 'Lixo'], ['compromisso', 'Dentista']]);
    expect(dia('2026-10-30')).toContainEqual(['conta', 'Luz']);
    // Casa: a tarefa entra na meta automática da semana
    expect(metaAutomatica(ctxCasaDe(d, EU, H), inicioDaSemana(H))).toBe(20);
    await casa.fechar();
  });

  test('o que já está na lista ou em Dinheiro não entra de novo, e o Desfazer apaga tudo antes de chegar ao banco', async () => {
    const b = base();
    b.shopping_items = [{ id: 's1', title: 'Leite', quantity: null, checked: false, added_by: EU, created_at: '2026-10-20T10:00:00Z' }];
    const casa = await abrirCasa(b);
    const ps = lerTexto('leite, pão, lixo amanhã', { lista: casa.d.compras.map(i => i.title), frequentes: [] }, H);
    const r = await casa.fazer(() => casa.c.anotar(ps));
    expect(r.n).toBe(2);
    expect(casa.d.compras.map(i => i.title)).toEqual(['Leite', 'Pão']);
    await casa.fazer(() => r.desfazer());
    expect(casa.fila).toEqual([]); // criada e apagada na fila: o banco nem fica sabendo
    expect(casa.d.compras.map(i => i.title)).toEqual(['Leite']);
    expect(casa.d.tarefas).toEqual([]);
    await casa.fechar();
  });

  test('"almoço 35 ontem" vira gasto do dia a dia em Dinheiro, e "gasolina 200" vira abastecimento do carro', async () => {
    const b = base();
    b.cars = [{ id: 'car1', name: 'Gol', active: true, private: false, kind: 'car', created_by: EU }];
    b.fuel_logs = [{ id: 'f0', car_id: 'car1', on_day: '2026-10-01', amount: 250, km: null, paid_by: EU, created_by: EU, fuel: 'g', price: 6.25, full_tank: true }];
    const casa = await abrirCasa(b);
    const c = carroDe(casa.d.carros)!;
    const ctx = { lista: [], frequentes: [], carro: { combustivel: 'g', preco: (f: string) => preco(c, casa.d.abastecimentos, f) } };
    const ps = lerTexto('almoço 35 ontem, gasolina 200', ctx, H);
    expect(ps.map(p => p.tipo)).toEqual(['gasto', 'abastecer']);
    await casa.fazer(() => casa.c.anotar(ps));
    expect(tabelasDa(casa.fila)).toEqual(['expenses', 'fuel_logs']);
    await casa.enviar();
    const M = mesDinheiro(paraDinheiro(casa.d, null), '2026-10-01', EU, H);
    expect(M.gs.map(g => [g.title, g.amount, g.day, g.category])).toEqual([['Almoço', 35, '2026-10-20', '🍽️ Comer fora']]);
    expect(M.gastos).toBe(35);
    expect(casa.d.abastecimentos.at(-1)).toMatchObject({ car_id: 'car1', fuel: 'g', amount: 200, price: 6.25, on_day: H, paid_by: EU });
    expect(M.carro).toBe(450); // o de 01/10 e o de hoje
    await casa.fechar();
  });
});

/* ---------- 2. O Agora junta o que vence hoje de todas as áreas ---------- */
describe('2. Agora: o que vence hoje, de todas as áreas', () => {
  test('tarefa, conta e compromisso de hoje entram na mesma lista, na ordem do Hoje', async () => {
    const b = base();
    b.tasks = [
      { id: 't1', title: 'Lavar a louça', due_date: H, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, points: 10 },
      { id: 't2', title: 'Regar as plantas', due_date: '2026-10-19', due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, points: 10 },
      { id: 't3', title: 'Da Jane', due_date: H, due_time: null, status: 'open', assigned_to: JANE, private: false, recurrence_days: null, points: 10 },
    ];
    b.bills = [{ id: 'b1', title: 'Internet', amount: 120, due_day: 21, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-01-01', assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-01-01T10:00:00Z' }];
    b.events = [{ id: 'e1', title: 'Dentista', on_day: H, at_time: '15:00', end_day: null, private: false, created_by: JANE, yearly: false }];
    const casa = await abrirCasa(b);
    const h = montarHoje(casa.d, EU, H, 600);
    expect(h.itens.map(i => [i.tipo, i.titulo])).toEqual([
      ['tarefa', 'Regar as plantas'], // venceu
      ['compromisso', 'Dentista'], // tem hora
      ['conta', 'Internet'],
      ['tarefa', 'Lavar a louça'],
    ]);
    expect(h.agora?.titulo).toBe('Regar as plantas');
    await casa.fechar();
  });

  test('pagar a conta no Hoje tira a conta do Hoje e marca paga em Dinheiro', async () => {
    const b = base();
    b.bills = [{ id: 'b1', title: 'Internet', amount: 120, due_day: 21, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-01-01', assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-01-01T10:00:00Z' }];
    const casa = await abrirCasa(b);
    const conta = montarHoje(casa.d, EU, H, 600).itens.find(i => i.tipo === 'conta')!;
    if (conta.tipo !== 'conta') throw new Error();
    await casa.fazer(() => casa.c.pagar(conta));
    await casa.enviar();
    expect(montarHoje(casa.d, EU, H, 600).itens).toEqual([]);
    expect(mesDinheiro(paraDinheiro(casa.d, null), '2026-10-01', EU, H).pago).toBe(120);
    await casa.fechar();
  });

  test('o hábito do dia e o gasto do carro vencido entram no Hoje; o hábito sai quando é feito, e o da tarefa já no Hoje não repete', async () => {
    const b = base();
    const hab = (o: Record<string, unknown>) => ({
      emoji: null, kind: 'habit', target: 1, start_value: null, unit: null, period: 'day', due: null, private: false, contrib: null, contributors: null, bill_id: null,
      task_title: null, steps: null, status: 'active', done_at: null, created_by: EU, created_at: '2026-10-01T10:00:00Z', sleep: null, cfg: null, ...o,
    });
    b.goals = [hab({ id: 'g1', title: 'Meditar', target: 5, period: 'week' }), hab({ id: 'g2', title: 'Correr', cfg: { mk: ['Correr'] } })];
    b.tasks = [{ id: 't1', title: 'Correr', due_date: H, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: 1, points: 10, created_by: EU }];
    b.cars = [{ id: 'car1', name: 'Gol', active: true, private: false, kind: 'car', created_by: EU }];
    b.car_items = [{ id: 'ci1', car_id: 'car1', title: 'Troca de óleo', active: true, every_months: 6, every_km: null, warn_days: 7, hist: [{ d: '2026-04-10', v: 280 }] }];
    const casa = await abrirCasa(b, useHoje);
    const linhas = () => casa.c.hoje!.itens.map(i => [i.tipo, i.titulo, i.estado]);
    expect(linhas()).toEqual([
      ['carro', 'Troca de óleo', 'atrasado'], // venceu em 10/10
      ['tarefa', 'Correr', 'normal'],
      ['habito', 'Meditar', 'normal'], // a corrida já está no Hoje pela tarefa
    ]);
    expect(habitosNoHoje(casa.c.ctx!, []).map(i => i.titulo)).toEqual(['Meditar', 'Correr']); // sem a tarefa, a corrida teria a linha dela
    expect(casa.c.hoje!.agora?.titulo).toBe('Correr'); // o "Agora" é o que se resolve num toque
    // fiz hoje: o hábito sai do Hoje
    await casa.fazer(() => casa.c.marcar(casa.c.ctx!.habitos.find(g => g.id === 'g1')!));
    expect(linhas().map(l => l[1])).toEqual(['Troca de óleo', 'Correr']);
    // a troca de óleo feita hoje: sai também
    await casa.fazer(() => casa.c.carroFeito(casa.d.itensCarro[0], 290, H, null));
    expect(linhas().map(l => l[1])).toEqual(['Correr']);
    await casa.fechar();
  });
});

/* o Hoje como a tela monta: as tarefas, contas e compromissos, mais o carro e os hábitos (src/app/(abas)/index.tsx) */
function useHoje() {
  const { dados, eu } = useDados();
  const ctx = useCtxHabitos();
  const { marcar } = useHabitos();
  const { carroFeito } = useDinheiro();
  const hoje = eu
    ? montarHoje(dados, eu, H, 600, {
        carro: carroNoHoje(dados.carros, dados.abastecimentos, dados.itensCarro, dados.membros, eu, H),
        habitos: ctx ? habitosNoHoje(ctx, dados.tarefas.filter(t => t.status === 'open' && t.due_date <= H)) : [],
      })
    : null;
  return { hoje, ctx, marcar, carroFeito };
}

/* ---------- 3. O que se compra no Modo mercado vira gasto, Preços e a verba da Dieta ---------- */
/* o que finish_purchase faz no banco (casa-em-dia, v117) e o gatilho da v31 ("Ida ao mercado" dá 10 pts + 1 por preço, até 20) */
const finishPurchase = (a: Record<string, any>, b: Banco, eu: string) => {
  const itens = a.p_items as Record<string, any>[];
  const comPreco = itens.filter(i => i.price != null);
  const total = Math.round(comPreco.reduce((s, i) => s + Number(i.price), 0) * 100) / 100;
  (b.purchases ??= []).push({ id: a.p_id, household_id: CASA, purchased_on: a.p_date, store: a.p_store, total, item_count: itens.length, priced_count: comPreco.length, created_by: eu, created_at: new Date().toISOString() });
  (b.purchase_items ??= []).push(...itens.map(i => ({ id: i.pid, purchase_id: a.p_id, title: i.title, quantity: i.quantity, price: i.price, brand: i.brand })));
  const sids = new Set(itens.map(i => i.sid));
  b.shopping_items = (b.shopping_items ?? []).filter(s => !sids.has(s.id));
  (b.completions ??= []).push({ id: `c-${a.p_id}`, task_id: null, title: 'Ida ao mercado', user_id: eu, completed_at: new Date().toISOString(), points: 10 + Math.min(10, comPreco.length), on_time: true, private: false });
};

describe('3. Modo mercado: a compra vira gasto, Preços e a verba da Dieta', () => {
  const comCarrinho = () => {
    const b = base();
    b.shopping_items = [
      { id: 's1', title: 'Leite', quantity: '2 L', checked: true, price: 11.8, added_by: EU, created_at: '2026-10-20T10:00:00Z' },
      { id: 's2', title: 'Arroz', quantity: '5 kg', checked: true, price: 28.9, added_by: JANE, created_at: '2026-10-20T10:00:00Z' },
      { id: 's3', title: 'Café', quantity: null, checked: false, added_by: EU, created_at: '2026-10-20T10:00:00Z' },
    ];
    return b;
  };

  test('finalizar grava pela função do banco e a compra aparece em Dinheiro, Preços, verba e Dieta', async () => {
    const casa = await abrirCasa(comCarrinho(), useCompras, { finish_purchase: finishPurchase });
    const ida = await casa.fazer(() => casa.c.finalizar('Mercado do bairro'));
    expect(ida).toMatchObject({ total: 40.7, item_count: 2, priced_count: 2 });
    expect(tabelasDa(casa.fila)).toEqual(['rpc:finish_purchase']);
    expect(casa.fila[0]).toMatchObject({ args: { p_store: 'Mercado do bairro', p_date: H } });

    const confere = () => {
      const d = casa.d;
      // Compras: o carrinho saiu da lista; o que ficou de fora continua
      expect(d.compras.map(i => i.title)).toEqual(['Café']);
      // Dinheiro: o mercado do mês e o tipo Mercado
      const M = mesDinheiro(paraDinheiro(d, null), '2026-10-01', EU, H);
      expect(M.mercado).toBe(40.7);
      expect(M.tipos.Mercado).toBe(40.7);
      // a verba do mês: 500 − 40,70
      expect(sobraDaVerba(d.mercado, 0, d.idas, H)).toMatchObject({ sobra: 459.3 });
      // Preços: o leite com o preço pago
      expect(produtos(d.itensIdas, d.idas, 'leite')[0]).toMatchObject({ menor: 11.8 });
      // Dieta: o preço do leite das compras da casa
      const leite: Alimento = { n: 'Leite', u: 'ml', q: 200 } as Alimento;
      expect(precoDoAlimento(leite, ctxDe(d, EU, H).precos ?? [])).toMatchObject({ src: 'hist' });
    };
    confere(); // na hora, sem internet
    await casa.enviar();
    confere(); // depois de reler do banco
    // e a ida ao mercado conta pontos para a casa
    expect(semana(ctxCasaDe(casa.d, EU, H), inicioDaSemana(H), somarDias(inicioDaSemana(H), 7)).total).toBe(12);
    await casa.fechar();
  });
});

describe('3b. Lista colada do WhatsApp: cada linha vira um item de Compras', () => {
  test('o que já está na lista e o riscado ficam de fora; vai para o banco, e o Desfazer tira tudo', async () => {
    const b = base();
    b.shopping_items = [{ id: 's1', title: 'Leite', quantity: null, checked: false, added_by: EU, created_at: '2026-10-20T10:00:00Z' }];
    const casa = await abrirCasa(b, useCompras);
    const zap = '*Mercado*\n• Arroz (5 kg)\n• leite\n✅ Café\n2 kg de batata';
    const r = await casa.fazer(() => casa.c.anotarColada(zap));
    expect(r).toMatchObject({ titulos: ['Arroz', 'Batata'], fora: 2 });
    expect(tabelasDa(casa.fila)).toEqual(['shopping_items']);
    expect(casa.fila).toHaveLength(2);
    await casa.enviar(); // e continua igual depois de reler do banco
    expect(casa.d.compras.map(i => [i.title, i.quantity])).toEqual([['Leite', null], ['Arroz', '5 kg'], ['Batata', '2 kg']]);
    await casa.fazer(() => r!.desfazer());
    await casa.enviar();
    expect(casa.d.compras.map(i => i.title)).toEqual(['Leite']);
    expect(await casa.fazer(() => casa.c.anotarColada('Feijão'))).toBeNull(); // uma linha só é um item, pelo caminho de sempre
    await casa.fechar();
  });
});

/* ---------- 4. A tarefa feita dá pontos na Casa; o que é só meu não conta ---------- */
/* o que complete_task faz no banco: marca feita e grava a conclusão com os pontos, 10 mais 5 no prazo (v153; sem repetir: a próxima não importa aqui) */
const completeTask = (a: Record<string, any>, b: Banco, eu: string) => {
  const t = b.tasks.find(x => x.id === a.p_task_id)!;
  Object.assign(t, { status: 'done', completed_by: eu, completed_at: a.p_done_at });
  (b.completions ??= []).push({ id: `c-${t.id}`, task_id: t.id, title: t.title, user_id: eu, completed_at: a.p_done_at, points: 10 + (a.p_today <= t.due_date ? 5 : 0), on_time: t.due_date >= a.p_today, private: !!t.private });
};

describe('4. Pontos: a tarefa feita conta na Casa', () => {
  const comTarefas = () => {
    const b = base();
    const t = (id: string, title: string, priv = false) => ({
      id, title, due_date: H, due_time: null, status: 'open', assigned_to: null, private: priv, recurrence_days: null, points: 10, created_by: EU, created_at: '2026-10-20T10:00:00Z',
    });
    b.tasks = [t('t1', 'Lavar a louça'), t('t2', 'Ler 10 páginas', true)];
    return b;
  };
  const ws = inicioDaSemana(H), we = somarDias(ws, 7);

  test('concluir dá 15 pts no prazo na semana da casa, na hora e depois do banco; a "só eu" não conta', async () => {
    const casa = await abrirCasa(comTarefas(), () => ({}), { complete_task: completeTask });
    const [louca, ler] = casa.d.tarefas;
    await casa.fazer(() => casa.c.concluir(louca));
    await casa.fazer(() => casa.c.concluir(ler));
    expect(tabelasDa(casa.fila)).toEqual(['rpc:complete_task']);
    const placar = () => {
      const s = semana(ctxCasaDe(casa.d, EU, H), ws, we);
      return { total: s.total, eu: s.por.find(r => r.m.user_id === EU)!.p, n: s.lista.length };
    };
    expect(placar()).toEqual({ total: 15, eu: 15, n: 1 });
    expect(montarHoje(casa.d, EU, H, 600).feitas.map(c => c.title).sort()).toEqual(['Lavar a louça', 'Ler 10 páginas']);
    await casa.enviar();
    expect(placar()).toEqual({ total: 15, eu: 15, n: 1 });
    await casa.fechar();
  });

  test('Desfazer antes de enviar tira os pontos e o banco nem fica sabendo', async () => {
    const casa = await abrirCasa(comTarefas(), () => ({}), { complete_task: completeTask });
    const desfazer = await casa.fazer(() => casa.c.concluir(casa.d.tarefas[0]));
    await casa.fazer(() => desfazer());
    expect(casa.fila).toEqual([]);
    expect(semana(ctxCasaDe(casa.d, EU, H), ws, we).total).toBe(0);
    await casa.fechar();
  });

  test('com "Pontos e ranking" desligado, a Casa esconde o placar', async () => {
    const casa = await abrirCasa(comTarefas(), useJogo);
    expect(casa.c.jogo).toBe(true);
    await casa.fazer(() => casa.c.mudar(d => ({ ...d, perfil: { ...d.perfil, ocultos: ['game'] } })));
    expect(casa.c.jogo).toBe(false);
    expect(casa.c.liga).toBe(false);
    await casa.fechar();
  });
});

/* ---------- 5. A anotação vira tarefa; a tarefa tem passos ligados a uma compra ou conta ---------- */
describe('5. Anotação vira tarefa', () => {
  const nota = (o: Partial<Nota>): Nota =>
    ({
      id: 'n1', household_id: CASA, user_id: EU, body: 'Arrumar o quarto\nantes da visita', folder: null, private: false, pinned: false, archived: false,
      remind_at: null, reminded_at: null, due_on: '2026-10-23', due_warned: null, created_at: '2026-10-20T10:00:00Z', updated_at: null,
      items: [{ id: 'i1', t: 'Trocar o lençol', done: false }, { id: 'i2', t: 'Tirar o pó', done: true }],
      ...o,
    }) as Nota;

  test('a anotação da casa vira tarefa no dia do "Vence em", com as caixinhas por marcar como passos, e entra no Hoje e na meta', async () => {
    const b = base();
    b.notes = [nota({})];
    const casa = await abrirCasa(b, useNotas);
    await casa.fazer(() => casa.c.paraTarefa(casa.d.notas[0]));
    expect(tabelasDa(casa.fila)).toEqual(['tasks']);
    await casa.enviar();
    const t = casa.d.tarefas[0] as (typeof casa.d.tarefas)[0] & { subtasks?: { t: string; done: boolean }[] };
    expect(t).toMatchObject({ title: 'Arrumar o quarto', due_date: '2026-10-23', private: false });
    expect(t.subtasks?.map(s => s.t)).toEqual(['Trocar o lençol']); // a marcada já foi feita
    expect(montarHoje(casa.d, EU, '2026-10-23', 600).itens.map(i => i.titulo)).toEqual(['Arrumar o quarto']);
    expect(metaAutomatica(ctxCasaDe(casa.d, EU, H), inicioDaSemana(H))).toBe(20);
    await casa.fechar();
  });

  test('a anotação "Só eu" vira tarefa só sua: fica no seu Hoje e fora da meta da casa', async () => {
    const b = base();
    b.notes = [nota({ private: true })];
    const casa = await abrirCasa(b, useNotas);
    await casa.fazer(() => casa.c.paraTarefa(casa.d.notas[0]));
    await casa.enviar();
    expect(casa.d.tarefas[0]).toMatchObject({ private: true });
    expect(montarHoje(casa.d, EU, '2026-10-23', 600).itens.map(i => i.titulo)).toEqual(['Arrumar o quarto']);
    expect(metaAutomatica(ctxCasaDe(casa.d, EU, H), inicioDaSemana(H))).toBe(0);
    await casa.fechar();
  });

  test.todo('o passo da tarefa ligado a uma compra ou conta (o app novo ainda não tem a janela da tarefa com passos ligados)');
});

/* ---------- 6. Hábitos e Tarefas: a tarefa que o hábito pôs em Tarefas e o registro do hábito se marcam um ao outro ---------- */
describe('6. Hábitos e Tarefas: concluir marca o hábito, anotar no hábito conclui a tarefa', () => {
  /* quarta 21/10: o treino de pernas cai hoje; a corrida e o estudo de Inglês também têm a tarefa de hoje */
  const comHabitos = () => {
    const b = base();
    const hab = (o: Record<string, unknown>) => ({
      emoji: null, target: 3, start_value: null, unit: null, period: 'week', due: null, private: false, contrib: 'me', contributors: null, bill_id: null,
      task_title: null, steps: null, status: 'active', done_at: null, created_by: EU, created_at: '2026-10-01T10:00:00Z', sleep: null, ...o,
    });
    b.goals = [
      hab({ id: 'gym', title: 'Treino', kind: 'gym', cfg: { ex: [{ id: 'e1', n: 'Agachamento' }], plan: [{ id: 'p1', n: 'Pernas', wd: [3], ex: ['e1'] }] } }),
      hab({ id: 'run', title: 'Corrida', kind: 'run', cfg: { mode: 'km', wd: [3] } }),
      hab({ id: 'est', title: 'Estudo', kind: 'study', target: 1, period: 'day', cfg: { subj: [{ id: 's1', n: 'Inglês', wd: [3] }] } }),
    ];
    const t = (id: string, title: string) => ({ id, title, due_date: H, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, points: 10, created_by: EU });
    b.tasks = [t('tp', 'Treino de pernas'), t('tc', 'Correr'), t('te', 'Estudar Inglês')];
    return b;
  };
  const useLigacao = () => {
    const { ctx, registrar, anotarExercicio } = useHabitos();
    return { ctx, registrar, anotarExercicio };
  };
  const doHabito = (d: { entradas: { goal_id: string; amount: number; note: string | null }[] }, id: string) => d.entradas.filter(e => e.goal_id === id).map(e => [e.amount, e.note]);
  const aberta = (d: { tarefas: { id: string; status: string }[] }, id: string) => d.tarefas.find(t => t.id === id)?.status === 'open';

  test('concluir "Treino de pernas" marca o dia do treino no hábito; desfazer tira a marca', async () => {
    const casa = await abrirCasa(comHabitos(), useLigacao);
    const desfazer = await casa.fazer(() => casa.c.concluir(casa.d.tarefas.find(t => t.id === 'tp')!));
    expect(doHabito(casa.d, 'gym')).toEqual([[0, '@p1']]);
    expect(tabelasDa(casa.fila)).toEqual(['rpc:complete_task', 'goal_entries']);
    await casa.fazer(() => desfazer());
    expect(doHabito(casa.d, 'gym')).toEqual([]);
    expect(aberta(casa.d, 'tp')).toBe(true);
    await casa.fechar();
  });

  test('o tempo do cronômetro de "Estudar Inglês" vai para a matéria; sem tempo, nada se soma', async () => {
    const casa = await abrirCasa(comHabitos(), useLigacao);
    await casa.fazer(() => casa.c.concluir(casa.d.tarefas.find(t => t.id === 'te')!, { minutos: 25 }));
    expect(doHabito(casa.d, 'est')).toEqual([[25, 's1']]);
    await casa.fazer(() => casa.c.concluir(casa.d.tarefas.find(t => t.id === 'tc')!));
    expect(doHabito(casa.d, 'run')).toEqual([]); // a corrida pede os km: concluir a tarefa não inventa distância
    await casa.fechar();
  });

  test('anotar o exercício de hoje conclui "Treino de pernas", sem marca a mais; desfazer reabre a tarefa', async () => {
    const casa = await abrirCasa(comHabitos(), useLigacao);
    const gym = casa.c.ctx!.habitos.find(g => g.id === 'gym')!;
    const desfazer = await casa.fazer(() => casa.c.anotarExercicio(gym, 'e1', H, [[40, 10]], [10]));
    expect(aberta(casa.d, 'tp')).toBe(false);
    expect(doHabito(casa.d, 'gym')).toEqual([[40, 'e1|1|10']]); // o treino já conta pelo exercício
    expect(montarHoje(casa.d, EU, H, 600).itens.map(i => i.titulo)).toEqual(['Correr', 'Estudar Inglês']);
    await casa.fazer(() => desfazer());
    expect(aberta(casa.d, 'tp')).toBe(true);
    expect(doHabito(casa.d, 'gym')).toEqual([]);
    await casa.fechar();
  });

  test('a corrida e o estudo anotados hoje concluem "Correr" e "Estudar Inglês"; o de ontem não conclui nada', async () => {
    const casa = await abrirCasa(comHabitos(), useLigacao, { complete_task: completeTask });
    const g = (id: string) => casa.c.ctx!.habitos.find(x => x.id === id)!;
    await casa.fazer(() => casa.c.registrar(g('run'), 5, { dia: '2026-10-20' }));
    expect(aberta(casa.d, 'tc')).toBe(true);
    const r = await casa.fazer(() => casa.c.registrar(g('run'), 5));
    expect(r.n).toBe(1);
    await casa.fazer(() => casa.c.registrar(g('est'), 30, { note: 's1' }));
    expect(['tp', 'tc', 'te'].map(id => aberta(casa.d, id))).toEqual([true, false, false]);
    expect(doHabito(casa.d, 'est')).toEqual([[30, 's1']]); // concluída sem tempo: os 30 min não contam duas vezes
    await casa.enviar();
    expect(['tp', 'tc', 'te'].map(id => aberta(casa.d, id))).toEqual([true, false, false]);
    await casa.fechar();
  });
});

/* ---------- 7. O que outra pessoa muda chega na hora (tempo real) ---------- */
describe('7. Tempo real: toda tabela que o app grava está no canal da casa', () => {
  test('as tabelas das ligações 1 a 5', async () => {
    const casa = await abrirCasa(base());
    const ouvidas = new Set(casa.canais.map(c => c.table));
    for (const t of ['shopping_items', 'bills', 'bill_payments', 'tasks', 'completions', 'events', 'purchases', 'notes', 'expenses', 'goal_entries', 'fuel_logs'])
      expect([t, ouvidas.has(t)]).toEqual([t, true]);
    await casa.fechar();
  });
});

/* ---------- O Anotar guarda a ideia nas suas anotações, e o Hoje mostra ---------- */
describe('Anotar e Anotações: "ideia:" vira anotação só sua, à vista no Hoje', () => {
  test('"leite, ideia: viagem para Paraty" vira compra e anotação "Só eu"; o Hoje mostra a anotação; o Desfazer apaga as duas', async () => {
    const casa = await abrirCasa(base());
    const ps = lerTexto('leite, ideia: viagem para Paraty', { lista: [], frequentes: [] }, H);
    const r = await casa.fazer(() => casa.c.anotar(ps));
    expect(r.n).toBe(2);
    expect(tabelasDa(casa.fila)).toEqual(['shopping_items', 'notes']);
    await casa.enviar();
    expect(casa.d.notas).toEqual([expect.objectContaining({ body: 'Viagem para Paraty', private: true, created_by: EU, archived: false })]);
    expect(notasDoHoje(casa.d.notas, EU, H).notas.map(n => n.body)).toEqual(['Viagem para Paraty']);
    await casa.fazer(() => r.desfazer());
    expect(casa.d.notas).toEqual([]);
    await casa.fechar();
  });
});

describe('Remédio: identidade dos horários na edição', () => {
  const banco = () => ({
    ...base(),
    tasks: ['08:00', '20:00'].map(hora => ({
      id: 'dose-' + hora,
      title: 'Tratamento fictício',
      household_id: CASA,
      created_by: EU,
      status: 'open',
      due_date: H,
      due_time: hora + ':00',
      recurrence_days: 1,
      private: true,
      opts: { a: 0, rem: { g: 'grupo' } },
    })),
  });

  test('IA-049: inserir 14h mantém a tarefa de 20h e Desfazer tira apenas 14h', async () => {
    const casa = await abrirCasa(banco(), useRemedios);
    try {
      const antes = casa.d.tarefas;
      const form = formDoRemedio(antes, H);
      form.horarios.push({ h: '14:00', d: '' });
      const desfazer = await casa.fazer(() => casa.c.salvar(antes, form, 'grupo'));
      const asVinte = () => casa.d.tarefas.find(t => t.id === 'dose-20:00');
      expect(asVinte()?.due_time).toBe('20:00:00');
      expect(casa.fila.filter(op => 'ins' in op && op.ins)).toEqual([
        expect.objectContaining({ ins: expect.objectContaining({ due_time: '14:00' }) }),
      ]);
      expect(casa.fila.some(op => 'patch' in op && op.patch && 'due_time' in op.patch)).toBe(false);
      await casa.enviar();
      expect(asVinte()?.due_time).toBe('20:00:00');
      await casa.fazer(() => desfazer?.());
      expect(casa.d.tarefas.map(t => t.id).sort()).toEqual(['dose-08:00', 'dose-20:00']);
    } finally {
      await casa.fechar();
    }
  });

  test('IA-049: editar a hora que cruza outro horário mantém o ID da linha editada', async () => {
    const casa = await abrirCasa(banco(), useRemedios);
    try {
      const antes = casa.d.tarefas;
      const form = formDoRemedio(antes, H);
      const alterado = form.horarios.find(horario => horario.h === '08:00')!;
      alterado.h = '22:00';
      await casa.fazer(() => casa.c.salvar(antes, form, 'grupo'));
      expect(casa.d.tarefas.find(t => t.id === 'dose-08:00')?.due_time).toBe('22:00');
      expect(casa.d.tarefas.find(t => t.id === 'dose-20:00')?.due_time).toBe('20:00:00');
    } finally {
      await casa.fechar();
    }
  });
});
