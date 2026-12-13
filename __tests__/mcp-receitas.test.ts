/* Receitas completas no conector e na Mya (DEC-M-170, 13/12/2026): ver_receita (passos, porções, custo, kcal e macros, o que falta),
   anotar_comida pela receita e o passo a passo contado em ver_receitas. As regras de receitas.ts são cópias das do app: aqui se confere
   que dão o mesmo resultado. O executor entra por require (o tsc do app não lê executar.ts nem modulos-casa.ts, só o Deno). */
import * as M from '../supabase/functions/homya-mcp/receitas';
import { chaveProduto, lerQtd } from '../src/dados/regras/anotar';
import { BASE, buscarAlimentos, daBase } from '../src/dados/regras/habitos/alimentos';
import { lerMedida, paraComparar } from '../src/dados/regras/medidas';
import { custoDaReceita, estadoDoIngrediente, faltaDaReceita, lerIngrediente, macrosDoQueComeu, nutrientesDaReceita, passosDe, sabeDaCasa } from '../src/dados/regras/cardapio';
import { FERRAMENTAS } from '../supabase/functions/homya-mcp/blocos';

const E = require('../supabase/functions/homya-mcp/executar');
const CASA_MOD = require('../supabase/functions/homya-mcp/modulos-casa');
const N = require('../supabase/functions/homya-mcp/nucleo');
const C = require('../supabase/functions/homya-mcp/chat');

const EU = '11111111-1111-4111-8111-111111111111';
const CASA = '33333333-3333-4333-8333-333333333333';
const DIETA = '44444444-4444-4444-8444-444444444444';
const REC = '77777777-7777-4777-8777-777777777777';
const HOJE = '2026-12-13';

const LINHAS = [
  '600 g de peito de frango', '1 creme de leite', '1 lata de milho', '2 dentes de alho', 'sal a gosto', '200 g de champignon', 'Arroz',
  '3 ovos', '½ xícara de leite', 'arroz 5 kg', 'ovos 30', 'uma cebola', '1 kg de batata', '2 tomates', 'Azeite', '1 pacote de macarrão',
];
const RECEITA = { id: REC, title: 'Strogonoff de frango', items: LINHAS.slice(0, 6), servings: 4, minutes: 40, kcal: null, steps: '1. Corte o frango\n2) Refogue por 10 minutos\n- Junte o creme', private: false };
const COMPRAS = [
  { title: 'Peito de frango', quantity: '1 kg', price: 30 },
  { title: 'Creme de leite', quantity: '200 g', price: 4 },
  { title: 'Milho', quantity: '170 g', price: 5 },
  { title: 'Champignon', quantity: '100 g', price: 8 },
];

