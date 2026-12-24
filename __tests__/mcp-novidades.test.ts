/* As novidades de 13/12/2026 no conector e na Mya (thread "Pôr as novidades no conector e na Mya"): o "Comi isto" da dieta
   (anotar_comida), o hábito feito junto (fazer_junto), a compra parcelada (anotar_gasto com vezes, apagar_gasto com parcelas), a conta
   deixada sem pagar em ver_contas, a renda em partes e os blocos do conector na Mya. Confere a paridade com as regras do app e o fluxo
   do executor com um cliente Supabase falso. O executor entra por require (o tsc do app não lê o executar.ts, só o Deno). */
import {
  ACOES_DA_DUPLA, EXTRAS_DA_DIETA_MAX, FERRAMENTAS, MAX_VEZES as VEZES_MCP, diaDaParcela as diaMcp, duplaParaMim, estruturaDasContas, fontesDaRenda, infoDoDiaDaDieta,
  lerAnotarComida, lerFazerJunto, lerVezes, linhasDaCompraParcelada, nomeDaParcela as nomeMcp, somaDosExtras, textoDasContas, tirarExtra, valoresDasParcelas as valoresMcp,
  type ExtraDaDieta,
} from '../supabase/functions/homya-mcp/blocos';
import { MAX_VEZES, diaDaParcela, nomeDaParcela, valoresDasParcelas } from '../src/dados/regras/parcelas';
import { EXTRAS_MAX, infoDoDia } from '../src/dados/regras/habitos/dieta';
import { lerFontes } from '../src/dados/regras/renda';

const E = require('../supabase/functions/homya-mcp/executar');
const N = require('../supabase/functions/homya-mcp/nucleo');
const C = require('../supabase/functions/homya-mcp/chat');

const EU = '11111111-1111-4111-8111-111111111111';
const ANA = '22222222-2222-4222-8222-222222222222';
const CASA = '33333333-3333-4333-8333-333333333333';
const DIETA = '44444444-4444-4444-8444-444444444444';
const HAB = '55555555-5555-4555-8555-555555555555';
const DUPLA = '66666666-6666-4666-8666-666666666666';
const HOJE = '2026-12-13';