describe('as regras copiadas dão o mesmo que as do app', () => {
  test('base de alimentos, chave do produto, quantidade e medida', () => {
    expect(M.BASE).toEqual(BASE);
    for (const t of [...LINHAS, 'Ovos', 'Molho de tomate', 'Pães', 'Limões', 'Feijões']) {
      expect(M.chaveProduto(t)).toBe(chaveProduto(t));
      expect(M.lerQtd(t)).toEqual(lerQtd(t));
      expect(M.lerIngrediente(t)).toEqual(lerIngrediente(t));
      expect(M.daBase(t)).toEqual(daBase(t));
      expect(M.buscarAlimentos(t, 3)).toEqual(buscarAlimentos(t, 3));
    }
    for (const q of ['500 g', '1.000 g', '2 x 1 L', '12 un', '1 dz', '3 pct', 'meio', '']) expect(M.lerMedida(q)).toEqual(lerMedida(q));
  });
  test('kcal e macros, custo, passos e o que falta', () => {
    for (const s of [4, 1, null]) expect(M.nutrientesDaReceita(LINHAS, s)).toEqual(nutrientesDaReceita(LINHAS, s));
    const precos = COMPRAS.map(i => paraComparar(i, HOJE));
    expect(M.custoDaReceita(RECEITA.items, precos.map(p => ({ ...p })))).toEqual(custoDaReceita(RECEITA.items, precos));
    expect(M.custoDaReceita(RECEITA.items, precos).total).toBe(43); // 18 do frango + 4 do creme + 5 da lata + 16 do champignon; o alho (dentes) não conta
    expect(M.passosDe(RECEITA.steps)).toEqual(passosDe(RECEITA.steps));
    expect(M.macrosDoQueComeu({ k: 500, p: 30, c: 40, g: 20 }, 1.5)).toEqual(macrosDoQueComeu({ k: 500, p: 30, c: 40, g: 20 }, 1.5));
    const lista = [{ title: 'Milho', checked: false }, { title: 'Alho', checked: true }];
    const emCasa = [{ chave: 'creme leite', nivel: 2 }, { chave: 'champignon', nivel: 0 }];
    const casaApp = sabeDaCasa(lista as never, emCasa, ['Peito de frango']);
    const casaMcp = M.sabeDaCasa(lista, emCasa, ['Peito de frango']);
    for (const l of LINHAS) expect(M.estadoDoIngrediente(l, casaMcp)).toBe(estadoDoIngrediente(l, casaApp));
    expect(M.faltaDaReceita(RECEITA, casaMcp)).toEqual(faltaDaReceita(RECEITA, casaApp));
  });
});

describe('porções e o detalhe da receita', () => {
  test('escalarLinha muda o número da frente ou o de trás e deixa o resto', () => {
    expect(M.escalarLinha('600 g de peito de frango', 1.5)).toBe('900 g de peito de frango');
    expect(M.escalarLinha('½ xícara de leite', 2)).toBe('1 xícara de leite');
    expect(M.escalarLinha('2 dentes de alho', 0.5)).toBe('1 dentes de alho');
    expect(M.escalarLinha('uma cebola', 3)).toBe('3 cebola');
    expect(M.escalarLinha('arroz 5 kg', 2)).toBe('arroz 10 kg');
    expect(M.escalarLinha('1 lata de milho', 0.5)).toBe('0,5 lata de milho');
    expect(M.escalarLinha('sal a gosto', 2)).toBe('sal a gosto');
    expect(M.escalarLinha('Arroz', 2)).toBe('Arroz');
    expect(M.escalarLinha('3 ovos', 1)).toBe('3 ovos');
    expect(M.escalarLinha('600g de peito de frango', 2)).toBe('1200g de peito de frango');
    expect(M.escalarLinha('1,5kg de batata', 2)).toBe('3kg de batata');
    expect(M.escalarLinha('umas 3 batatas', 2)).toBe('umas 3 batatas');
  });
  test('detalhe: passos numerados, custo por porção, kcal pelos ingredientes e o que falta, nas porções pedidas', () => {
    const casa = M.sabeDaCasa([{ title: 'Milho', checked: false }], [{ chave: 'creme leite', nivel: 2 }], []);
    const precos = COMPRAS.map(i => M.paraComparar(i, HOJE));
    const x = M.detalheDaReceita(RECEITA, 8, { casa, precos });
    expect(x.porcoes).toBe(8);
    expect(x.ingredientes[0]).toMatchObject({ linha: '1200 g de peito de frango', estado: 'falta' });
    expect(x.ingredientes.find(i => i.nome === 'Milho')?.estado).toBe('na lista');
    expect(x.ingredientes.find(i => i.nome === 'Creme de leite')?.estado).toBe('tem em casa');
    expect(x.passos).toEqual([{ n: 1, texto: 'Corte o frango', minutos: null }, { n: 2, texto: 'Refogue por 10 minutos', minutos: 10 }, { n: 3, texto: 'Junte o creme', minutos: null }]);
    expect(x.custo).toEqual({ total: 86, por_porcao: 10.75, sem_preco: [] });
    expect(x.porcao?.kcal).toBe(nutrientesDaReceita(RECEITA.items, 4)!.porcao.k); // a porção não muda com o número de porções
    expect(x.falta.map(f => f.nome)).toEqual(['Peito de frango', 'Alho', 'Champignon']);
    expect(M.textoDaReceita(x)).toMatch(/a receita é para 4/);
    // sem preço de tudo, sem custo (como no app)
    expect(M.detalheDaReceita(RECEITA, null, { casa, precos: precos.slice(1) }).custo).toEqual({ total: null, por_porcao: null, sem_preco: ['Peito de frango'] });
  });
  test('comidaDaReceita: porções, gramas e as recusas', () => {
    const conta = nutrientesDaReceita(RECEITA.items, 4)!;
    const um = M.comidaDaReceita(RECEITA, undefined, undefined);
    expect(um).toEqual({ nome: 'Strogonoff de frango', quantidade: 1, unidade: 'un', kcal: conta.porcao.k, proteina: conta.porcao.p, carboidrato: conta.porcao.c, gordura: conta.porcao.g });
    expect(M.comidaDaReceita({ ...RECEITA, kcal: 500 }, 2, undefined)).toMatchObject({ quantidade: 2, kcal: 1000 });
    if (conta.gramas) expect(M.comidaDaReceita(RECEITA, undefined, conta.gramas)).toMatchObject({ unidade: 'g', kcal: conta.porcao.k });
    expect(M.comidaDaReceita({ ...RECEITA, items: ['2 dentes de alho', '1 pacote de tempero x'] }, 1, 100)).toHaveProperty('erro');
    expect(M.comidaDaReceita({ ...RECEITA, items: ['sal a gosto'] }, 1, undefined)).toHaveProperty('erro');
    expect(M.comidaDaReceita(RECEITA, 50, undefined)).toHaveProperty('erro');
  });
});

/* ---------- o executor com um banco falso ---------- */
type Linha = Record<string, any>;
function bancoFalso(tabelas: Record<string, Linha[]>) {
  let seq = 0;
  class Q {
    op = 'select';
    valor: unknown;
    fs: ((r: Linha) => boolean)[] = [];
    um = false;
    constructor(public tabela: string) {}
    select() { return this; }
    insert(v: unknown) { this.op = 'insert'; this.valor = v; return this; }
    update(v: unknown) { this.op = 'update'; this.valor = v; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(c: string, v: unknown) { this.fs.push(r => r[c] === v); return this; }
    in(c: string, v: unknown[]) { this.fs.push(r => v.includes(r[c])); return this; }
    gte(c: string, v: string) { this.fs.push(r => String(r[c]) >= v); return this; }
    lte(c: string, v: string) { this.fs.push(r => String(r[c]) <= v); return this; }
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
      } else if (this.op === 'update') data = t.filter(bate).map(r => Object.assign(r, this.valor));
      else if (this.op === 'delete') {
        data = t.filter(bate);
        tabelas[this.tabela] = t.filter(r => !bate(r));
      } else data = t.filter(bate);
      if (this.um) data = (data as Linha[])[0] ?? null;
      return Promise.resolve({ data, error: null }).then(ok);
    }
  }
  return { db: { from: (t: string) => new Q(t), rpc: () => Promise.resolve({ data: null, error: null }) }, tabelas };
}
const ctx = (b: ReturnType<typeof bancoFalso>) => ({ db: b.db, eu: EU, casa: CASA, casas: [{ id: CASA, name: 'Casa' }], hoje: HOJE, tz: 'America/Sao_Paulo', cliente: 'teste' });
const txt = (r: any) => String(r.content[0].text);
const casaCheia = () =>
  bancoFalso({
    recipes: [{ ...RECEITA, household_id: CASA }],
    meals: [{ household_id: CASA, day: '2026-12-15', recipe_id: REC, eaten: false, meal: 'jantar', title: RECEITA.title }],
    shopping_templates: [{ id: 't1', household_id: CASA, title: 'Creme de leite', quantity: null, uses: 3, stock: 2 }],
    shopping_items: [{ household_id: CASA, title: 'Milho', checked: false }],
    purchases: [{ id: 'p1', household_id: CASA, purchased_on: '2026-12-01' }],
    purchase_items: COMPRAS.map(i => ({ ...i, purchase_id: 'p1' })),
    goals: [{ id: DIETA, household_id: CASA, created_by: EU, kind: 'diet', status: 'active', title: 'Dieta' }],
    goal_entries: [],
    h2_registro: [],
  });