type Linha = Record<string, any>;
function bancoFalso(tabelas: Record<string, Linha[]>, rpcs: Record<string, (a: Linha) => { data: unknown; error: unknown }> = {}) {
  const rpcLog: { nome: string; args: Linha }[] = [];
  let seq = 0;
  const campo = (r: Linha, c: string) => (c.includes('->>') ? r[c.split('->>')[0]]?.[c.split('->>')[1]] : r[c]);
  class Q {
    op = 'select';
    valor: unknown;
    fs: ((r: Linha) => boolean)[] = [];
    um = false;
    constructor(public tabela: string) {}
    select() { return this; }
    insert(v: unknown) { this.op = 'insert'; this.valor = v; return this; }
    update(v: unknown) { this.op = 'update'; this.valor = v; return this; }
    upsert(v: unknown) { this.op = 'upsert'; this.valor = v; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(c: string, v: unknown) { this.fs.push(r => campo(r, c) === v); return this; }
    in(c: string, v: unknown[]) { this.fs.push(r => v.includes(r[c])); return this; }
    gte(c: string, v: string) { this.fs.push(r => String(r[c]) >= v); return this; }
    lte(c: string, v: string) { this.fs.push(r => String(r[c]) <= v); return this; }
    lt(c: string, v: string) { this.fs.push(r => String(r[c]) < v); return this; }
    order() { return this; }
    limit() { return this; }
    maybeSingle() { this.um = true; return this; }
    single() { this.um = true; return this; }
    then(ok: (x: { data: unknown; error: unknown }) => unknown) {
      const t = (tabelas[this.tabela] ??= []);
      const bate = (r: Linha) => this.fs.every(f => f(r));
      let data: unknown;
      if (this.op === 'insert') {
        const novos = (Array.isArray(this.valor) ? this.valor : [this.valor]).map(x => ({ id: `novo${++seq}`, ...(x as Linha) }));
        t.push(...novos);
        data = novos;
      } else if (this.op === 'upsert') {
        const v = this.valor as Linha;
        const ja = t.find(r => r.household_id === v.household_id && r.user_id === v.user_id);
        data = [ja ? Object.assign(ja, v) : (t.push(v), v)];
      } else if (this.op === 'update') data = t.filter(bate).map(r => Object.assign(r, this.valor));
      else if (this.op === 'delete') {
        data = t.filter(bate);
        tabelas[this.tabela] = t.filter(r => !bate(r));
      } else data = t.filter(bate);
      if (this.um) data = (data as Linha[])[0] ?? null;
      return Promise.resolve({ data, error: null }).then(ok);
    }
  }
  const db = {
    from: (t: string) => new Q(t),
    rpc: (nome: string, args: Linha = {}) => {
      rpcLog.push({ nome, args });
      return Promise.resolve(rpcs[nome] ? rpcs[nome](args) : { data: null, error: null });
    },
  };
  return { db, rpcLog, tabelas };
}
const ctx = (b: ReturnType<typeof bancoFalso>) => ({ db: b.db, eu: EU, casa: CASA, casas: [{ id: CASA, name: 'Casa' }], hoje: HOJE, tz: 'America/Sao_Paulo', cliente: 'teste' });
const txt = (r: any) => String(r.content[0].text);
const MEMBROS = [{ household_id: CASA, user_id: EU, display_name: 'Gus', role: 'owner' }, { household_id: CASA, user_id: ANA, display_name: 'Ana Souza', role: 'admin' }];

describe('compra parcelada: a mesma regra do app (src/dados/regras/parcelas.ts)', () => {
  test('dia, nome e valores das parcelas iguais aos do app', () => {
    expect(VEZES_MCP).toBe(MAX_VEZES);
    for (const [dia, i] of [['2026-01-31', 2], ['2026-12-15', 3], ['2027-01-30', 2], ['2026-03-31', 12]] as const) expect(diaMcp(dia, i)).toBe(diaDaParcela(dia, i));
    expect(nomeMcp('Geladeira Brastemp frost free inox 2 portas', 3, 10)).toBe(nomeDaParcela('Geladeira Brastemp frost free inox 2 portas', 3, 10));
    for (const [t, n] of [[100, 3], [1200, 10], [99.99, 7]] as const) expect(valoresMcp(t, n)).toEqual(valoresDasParcelas(t, n));
  });
  test('as linhas levam o grupo, a parcela e o dia de cada mês; vezes de 2 a 120', () => {
    const ls = linhasDaCompraParcelada({ titulo: 'Sofá', valor: 1000, dia: '2026-12-31', tipo: 'Casa', daCasa: true }, 3, CASA, EU, 'g1');
    expect(ls.map(l => [l.title, l.amount, l.day, l.parcela])).toEqual([
      ['Sofá (1/3)', 333.34, '2026-12-31', { g: 'g1', i: 1, n: 3 }], ['Sofá (2/3)', 333.33, '2027-01-31', { g: 'g1', i: 2, n: 3 }], ['Sofá (3/3)', 333.33, '2027-02-28', { g: 'g1', i: 3, n: 3 }],
    ]);
    expect(ls.every(l => l.private === false && l.user_id === EU && l.bill_id === null)).toBe(true);
    expect(lerVezes(undefined)).toBeNull();
    expect(lerVezes(1)).toBeNull();
    expect(lerVezes(121)).toHaveProperty('erro');
    expect(lerVezes(2.5)).toHaveProperty('erro');
  });
  test('anotar_gasto com vezes grava as parcelas; apagar_gasto apaga só a parcela, as que faltam ou todas', async () => {
    const b = bancoFalso({ expenses: [], h2_registro: [] });
    const r = await E.chamar(ctx(b), 'anotar_gasto', { titulo: 'TV', valor: 3000, vezes: 10, dia: '2026-12-05' });
    expect(r.isError).toBe(false);
    expect(txt(r)).toContain('10x de R$');
    expect(b.tabelas.expenses).toHaveLength(10);
    const quinta = b.tabelas.expenses.find(x => x.parcela.i === 5)!;
    const rd = await E.chamar(ctx(b), 'apagar_gasto', { gasto_id: '00000000-0000-4000-8000-000000000000', confirmado: true });
    expect(rd.isError).toBe(true); // id de outro gasto: não acha
    b.tabelas.expenses.forEach((x, i) => (x.id = `aaaaaaaa-0000-4000-8000-${String(i).padStart(12, '0')}`));
    const r2 = await E.chamar(ctx(b), 'apagar_gasto', { gasto_id: quinta.id, parcelas: 'daqui_em_diante', confirmado: true });
    expect(txt(r2)).toContain('6 parcelas');
    expect(b.tabelas.expenses.map(x => x.parcela.i)).toEqual([1, 2, 3, 4]);
    const r3 = await E.chamar(ctx(b), 'apagar_gasto', { gasto_id: b.tabelas.expenses[0].id, parcelas: 'todas', confirmado: true });
    expect(r3.isError).toBe(false);
    expect(b.tabelas.expenses).toHaveLength(0);
  });
});

describe('anotar_comida: o "Comi isto" do app (info.x do registro do dia da dieta)', () => {
  test('o limite e o info do dia são os do app', () => {
    expect(EXTRAS_DA_DIETA_MAX).toBe(EXTRAS_MAX);
    const x: ExtraDaDieta[] = [{ id: 'a', n: 'Whey', q: 30, u: 'g', k: 120, p: 24, c: 3, g: 1 }];
    expect(infoDoDiaDaDieta(['m1'], x)).toEqual(infoDoDia(['m1'], x as never));
    expect(infoDoDiaDaDieta([], [])).toEqual(infoDoDia([], []));
    expect(infoDoDiaDaDieta([], x)).toEqual(infoDoDia([], x as never));
  });
  test('lê o pedido: padrão 1 un, sem futuro, kcal obrigatória, tirar pelo nome', () => {
    const r = lerAnotarComida({ nome: 'Pizza', kcal: 570.4, proteina: 24.04, carboidrato: 66, gordura: 22 }, HOJE, () => 'id1');
    expect(r).toEqual({ dia: HOJE, acao: 'por', extra: { id: 'id1', n: 'Pizza', q: 1, u: 'un', k: 570, p: 24, c: 66, g: 22 } });
    expect(lerAnotarComida({ nome: 'Pizza', kcal: 100, dia: '2026-12-14' }, HOJE, () => 'x')).toHaveProperty('erro');
    expect(lerAnotarComida({ nome: 'Pizza' }, HOJE, () => 'x')).toHaveProperty('erro');
    expect(lerAnotarComida({ nome: 'Pizza', kcal: 100, unidade: 'kg' }, HOJE, () => 'x')).toHaveProperty('erro');
    expect(lerAnotarComida({ tirar: 'pizza' }, HOJE, () => 'x')).toEqual({ dia: HOJE, acao: 'tirar', nome: 'pizza' });
    const L: ExtraDaDieta[] = [{ id: 'a', n: 'Pão', q: 1, u: 'un', k: 100, p: 3, c: 20, g: 1 }, { id: 'b', n: 'Pão', q: 2, u: 'un', k: 200, p: 6, c: 40, g: 2 }];
    expect(tirarExtra(L, 'pao')!.map(x => x.id)).toEqual(['a']);
    expect(tirarExtra(L, 'bolo')).toBeNull();
    expect(somaDosExtras(L)).toEqual({ kcal: 300, proteina: 9, carboidrato: 60, gordura: 3 });
  });
  test('fluxo: põe no registro do dia (mantendo as refeições feitas), tira e apaga o registro vazio; sem dieta, recusa', async () => {
    const sem = bancoFalso({ goals: [], goal_entries: [], h2_registro: [] });
    expect((await E.chamar(ctx(sem), 'anotar_comida', { nome: 'Pizza', kcal: 500 })).isError).toBe(true);
    const b = bancoFalso({
      goals: [{ id: DIETA, household_id: CASA, created_by: EU, kind: 'diet', status: 'active', title: 'Dieta' }],
      goal_entries: [{ id: 'e1', goal_id: DIETA, user_id: EU, on_day: HOJE, amount: 1, info: { m: ['cafe'] } }],
      h2_registro: [],
    });
    const r = await E.chamar(ctx(b), 'anotar_comida', { nome: 'Pizza', quantidade: 2, kcal: 570, proteina: 24 });
    expect(r.isError).toBe(false);
    expect(b.tabelas.goal_entries[0].info).toMatchObject({ m: ['cafe'], x: [{ n: 'Pizza', q: 2, u: 'un', k: 570, p: 24, c: 0, g: 0 }] });
    expect(b.tabelas.goal_entries[0].amount).toBe(1);
    await E.chamar(ctx(b), 'anotar_comida', { tirar: 'pizza' });
    expect(b.tabelas.goal_entries[0].info).toEqual({ m: ['cafe'] });
    // um dia sem refeição feita: o registro nasce com o extra e some quando ele sai
    await E.chamar(ctx(b), 'anotar_comida', { nome: 'Bolo', kcal: 300, dia: '2026-12-12' });
    const novo = b.tabelas.goal_entries.find(x => x.on_day === '2026-12-12')!;
    expect(novo).toMatchObject({ goal_id: DIETA, household_id: CASA, user_id: EU, amount: 0 });
    await E.chamar(ctx(b), 'anotar_comida', { tirar: 'Bolo', dia: '2026-12-12' });
    expect(b.tabelas.goal_entries.find(x => x.on_day === '2026-12-12')).toBeUndefined();
  });
});

describe('fazer_junto: o hábito feito junto (v224)', () => {
  test('lê o pedido', () => {
    expect([...ACOES_DA_DUPLA]).toEqual(['convidar', 'aceitar', 'recusar', 'sair', 'dar_forca']);
    expect(lerFazerJunto({ acao: 'convidar', habito_id: HAB, com: 'Ana' })).toEqual({ acao: 'convidar', dupla: null, habito: HAB, com: 'Ana' });
    expect(lerFazerJunto({ acao: 'convidar', com: 'Ana' })).toHaveProperty('erro');
    expect(lerFazerJunto({ acao: 'sair', dupla_id: DUPLA })).toHaveProperty('erro'); // sem confirmar
    expect(lerFazerJunto({ acao: 'sair', dupla_id: DUPLA, confirmado: true })).toMatchObject({ acao: 'sair', dupla: DUPLA });
    expect(lerFazerJunto({ acao: 'pular' })).toHaveProperty('erro');
  });
  test('a dupla vista por cada um: o resumo que o outro mostra, nunca os registros', () => {
    const d = { id: DUPLA, created_by: EU, partner: ANA, goal_a: HAB, goal_b: 'h2', kind: 'water', title: 'Água', status: 'active', view_a: null, view_b: { h: 1, q: HOJE, t: '5 de 7 dias' }, cheer_a: HOJE, cheer_b: null };
    const nomes = new Map([[ANA, 'Ana']]);
    expect(duplaParaMim(d, EU, nomes, HOJE)).toEqual({ id: DUPLA, habito: 'Água', com: 'Ana', estado: 'juntos', meu_habito_id: HAB, outro_fez_hoje: true, outro_texto: '5 de 7 dias', dei_forca_hoje: true });
    // o resumo de ontem não vale para hoje
    expect(duplaParaMim({ ...d, view_b: { h: 1, q: '2026-12-12' } }, EU, nomes, HOJE).outro_fez_hoje).toBeNull();
    expect(duplaParaMim({ ...d, status: 'open' }, ANA, new Map([[EU, 'Gus']]), HOJE)).toMatchObject({ com: 'Gus', estado: 'convite recebido', meu_habito_id: 'h2' });
  });
  test('convidar chama dupla_convidar pelo nome; o Grátis para em 1 dupla; aceitar usa o único hábito do mesmo tipo', async () => {
    const goals = [{ id: HAB, household_id: CASA, created_by: EU, kind: 'water', status: 'active', title: 'Água' }];
    const flags = (planos: boolean) => [{ key: 'flags', value: { planos } }];
    const b = bancoFalso({ goals, members: MEMBROS, habit_duos: [], user_plans: [], app_config: flags(true), h2_registro: [] });
    const r = await E.chamar(ctx(b), 'fazer_junto', { acao: 'convidar', habito_id: HAB, com: 'ana' });
    expect(r.isError).toBe(false);
    expect(b.rpcLog[0]).toMatchObject({ nome: 'dupla_convidar', args: { p_goal: HAB, p_partner: ANA } });
    const g = bancoFalso({ goals, members: MEMBROS, habit_duos: [{ id: DUPLA, household_id: CASA, created_by: EU, partner: ANA, status: 'active' }], user_plans: [], app_config: flags(true), h2_registro: [] });
    const r2 = await E.chamar(ctx(g), 'fazer_junto', { acao: 'convidar', habito_id: HAB, com: 'Ana' });
    expect(txt(r2)).toContain('No Grátis');
    expect(g.rpcLog).toHaveLength(0);
    // aceitar: Ana aceita com o único hábito de água dela
    const a = bancoFalso({
      goals: [{ id: 'hana-0000', household_id: CASA, created_by: ANA, kind: 'water', status: 'active', title: 'Beber água' }],
      habit_duos: [{ id: DUPLA, household_id: CASA, created_by: EU, partner: ANA, goal_a: HAB, goal_b: null, kind: 'water', title: 'Água', status: 'open' }],
      h2_registro: [],
    });
    const r3 = await E.chamar({ ...ctx(a), eu: ANA }, 'fazer_junto', { acao: 'aceitar', dupla_id: DUPLA });
    expect(r3.isError).toBe(false);
    expect(a.rpcLog[0]).toEqual({ nome: 'dupla_responder', args: { p_id: DUPLA, p_sim: true, p_goal: 'hana-0000' } });
  });
});

describe('Finanças: o mesmo sentido do app', () => {
  test('a conta deixada sem pagar não falta pagar (pente fino da Finanças)', () => {
    const contas = [{ id: 'a', title: 'Luz', amount: 100, due_day: 5, variable: false, currency: null }, { id: 'b', title: 'Água', amount: 80, due_day: 10, variable: false, currency: null }];
    const pgs = [{ bill_id: 'a', amount: 100, paid: false, left_unpaid: true }];
    expect(estruturaDasContas('2026-12-01', contas, pgs).a_pagar).toBe(1);
    expect(estruturaDasContas('2026-12-01', contas, pgs).contas[0]).toMatchObject({ paga: false, deixada: true });
    expect(textoDasContas('2026-12-01', contas, pgs)).toContain('Luz, R$ 100,00, deixada sem pagar');
    // só o valor anotado (sem deixar) segue a pagar
    expect(estruturaDasContas('2026-12-01', contas, [{ bill_id: 'a', amount: 100, paid: false }]).a_pagar).toBe(2);
  });
  test('as partes da renda saem como o app lê (lerFontes)', () => {
    const raw = [{ id: 's', nome: 'Salário', jeito: 'partes', partes: [{ dia: 5, v: 2000 }, { dia: 20, v: 1500 }] }, { id: 'f', nome: 'Freela', jeito: 'cai', partes: [] }, { nada: 1 }];
    const app = lerFontes(raw);
    const mcp = fontesDaRenda(raw);
    expect(mcp.map(f => f.nome)).toEqual(app.map(f => f.nome));
    expect(mcp.map(f => f.partes.map(p => [p.dia, p.valor]))).toEqual(app.map(f => f.partes.map(p => [p.dia, p.v])));
    expect(mcp[1].varia).toBe(true);
  });
  test('mudar_renda tira as partes quando o total muda, como o app', async () => {
    const b = bancoFalso({ incomes: [{ household_id: CASA, user_id: EU, amount: 3500, shared: false, months: {}, currency: null, sources: [{ nome: 'Salário' }] }], h2_registro: [] });
    const r = await E.chamar(ctx(b), 'mudar_renda', { valor: 4000, confirmado: true });
    expect(txt(r)).toContain('partes da renda saíram');
    expect(b.tabelas.incomes[0]).toMatchObject({ amount: 4000, sources: null });
  });
  test('o que era Só eu fica fora das leituras da Mya, como no app (DEC-M-228)', async () => {
    const b = bancoFalso({ notes: [
      { id: 'n1', household_id: CASA, body: 'Senha do wifi', pinned: false, archived: false, folder: null, private: false, created_by: EU, updated_at: '2026-12-01' },
      { id: 'n2', household_id: CASA, body: 'Meu diário', pinned: false, archived: false, folder: null, private: true, created_by: EU, updated_at: '2026-12-02' },
    ] });
    const r = txt(await E.chamar(ctx(b), 'ver_anotacoes', {}));
    expect(r).toContain('Senha do wifi');
    expect(r).not.toContain('Meu diário');
  });
  test('mudar_quanto_ponho grava quanto a pessoa põe na casa e 0 tira (DEC-M-231)', async () => {
    const b = bancoFalso({ house_contribs: [], h2_registro: [] });
    expect(txt(await E.chamar(ctx(b), 'mudar_quanto_ponho', { valor: 1800, confirmado: true }))).toContain('R$ 1.800,00');
    expect(b.tabelas.house_contribs[0]).toMatchObject({ household_id: CASA, user_id: EU, amount: 1800 });
    await E.chamar(ctx(b), 'mudar_quanto_ponho', { valor: 0, confirmado: true });
    expect(b.tabelas.house_contribs).toHaveLength(0);
  });
});

describe('a Mya com os blocos do conector', () => {
  test('ganha os dos módulos, trocar_lista e ver_registro; fazer_varios, desfazer e o criar_habito do conector ficam fora', () => {
    const nomes = N.BLOCOS_DO_CONECTOR_NA_MYA.map((f: { name: string }) => f.name);
    expect(nomes).toEqual(expect.arrayContaining(['mudar_avisos', 'ver_avisos', 'ver_em_casa', 'mudar_votacao', 'mudar_comodos', 'ver_resumo', 'marcar_passo', 'trocar_lista', 'ver_registro']));
    expect(nomes).not.toContain('fazer_varios');
    expect(nomes).not.toContain('desfazer');
    expect(nomes).not.toContain('criar_habito');
    C.usarBlocosDoConector(N.BLOCOS_DO_CONECTOR_NA_MYA);
    const daIa = C.ferramentasDaIa().map((f: { name: string }) => f.name);
    expect(new Set(daIa).size).toBe(daIa.length); // sem nome repetido (a API recusa)
    expect(daIa).toContain('mudar_avisos');
    for (const n of ['anotar_comida', 'fazer_junto', 'criar_habito', 'mudar_bolso', 'mudar_renda']) expect(daIa).not.toContain(n);
    expect(daIa).toContain('mudar_quanto_ponho'); // só da pessoa: foi para o Nivo (DEC-M-228)
    expect(C.aplicavelNoServidor('mudar_avisos')).toBe(true);
    expect(C.aplicavelNoServidor('ver_avisos')).toBe(false);
    expect(C.aplicavelNoServidor('fazer_varios')).toBe(false);
  });
  test('os blocos novos estão no conector, no módulo certo, e o resumo do cartão fala simples', () => {
    expect(FERRAMENTAS.map(f => f.name)).toEqual(expect.arrayContaining(['anotar_comida', 'fazer_junto']));
    expect(N.moduloDe('anotar_comida')).toBe('pessoal');
    expect(N.moduloDe('fazer_junto')).toBe('pessoal');
    expect(C.resumoDaProposta('anotar_gasto', { titulo: 'TV', valor: 3000, vezes: 10 })).toBe('Anotar a compra "TV", R$ 3.000,00 em 10x');
    expect(C.resumoDaProposta('fazer_junto', { acao: 'convidar', com: 'Ana' }, 'Água')).toBe('Chamar Ana para fazer "Água" junto');
  });
});

describe('achados da revisão do PR 491', () => {
  test('o Desfazer de mudar_renda devolve as partes que a mudança tirou', async () => {
    const partes = [{ id: 's', nome: 'Salário', jeito: 'partes', partes: [{ dia: 5, v: 2000 }, { dia: 20, v: 1500 }] }];
    const b = bancoFalso({ incomes: [{ household_id: CASA, user_id: EU, amount: 3500, shared: false, months: {}, currency: null, sources: partes }], h2_registro: [] });
    await E.chamar(ctx(b), 'mudar_renda', { valor: 4000, confirmado: true });
    expect(b.tabelas.incomes[0].sources).toBeNull();
    const r = await E.chamar(ctx(b), 'mudar_renda', { valor: 3500, casa_ve: false, _partes: partes, confirmado: true });
    expect(txt(r)).not.toContain('saíram');
    expect(b.tabelas.incomes[0]).toMatchObject({ amount: 3500, sources: partes });
  });
  test('trocar_lista aprovada no cartão da Mya troca de verdade, sem a prévia do código', async () => {
    const itens = ['Arroz', 'Feijão', 'Café'].map((t, i) => ({ id: `i${i}`, household_id: CASA, title: t, quantity: null, checked: false }));
    const b = bancoFalso({ shopping_items: itens, h2_registro: [] }, { h2_trocar_lista: (x: Linha) => ({ data: { tirados: x.p_sai.length, postos: 0 }, error: null }) });
    const r = await N.chamarNaMya(ctx(b), 'trocar_lista', { acao: 'limpar', confirmado: true });
    expect(r.structuredContent?.previa).not.toBe(true);
    expect(b.rpcLog.find(x => x.nome === 'h2_trocar_lista')?.args.p_sai).toEqual(['i0', 'i1', 'i2']);
    // sem o cartão (o conector), a troca em massa ainda pede o código
    const b2 = bancoFalso({ shopping_items: itens.map(x => ({ ...x })), h2_registro: [] }, { h2_trocar_lista: () => ({ data: {}, error: null }) });
    const r2 = await N.executar(ctx(b2), 'trocar_lista', { acao: 'limpar', confirmado: true });
    expect(r2.structuredContent?.previa).toBe(true);
  });
});