describe('ver_receita, ver_receitas e anotar_comida pela receita', () => {
  test('ver_receita traz os passos, o custo, as kcal e o que falta; semana=true junta o cardápio', async () => {
    const b = casaCheia();
    const r = await CASA_MOD.chamarCasa(ctx(b), 'ver_receita', { receita_id: REC, porcoes: 2 });
    expect(r.isError).toBe(false);
    expect(r.structuredContent.receita).toMatchObject({ porcoes: 2, custo: { total: 21.5, por_porcao: 10.75 } });
    expect(r.structuredContent.receita.passos).toHaveLength(3);
    expect(txt(r)).toMatch(/Passo a passo:\n1\. Corte o frango/);
    expect(txt(r)).toMatch(/adicionar_compras/);
    const s = await CASA_MOD.chamarCasa(ctx(b), 'ver_receita', { semana: true });
    expect(s.structuredContent.falta.map((f: Linha) => f.nome)).toEqual(['Peito de frango', 'Alho', 'Champignon']);
    expect((await CASA_MOD.chamarCasa(ctx(b), 'ver_receita', {})).isError).toBe(true);
    expect((await CASA_MOD.chamarCasa(ctx(b), 'ver_receita', { receita_id: REC, porcoes: 99 })).isError).toBe(true);
  });
  test('ver_receitas conta os passos e aponta para ver_receita', async () => {
    const r = await E.chamar(ctx(casaCheia()), 'ver_receitas', {});
    expect(r.structuredContent.receitas[0].passos).toBe(3);
    expect(txt(r)).toMatch(/ver_receita\b/);
  });
  test('anotar_comida com receita_id anota as kcal e os macros da receita', async () => {
    const b = casaCheia();
    const r = await E.chamar(ctx(b), 'anotar_comida', { receita_id: REC, porcoes: 2 });
    expect(r.isError).toBe(false);
    const conta = nutrientesDaReceita(RECEITA.items, 4)!;
    expect(b.tabelas.goal_entries[0].info.x[0]).toMatchObject({ n: 'Strogonoff de frango', q: 2, u: 'un', ...(({ k, p, c, g }) => ({ k, p, c, g }))(macrosDoQueComeu(conta.porcao, 2)) });
    expect((await E.chamar(ctx(b), 'anotar_comida', { receita_id: '88888888-8888-4888-8888-888888888888' })).isError).toBe(true);
  });
  test('os blocos: ver_receita é leitura do conector e da Mya; o cartão da Mya resume a comida pela receita', () => {
    const f = N.FERRAMENTAS_MCP.find((x: Linha) => x.name === 'ver_receita');
    expect(f.annotations.readOnlyHint).toBe(true);
    expect(N.BLOCOS_DO_CONECTOR_NA_MYA.some((x: Linha) => x.name === 'ver_receita')).toBe(true);
    expect(FERRAMENTAS.find(x => x.name === 'anotar_comida')!.inputSchema.properties).toHaveProperty('receita_id');
    expect(C.resumoDaProposta('anotar_comida', { receita_id: REC, porcoes: 2 }, 'Strogonoff')).toMatch(/Strogonoff.*2 porções/);
  });
});
