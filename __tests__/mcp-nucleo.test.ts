/* Homya — a camada comum do conector (supabase/functions/homya-mcp/nucleo.ts, lote 1 do MCP ampliado): catálogo, conjuntos, achar
   pelo nome, aviso de duplicado, páginas e filtros, fazer_varios com a prévia em massa, trocar_lista e ver_registro. O executor roda com
   um Supabase falso que filtra de verdade (inclusive a casa e a dona), para provar o isolamento. Entra por require: o nucleo importa o
   executar.ts (que o tsc do app não lê, só o Deno). */
import { FERRAMENTAS, FORA_DO_HOMYA } from '../supabase/functions/homya-mcp/blocos';

const N = require('../supabase/functions/homya-mcp/nucleo');
type Ferr = { name: string; title: string; description: string; inputSchema: Record<string, any>; outputSchema?: Record<string, unknown>; annotations: Record<string, unknown> };
const FM = N.FERRAMENTAS_MCP as Ferr[];

const CASA = '11111111-1111-4111-8111-111111111111', OUTRA = '99999999-9999-4999-8999-999999999999';
const EU = '22222222-2222-4222-8222-222222222222', ANA = '33333333-3333-4333-8333-333333333333';
const HOJE = '2026-12-12';
const T1 = 'aaaaaaaa-0000-4000-8000-000000000001', T2 = 'aaaaaaaa-0000-4000-8000-000000000002', T3 = 'aaaaaaaa-0000-4000-8000-000000000003';
const T4 = 'aaaaaaaa-0000-4000-8000-000000000004', T9 = 'aaaaaaaa-0000-4000-8000-000000000009';

describe('catálogo do conector', () => {
  test('nomes únicos, esquema fechado, casa em todos, anotações', () => {
    expect(N.NOMES_MCP.size).toBe(FM.length);
    for (const f of FM) {
      expect(f.name).toMatch(/^[a-z_]{2,40}$/);
      expect(f.inputSchema.type).toBe('object');
      expect(f.inputSchema.additionalProperties).toBe(false);
      expect(typeof f.annotations.readOnlyHint).toBe('boolean');
      if (f.name !== 'ver_casas') expect(f.inputSchema.properties.casa).toBeDefined();
    }
  });
  test('cobre os módulos novos e os blocos de sempre (compatível: nenhum nome antigo sumiu)', () => {
    /* o que era só da pessoa saiu do conector (DEC-M-228: no Homya tudo é da casa); o resto continua */
    for (const f of FERRAMENTAS) expect(N.NOMES_MCP.has(f.name)).toBe(!FORA_DO_HOMYA.has(f.name));
    for (const n of ['fazer_varios', 'trocar_lista', 'ver_registro', 'marcar_passo', 'ver_avisos',
      'mudar_avisos', 'ver_em_casa', 'mudar_em_casa', 'ver_combinados', 'mudar_votacao', 'mudar_comodos', 'ver_resumo']) {
      expect(N.NOMES_MCP.has(n)).toBe(true);
    }
  });
  test('o catálogo da Mya (FERRAMENTAS) segue igual: sem páginas, repetir nem blocos do conector', () => {
    for (const f of FERRAMENTAS) {
      const p = f.inputSchema.properties as Record<string, unknown>;
      expect(p.pagina).toBeUndefined();
      expect(p.repetir).toBeUndefined();
    }
    expect(FERRAMENTAS.some(f => f.name === 'fazer_varios')).toBe(false);
  });
  test('repetir nos que criam, páginas nas listas, filtros em ver_tarefas', () => {
    const p = (n: string) => FM.find(f => f.name === n)!.inputSchema.properties;
    expect(p('criar_tarefa').repetir).toBeDefined();
    expect(p('anotar_gasto').repetir).toBeDefined();
    expect(p('ver_anotacoes').pagina).toBeDefined();
    expect(p('ver_tarefas').quem).toBeDefined();
    expect(p('ver_tarefas').prazo_ate).toBeDefined();
    expect(p('pagar_conta').pagina).toBeUndefined();
  });
  test('o que conta como mudança forte para a prévia em massa', () => {
    for (const n of ['apagar_tarefa', 'concluir_tarefa', 'pagar_conta', 'editar_conta', 'tirar_da_lista']) expect(N.ehMudancaForte(n)).toBe(true);
    for (const n of ['criar_tarefa', 'adicionar_compras', 'anotar', 'ver_dia', 'buscar', 'criar_compromisso']) expect(N.ehMudancaForte(n)).toBe(false);
  });
});

describe('conjuntos', () => {
  test('sem conjunto ou "tudo" = todos (o de sempre)', () => {
    expect(N.ferramentasDoConjunto(null)).toHaveLength(FM.length);
    expect(N.ferramentasDoConjunto('tudo')).toHaveLength(FM.length);
    expect(N.ferramentasDoConjunto('qualquer')).toHaveLength(FM.length);
  });
  test('essencial é bem menor e tem o básico', () => {
    const e = N.ferramentasDoConjunto('essencial').map((f: Ferr) => f.name);
    expect(e.length).toBeLessThan(FM.length / 2);
    for (const n of ['ver_dia', 'criar_tarefa', 'adicionar_compras', 'fazer_varios', 'ver_casas']) expect(e).toContain(n);
    expect(JSON.stringify(N.ferramentasDoConjunto('essencial')).length).toBeLessThan(JSON.stringify(FM).length / 2);
  });
  test('por módulo', () => {
    const f = N.ferramentasDoConjunto('financas').map((x: Ferr) => x.name);
    expect(f).toContain('pagar_conta');
    expect(f).not.toContain('mudar_bolso'); // os bolsos saíram (DEC-M-228)
    expect(f).toContain('fazer_varios');
    expect(f).not.toContain('criar_tarefa');
    expect(f).not.toContain('criar_habito');
    const cp = N.ferramentasDoConjunto('casa, pessoal').map((x: Ferr) => x.name);
    expect(cp).toContain('criar_tarefa');
    expect(cp).not.toContain('criar_habito'); // os hábitos foram para o Nivo (DEC-M-228)
    expect(cp).not.toContain('pagar_conta');
    expect(N.moduloDe('ver_planos_pessoais')).toBe('pessoal');
    expect(N.moduloDe('mudar_plano')).toBe('financas');
  });
});

describe('achar pelo nome (puro)', () => {
  test('igual sem acento ganha; um só achado vale; vários pedem escolha; nada', () => {
    expect(N.escolherCandidato('agua', [{ id: 'a', nome: 'Água' }, { id: 'b', nome: 'Água com gás' }])).toEqual({ id: 'a' });
    expect(N.escolherCandidato('lixo', [{ id: 'a', nome: 'Tirar o lixo' }])).toEqual({ id: 'a' });
    const v = N.escolherCandidato('lixo', [{ id: 'a', nome: 'Tirar o lixo' }, { id: 'b', nome: 'Lixo reciclável', extra: '2026-12-13' }]);
    expect(v.erro).toContain('id a');
    expect(v.erro).toContain('id b');
    expect(v.erro).toContain('2026-12-13');
    expect(N.escolherCandidato('x', [])).toEqual({ erro: 'nada' });
  });
  test('o nome da pessoa não vira curinga do ilike', () => {
    expect(N.padraoDe('50%_off')).toBe('%50\\%\\_off%');
  });
});

describe('páginas e filtros (puro)', () => {
  const lista = (n: number) => ({
    content: [{ type: 'text', text: `Itens (${n}):\n${Array.from({ length: n }, (_, i) => `- item ${i + 1}`).join('\n')}` }],
    structuredContent: { itens: Array.from({ length: n }, (_, i) => ({ n: i + 1 })) }, isError: false,
  });
  test('120 itens em páginas de 50', () => {
    const p2 = N.paginar(lista(120), 2, undefined);
    expect(p2.structuredContent.itens).toHaveLength(50);
    expect(p2.structuredContent.itens[0].n).toBe(51);
    expect(p2.structuredContent).toMatchObject({ pagina: 2, paginas: 3, total: 120 });
    expect(p2.content[0].text).toContain('- item 51');
    expect(p2.content[0].text).not.toContain('- item 50\n');
    expect(p2.content[0].text).toContain('pagina=3');
    const p3 = N.paginar(lista(120), 9, 50);
    expect(p3.structuredContent.itens).toHaveLength(20);
    expect(p3.content[0].text).not.toContain('pagina=4');
  });
  test('pagina o campo do bloco (ver_gastos: gastos, não por_tipo) e refaz o texto quando ele não tem uma linha por item', () => {
    const gastos = Array.from({ length: 60 }, (_, i) => ({ id: `g${i + 1}`, titulo: `Gasto ${i + 1}`, valor: i + 1 }));
    const r = { content: [{ type: 'text', text: 'Gastos de dezembro:\n- Mercado: R$ 1.830\n(os 40 primeiros)' }], structuredContent: { por_tipo: [{ tipo: 'Mercado' }], gastos }, isError: false };
    const p2 = N.paginar(r, 2, 10, 'gastos');
    expect(p2.structuredContent).toMatchObject({ pagina: 2, paginas: 6, total: 60 });
    expect(p2.structuredContent.gastos.map((g: any) => g.id)).toEqual(['g11', 'g12', 'g13', 'g14', 'g15', 'g16', 'g17', 'g18', 'g19', 'g20']);
    expect(p2.structuredContent.por_tipo).toHaveLength(1);
    expect(p2.content[0].text).toContain('Gasto 11');
    expect(p2.content[0].text).not.toContain('Gasto 21');
    expect(N.CAMPO_DA_PAGINA.ver_gastos).toBe('gastos');
  });
  test('lista curta não muda (só ganha pagina/total)', () => {
    const r = N.paginar(lista(3), undefined, undefined);
    expect(r.content[0].text).toBe(lista(3).content[0].text);
    expect(r.structuredContent).toMatchObject({ pagina: 1, paginas: 1, total: 3 });
  });
  test('erro passa direto', () => {
    const e = { content: [{ type: 'text', text: 'x' }], isError: true };
    expect(N.paginar(e, 2, 10)).toBe(e);
  });
  test('ver_tarefas: quem e prazo', () => {
    const r = {
      content: [{ type: 'text', text: 'Tarefas abertas (3):\n- a\n- b\n- c' }],
      structuredContent: { situacao: 'abertas', tarefas: [{ titulo: 'a', dia: '2026-12-12', responsavel: 'você' }, { titulo: 'b', dia: '2026-12-20', responsavel: 'Ana' }, { titulo: 'c', dia: '2026-12-13', responsavel: 'Ana' }] },
      isError: false,
    };
    expect(N.filtrarTarefas(r, 'eu', undefined).structuredContent.tarefas.map((t: any) => t.titulo)).toEqual(['a']);
    const ana = N.filtrarTarefas(r, 'ana', '2026-12-15');
    expect(ana.structuredContent.tarefas.map((t: any) => t.titulo)).toEqual(['c']);
    expect(ana.content[0].text).toContain('- c');
    expect(ana.content[0].text).not.toContain('- b');
  });
});

describe('código de confirmação', () => {
  const c = { eu: EU, casa: CASA };
  test('mesma lista confere; lista ou pessoa diferente não', async () => {
    const k = await N.codigoDe(c, [['apagar_tarefa', { tarefa_id: T1 }]]);
    expect(k).toMatch(/^[0-9A-F]{6}$/);
    expect(await N.codigoConfere(c, [['apagar_tarefa', { tarefa_id: T1 }]], k)).toBe(true);
    expect(await N.codigoConfere(c, [['apagar_tarefa', { tarefa_id: T1 }]], k.toLowerCase())).toBe(true);
    expect(await N.codigoConfere(c, [['apagar_tarefa', { tarefa_id: T2 }]], k)).toBe(false);
    expect(await N.codigoConfere({ eu: ANA, casa: CASA }, [['apagar_tarefa', { tarefa_id: T1 }]], k)).toBe(false);
    expect(await N.codigoConfere(c, [], '')).toBe(false);
  });
});

describe('trocar_lista (puro)', () => {
  test('mexe só no que muda', () => {
    const p = N.planoDaTroca(
      [{ id: '1', nome: 'Arroz', quantidade: '1' }, { id: '2', nome: 'Feijão', quantidade: null }, { id: '3', nome: 'Café', quantidade: null }],
      [{ nome: 'arroz', quantidade: '2' }, { nome: 'Café', quantidade: null }, { nome: 'Leite', quantidade: null }, { nome: 'leite', quantidade: null }],
    );
    expect(p.sai.map((x: any) => x.nome)).toEqual(['Feijão']);
    expect(p.entra.map((x: any) => x.nome)).toEqual(['Leite']);
    expect(p.muda).toEqual([{ id: '1', quantidade: '2' }]);
  });
  test('valida os itens', () => {
    expect(N.lerItensNovos('x').erro).toBeDefined();
    expect(N.lerItensNovos([{ nome: '' }]).erro).toBeDefined();
    expect(N.lerItensNovos(Array.from({ length: 61 }, () => ({ nome: 'a' }))).erro).toBeDefined();
    expect(N.lerItensNovos([{ nome: ' Pão ', quantidade: ' 2 ' }])).toEqual([{ nome: 'Pão', quantidade: '2' }]);
  });
});

/* ---------------- o executor com um Supabase falso ---------------- */
type Linha = Record<string, unknown>;
type Filtro = (r: Linha) => boolean;
const comoIlike = (p: string) => new RegExp('^' + p.replace(/\\([\\%_])|([%_])|([.*+?^${}()|[\]])/g, (_m, esc, cur, re) => (esc ? esc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : cur === '%' ? '.*' : cur === '_' ? '.' : '\\' + re)) + '$', 'i');
/* "opts->pet->>p" lê dentro do JSON, como o PostgREST */
const campo = (r: Linha, c: string): unknown => c.split(/->>?/).reduce<unknown>((v, k) => (v == null ? v : (v as Linha)[k]), r);
function bancoFalso(tabelas: Record<string, Linha[]>, rpcs: Record<string, (a: Linha) => { data: unknown; error: unknown }> = {}) {
  const log: { tabela: string; op: string; valor?: unknown }[] = [];
  let seq = 0;
  class Q {
    op = 'select';
    valor: unknown;
    fs: Filtro[] = [];
    um: 'maybe' | 'single' | null = null;
    constructor(public tabela: string) {}
    select() { return this; }
    insert(v: unknown) { this.op = 'insert'; this.valor = v; return this; }
    update(v: unknown) { this.op = 'update'; this.valor = v; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(c: string, v: unknown) { this.fs.push(r => campo(r, c) === v); return this; }
    neq(c: string, v: unknown) { this.fs.push(r => r[c] !== v); return this; }
    is(c: string, _v: null) { this.fs.push(r => r[c] == null); return this; }
    not(c: string, _op: string, _v: null) { this.fs.push(r => campo(r, c) != null); return this; }
    in(c: string, v: unknown[]) { this.fs.push(r => v.includes(r[c])); return this; }
    ilike(c: string, p: string) { const re = comoIlike(p); this.fs.push(r => re.test(String(r[c] ?? ''))); return this; }
    gte(c: string, v: string) { this.fs.push(r => String(r[c]) >= v); return this; }
    lte(c: string, v: string) { this.fs.push(r => String(r[c]) <= v); return this; }
    lt(c: string, v: string) { this.fs.push(r => String(r[c]) < v); return this; }
    or() { return this; }
    order() { return this; }
    limit() { return this; }
    maybeSingle() { this.um = 'maybe'; return this; }
    single() { this.um = 'single'; return this; }
    then(ok: (x: { data: unknown; error: unknown }) => unknown) {
      const t = (tabelas[this.tabela] ??= []);
      const bate = (r: Linha) => this.fs.every(f => f(r));
      let data: unknown;
      if (this.op === 'insert') {
        const novos: Linha[] = (Array.isArray(this.valor) ? this.valor : [this.valor]).map(x => ({ id: `bbbbbbbb-0000-4000-8000-${String(++seq).padStart(12, '0')}`, owner_id: EU, created_at: new Date(Date.now() + seq).toISOString(), ...(x as Linha) }));
        if (this.tabela === 'h2_pedidos' && novos.some(n => t.some(r => r.chave === n.chave && r.owner_id === n.owner_id))) return Promise.resolve({ data: null, error: { code: '23505' } }).then(ok);
        t.push(...novos);
        data = novos;
      } else if (this.op === 'update') data = t.filter(bate).map(r => Object.assign(r, this.valor));
      else if (this.op === 'delete') { data = t.filter(bate); tabelas[this.tabela] = t.filter(r => !bate(r)); }
      else data = t.filter(bate);
      if (this.op !== 'select') log.push({ tabela: this.tabela, op: this.op, valor: this.valor });
      if (this.um) data = (data as Linha[])[0] ?? null;
      return Promise.resolve({ data, error: null }).then(ok);
    }
  }
  const db = {
    from: (t: string) => new Q(t),
    rpc: (nome: string, args: Linha = {}) => Promise.resolve(rpcs[nome] ? rpcs[nome](args) : { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } }),
  };
  return { db, log, tabelas };
}
const ctx = (b: ReturnType<typeof bancoFalso>, eu = EU) => ({ db: b.db, eu, casa: CASA, casas: [{ id: CASA, name: 'Casa' }], hoje: HOJE, tz: 'America/Sao_Paulo', cliente: 'cliente-oauth' });
const tarefa = (id: string, title: string, mais: Linha = {}) => ({ id, household_id: CASA, title, status: 'open', due_date: HOJE, created_by: EU, private: false, ...mais });
const textoDe = (r: { content: { text: string }[] }) => r.content[0].text;
const base = (mais: Record<string, Linha[]> = {}) => ({
  members: [{ household_id: CASA, user_id: EU, display_name: 'Eu', role: 'owner' }, { household_id: CASA, user_id: ANA, display_name: 'Ana', role: 'admin' }],
  h2_registro: [], ...mais,
});

describe('executar: achar pelo nome', () => {
  test('concluir pelo nome resolve o id (e só na casa certa)', async () => {
    const b = bancoFalso(base({ tasks: [tarefa(T1, 'Tirar o lixo'), tarefa(T9, 'Tirar o lixo', { household_id: OUTRA })] }), { complete_task: () => ({ data: null, error: null }) });
    const r = await N.executar(ctx(b), 'concluir_tarefa', { tarefa_id: 'tirar o lixo' });
    expect(r.isError).toBe(false);
    expect(textoDe(r)).toContain('Tirar o lixo');
  });
  test('dois parecidos: devolve as opções e não mexe em nada', async () => {
    const b = bancoFalso(base({ tasks: [tarefa(T1, 'Lavar louça'), tarefa(T2, 'Lavar louça do almoço')] }));
    const r = await N.executar(ctx(b), 'apagar_tarefa', { tarefa_id: 'lavar', confirmado: true });
    expect(r.isError).toBe(true);
    expect(textoDe(r)).toContain(T1);
    expect(textoDe(r)).toContain(T2);
    expect(b.log).toHaveLength(0);
  });
  test('nada com esse nome', async () => {
    const r = await N.executar(ctx(bancoFalso(base({ tasks: [] }))), 'concluir_tarefa', { tarefa_id: 'xyz' });
    expect(r.isError).toBe(true);
    expect(textoDe(r)).toContain('Não achei');
  });
  test('memória só da própria pessoa', async () => {
    const b = bancoFalso(base({ memory_facts: [{ id: T4, owner_id: ANA, chave: 'alergia', categoria: 'saude', valor: 'x' }] }));
    const r = await N.executar(ctx(b), 'esquecer', { memoria_id: 'alergia', confirmado: true });
    expect(r.isError).toBe(true);
    expect(b.tabelas.memory_facts).toHaveLength(1);
  });
});

describe('executar: aviso de duplicado', () => {
  test('mesma tarefa no mesmo dia não nasce de novo; repetir=true força', async () => {
    const b = bancoFalso(base({ tasks: [tarefa(T1, 'Pagar o gás')] }));
    const r = await N.executar(ctx(b), 'criar_tarefa', { titulo: 'pagar o gás' });
    expect(r.structuredContent).toEqual({ duplicado: true, id: T1 });
    expect(b.tabelas.tasks).toHaveLength(1);
    const f = await N.executar(ctx(b), 'criar_tarefa', { titulo: 'Pagar o gás', repetir: true });
    expect(f.isError).toBe(false);
    expect(b.tabelas.tasks).toHaveLength(2);
  });
  test('outro dia não é duplicado', async () => {
    const b = bancoFalso(base({ tasks: [tarefa(T1, 'Pagar o gás')] }));
    await N.executar(ctx(b), 'criar_tarefa', { titulo: 'Pagar o gás', dia: '2026-12-20' });
    expect(b.tabelas.tasks).toHaveLength(2);
  });
  test('gasto igual repetido (mesmo nome, valor e dia) não duplica', async () => {
    const b = bancoFalso(base({ expenses: [{ id: T2, household_id: CASA, user_id: EU, title: 'Padaria', amount: 12.5, day: HOJE }] }));
    const r = await N.executar(ctx(b), 'anotar_gasto', { titulo: 'Padaria', valor: 12.5 });
    expect(r.structuredContent.duplicado).toBe(true);
    expect(b.tabelas.expenses).toHaveLength(1);
  });
});

describe('executar: fazer_varios', () => {
  const tres = () => bancoFalso(base({ tasks: [tarefa(T1, 'A'), tarefa(T2, 'B'), tarefa(T3, 'C')], completions: [] }));
  test('3 apagar: primeiro a prévia com código, nada apagado', async () => {
    const b = tres();
    const acoes = [T1, T2, T3].map(id => ({ ferramenta: 'apagar_tarefa', argumentos: { tarefa_id: id } }));
    const p = await N.executar(ctx(b), 'fazer_varios', { acoes });
    expect(p.structuredContent.previa).toBe(true);
    expect(p.structuredContent.codigo).toMatch(/^[0-9A-F]{6}$/);
    expect(b.tabelas.tasks).toHaveLength(3);
    const errado = await N.executar(ctx(b), 'fazer_varios', { acoes, codigo_confirmacao: '000000' });
    expect(errado.structuredContent.previa).toBe(true);
    const r = await N.executar(ctx(b), 'fazer_varios', { acoes, codigo_confirmacao: p.structuredContent.codigo });
    expect(r.structuredContent.previa).toBe(false);
    expect(r.structuredContent.resultados.every((x: any) => x.ok)).toBe(true);
    expect(b.tabelas.tasks).toHaveLength(0);
    expect(b.tabelas.h2_registro).toHaveLength(3);
  });
  test('o código não serve para outra lista', async () => {
    const b = tres();
    const acoes = [T1, T2, T3].map(id => ({ ferramenta: 'apagar_tarefa', argumentos: { tarefa_id: id } }));
    const p = await N.executar(ctx(b), 'fazer_varios', { acoes });
    const outra = [T1, T2].map(id => ({ ferramenta: 'apagar_tarefa', argumentos: { tarefa_id: id } })).concat([{ ferramenta: 'concluir_tarefa', argumentos: { tarefa_id: T3 } }]);
    const r = await N.executar(ctx(b), 'fazer_varios', { acoes: outra, codigo_confirmacao: p.structuredContent.codigo });
    expect(r.structuredContent.previa).toBe(true);
    expect(b.tabelas.tasks).toHaveLength(3);
  });
  test('criar vários não pede prévia; cada um com o próprio resultado', async () => {
    const b = bancoFalso(base({ tasks: [tarefa(T1, 'A')] }));
    const r = await N.executar(ctx(b), 'fazer_varios', { acoes: [{ ferramenta: 'criar_tarefa', argumentos: { titulo: 'X' } }, { ferramenta: 'criar_tarefa', argumentos: { titulo: 'A' } }, { ferramenta: 'criar_tarefa', argumentos: { titulo: 'Y' } }] });
    expect(r.structuredContent.previa).toBe(false);
    expect(r.structuredContent.resultados.map((x: any) => x.ok)).toEqual([true, true, true]);
    expect(r.structuredContent.resultados[1].texto).toContain('Já existe');
    expect(b.tabelas.tasks).toHaveLength(3);
  });
  test('menos de 3 mudanças: cada uma precisa do próprio confirmado', async () => {
    const b = tres();
    const r = await N.executar(ctx(b), 'fazer_varios', { acoes: [{ ferramenta: 'apagar_tarefa', argumentos: { tarefa_id: T1 } }] });
    expect(r.structuredContent.resultados[0].ok).toBe(false);
    expect(b.tabelas.tasks).toHaveLength(3);
  });
  test('não aceita fazer_varios dentro, ver_casas, bloco que não existe ou mais de 20', async () => {
    const b = tres();
    for (const f of ['fazer_varios', 'ver_casas', 'sql']) {
      const r = await N.executar(ctx(b), 'fazer_varios', { acoes: [{ ferramenta: f, argumentos: {} }] });
      expect(r.isError).toBe(true);
    }
    const muitas = Array.from({ length: 21 }, () => ({ ferramenta: 'ver_dia', argumentos: {} }));
    expect((await N.executar(ctx(b), 'fazer_varios', { acoes: muitas })).isError).toBe(true);
  });
  test('parar_no_erro para no primeiro erro', async () => {
    const b = tres();
    const r = await N.executar(ctx(b), 'fazer_varios', { parar_no_erro: true, acoes: [{ ferramenta: 'concluir_tarefa', argumentos: { tarefa_id: 'nada disso' } }, { ferramenta: 'criar_tarefa', argumentos: { titulo: 'Z' } }] });
    expect(r.structuredContent.resultados).toHaveLength(1);
    expect(b.tabelas.tasks).toHaveLength(3);
  });
});

describe('executar: trocar_lista', () => {
  const lista = () => bancoFalso(base({
    shopping_items: ['Arroz', 'Feijão', 'Café', 'Leite'].map((t, i) => ({ id: `s${i}`, household_id: CASA, title: t, quantity: null, checked: false })).concat([{ id: 'sx', household_id: CASA, title: 'Pão', quantity: null, checked: true }]),
  }));
  test('limpar 4 pede a prévia; com o código limpa só o que falta comprar', async () => {
    const b = lista();
    const p = await N.executar(ctx(b), 'trocar_lista', { acao: 'limpar' });
    expect(p.structuredContent.previa).toBe(true);
    expect(b.tabelas.shopping_items).toHaveLength(5);
    const r = await N.executar(ctx(b), 'trocar_lista', { acao: 'limpar', codigo_confirmacao: p.structuredContent.codigo });
    expect(r.isError).toBe(false);
    expect(b.tabelas.shopping_items.map(x => x.title)).toEqual(['Pão']);
    expect(b.tabelas.h2_registro).toHaveLength(1);
  });
  test('substituir mexe só no que muda (2 saem: sem prévia)', async () => {
    const b = lista();
    const r = await N.executar(ctx(b), 'trocar_lista', { acao: 'substituir', itens: [{ nome: 'arroz' }, { nome: 'Café', quantidade: '2' }, { nome: 'Ovos' }] });
    expect(r.isError).toBe(false);
    const abertos = b.tabelas.shopping_items.filter(x => !x.checked).map(x => x.title).sort();
    expect(abertos).toEqual(['Arroz', 'Café', 'Ovos']);
    expect(b.tabelas.shopping_items.find(x => x.title === 'Café')!.quantity).toBe('2');
    expect(b.tabelas.shopping_items.find(x => x.title === 'Ovos')).toMatchObject({ added_by: EU, checked: false });
  });
  test('lista igual: nada muda', async () => {
    const b = bancoFalso(base({ shopping_items: [{ id: 's', household_id: CASA, title: 'Arroz', quantity: null, checked: false }] }));
    const r = await N.executar(ctx(b), 'trocar_lista', { acao: 'substituir', itens: [{ nome: 'Arroz' }] });
    expect(textoDe(r)).toContain('nada mudou');
    expect(b.log).toHaveLength(0);
  });
  test('outra lista que não existe', async () => {
    const r = await N.executar(ctx(bancoFalso(base({ shop_others: [] }))), 'trocar_lista', { acao: 'limpar', lista: 'Farmácia' });
    expect(r.isError).toBe(true);
  });
});

describe('executar: chave_pedido (idempotência)', () => {
  test('a mesma chave não cria de novo e devolve a resposta guardada', async () => {
    const b = bancoFalso(base({ tasks: [], h2_pedidos: [] }));
    const r1 = await N.executar(ctx(b), 'criar_tarefa', { titulo: 'Varrer', chave_pedido: 'pedido-123' });
    expect(r1.isError).toBe(false);
    const r2 = await N.executar(ctx(b), 'criar_tarefa', { titulo: 'Varrer', repetir: true, chave_pedido: 'pedido-123' });
    expect(textoDe(r2)).toContain('Já feito antes');
    expect(b.tabelas.tasks).toHaveLength(1);
  });
  test('chave inválida recusa; pedido que deu erro libera a chave', async () => {
    const b = bancoFalso(base({ tasks: [], h2_pedidos: [] }));
    expect((await N.executar(ctx(b), 'criar_tarefa', { titulo: 'X', chave_pedido: 'a b' })).isError).toBe(true);
    const e = await N.executar(ctx(b), 'criar_tarefa', { titulo: '', chave_pedido: 'pedido-erro' });
    expect(e.isError).toBe(true);
    expect(b.tabelas.h2_pedidos).toHaveLength(0);
  });
  test('a prévia não fecha a chave: o mesmo pedido com o código faz de verdade', async () => {
    const b = bancoFalso(base({ tasks: [tarefa(T1, 'A'), tarefa(T2, 'B'), tarefa(T3, 'C')], h2_pedidos: [] }));
    const acoes = [T1, T2, T3].map(id => ({ ferramenta: 'apagar_tarefa', argumentos: { tarefa_id: id } }));
    const p = await N.executar(ctx(b), 'fazer_varios', { acoes, chave_pedido: 'lote-0001' });
    expect(p.structuredContent.previa).toBe(true);
    expect(b.tabelas.h2_pedidos).toHaveLength(0);
    const r = await N.executar(ctx(b), 'fazer_varios', { acoes, chave_pedido: 'lote-0001', codigo_confirmacao: p.structuredContent.codigo });
    expect(r.structuredContent.previa).toBe(false);
    expect(b.tabelas.tasks).toHaveLength(0);
    const de = await N.executar(ctx(b), 'fazer_varios', { acoes, chave_pedido: 'lote-0001', codigo_confirmacao: p.structuredContent.codigo });
    expect(textoDe(de)).toContain('Já feito antes');
  });
  test('pedido em andamento (sem resposta ainda) não roda de novo', async () => {
    const b = bancoFalso(base({ tasks: [], h2_pedidos: [{ owner_id: EU, chave: 'pedido-999', bloco: 'criar_tarefa', resposta: null }] }));
    const r = await N.executar(ctx(b), 'criar_tarefa', { titulo: 'Y', chave_pedido: 'pedido-999' });
    expect(textoDe(r)).toContain('já está sendo feito');
    expect(b.tabelas.tasks).toHaveLength(0);
  });
});

describe('executar: desfazer', () => {
  beforeAll(() => N.usarDesfazer(async (c: any, nome: string) => (nome === 'criar_tarefa' ? async () => ({ bloco: 'apagar_tarefa', args: { tarefa_id: c.criado } }) : null)));
  test('criar guarda o caminho de volta; desfazer apaga e não desfaz duas vezes', async () => {
    const b = bancoFalso(base({ tasks: [] }));
    await N.executar(ctx(b), 'criar_tarefa', { titulo: 'Regar' });
    expect(b.tabelas.tasks).toHaveLength(1);
    expect(b.tabelas.h2_registro[0].desfazer).toMatchObject({ bloco: 'apagar_tarefa', casa: CASA });
    const v = await N.executar(ctx(b), 'ver_registro', {});
    expect(v.structuredContent.registro[0].pode_desfazer).toBe(true);
    expect((await N.executar(ctx(b), 'desfazer', {})).isError).toBe(true); // sem confirmado
    const d = await N.executar(ctx(b), 'desfazer', { confirmado: true });
    expect(d.isError).toBe(false);
    expect(b.tabelas.tasks).toHaveLength(0);
    const id = b.tabelas.h2_registro[0].id;
    const de = await N.executar(ctx(b), 'desfazer', { registro_id: '00000000-0000-4000-8000-000000000000', confirmado: true });
    expect(de.isError).toBe(true);
    expect(b.tabelas.h2_registro.find(x => x.id === id)!.desfeito_em).toBeTruthy();
  });
  test('o desfazer só roda na casa da mudança', async () => {
    const b = bancoFalso(base({ tasks: [tarefa(T1, 'A')], h2_registro: [{ id: T4, owner_id: EU, resumo: 'Mudou o plano', desfazer: { bloco: 'apagar_tarefa', args: { tarefa_id: T1 }, casa: OUTRA }, desfeito_em: null }] }));
    const c = { ...ctx(b), casas: [{ id: CASA, name: 'Casa' }, { id: OUTRA, name: 'Praia' }] };
    const r = await N.executar(c, 'desfazer', { confirmado: true });
    expect(r.isError).toBe(true);
    expect(textoDe(r)).toContain('Praia');
    expect(b.tabelas.tasks).toHaveLength(1);
    expect(b.tabelas.h2_registro[0].desfeito_em).toBeNull();
  });
  test('o desfazer só roda bloco do conector', () => {
    expect(N.voltaValida({ bloco: 'apagar_tarefa', args: {} })).toBe(true);
    expect(N.voltaValida({ bloco: 'restaurar_rotina', args: {} })).toBe(true);
    for (const b of ['fazer_varios', 'desfazer', 'sql', 'executar']) expect(N.voltaValida({ bloco: b, args: {} })).toBe(false);
    expect(N.voltaValida({ bloco: 'apagar_tarefa', args: [] })).toBe(false);
  });
  test('o registro de outra pessoa não se desfaz', async () => {
    const b = bancoFalso(base({ tasks: [tarefa(T1, 'A')], h2_registro: [{ id: T4, owner_id: ANA, resumo: 'x', desfazer: { bloco: 'apagar_tarefa', args: { tarefa_id: T1 } }, desfeito_em: null }] }));
    const r = await N.executar(ctx(b), 'desfazer', { confirmado: true });
    expect(r.isError).toBe(true);
    expect(b.tabelas.tasks).toHaveLength(1);
  });
});

describe('executar: ver_registro e segurança', () => {
  test('só o registro da própria pessoa', async () => {
    const b = bancoFalso(base({
      h2_registro: [
        { owner_id: EU, bloco: 'criar_tarefa', resumo: 'Criou a tarefa X', cliente: 'abc', created_at: '2026-12-12T10:00:00Z' },
        { owner_id: ANA, bloco: 'criar_tarefa', resumo: 'Segredo da Ana', cliente: 'abc', created_at: '2026-12-12T11:00:00Z' },
        { owner_id: EU, bloco: 'pagar_conta', resumo: 'Pagou a luz', cliente: 'homya-chat', created_at: '2026-12-12T12:00:00Z' },
      ],
    }));
    const r = await N.executar(ctx(b), 'ver_registro', {});
    expect(textoDe(r)).not.toContain('Segredo');
    expect(r.structuredContent.registro).toHaveLength(2);
    expect(textoDe(r)).toContain('Mya no app');
    const so = await N.executar(ctx(b), 'ver_registro', { bloco: 'pagar_conta' });
    expect(so.structuredContent.registro).toHaveLength(1);
  });
  test('bloco desconhecido', async () => {
    const r = await N.executar(ctx(bancoFalso({})), 'executar_sql', { sql: 'select 1' });
    expect(r.isError).toBe(true);
  });
});

/* ---------------- os pets da casa (v229, DEC-M-138) ---------------- */
describe('executar: pets', () => {
  const P1 = 'cccccccc-0000-4000-8000-000000000001';
  const mel = (mais: Linha = {}) => ({ id: P1, household_id: CASA, name: 'Mel', kind: 'cao', private: false, food_days: 30, food_since: '2026-12-01', created_by: EU, ...mais });
  test('pet novo já vem com os lembretes de sempre, ligados a ele', async () => {
    const b = bancoFalso(base({ pets: [], tasks: [] }));
    const r = await N.executar(ctx(b), 'salvar_pet', { nome: 'Mel', tipo: 'cao' });
    expect(r.isError).toBe(false);
    expect(b.tabelas.pets).toHaveLength(1);
    const id = b.tabelas.pets[0].id;
    expect(b.tabelas.tasks.length).toBeGreaterThanOrEqual(4);
    expect(b.tabelas.tasks.every(t => (t.opts as any).pet.p === id && String(t.title).endsWith(' · Mel'))).toBe(true);
    expect(b.tabelas.tasks.some(t => t.recurrence_days === 365)).toBe(true);
  });
  test('peixe não ganha lembrete; sem nome é recusado', async () => {
    const b = bancoFalso(base({ pets: [], tasks: [] }));
    await N.executar(ctx(b), 'salvar_pet', { nome: 'Nemo', tipo: 'peixe' });
    expect(b.tabelas.tasks).toHaveLength(0);
    expect((await N.executar(ctx(b), 'salvar_pet', { tipo: 'gato' })).isError).toBe(true);
  });
  test('"dei banho na Mel, 60 reais": marca o banho e anota o gasto em Pet, ligado ao pet', async () => {
    const b = bancoFalso(base({ pets: [mel()], tasks: [tarefa(T1, 'Banho · Mel', { opts: { pet: { p: P1, k: 'banho' } }, recurrence_days: 15 })], expenses: [] }), { complete_task: () => ({ data: null, error: null }) });
    const r = await N.executar(ctx(b), 'cuidado_do_pet_feito', { pet_id: 'mel', tipo: 'banho', valor: 60 });
    expect(r.isError).toBe(false);
    expect(textoDe(r)).toContain('Banho · Mel');
    expect(b.tabelas.expenses).toEqual([expect.objectContaining({ pet_id: P1, amount: 60, category: '🐶 Pet', user_id: EU, day: HOJE })]);
  });
  test('ver_pets mostra o cuidado, a ração e o gasto do mês', async () => {
    const b = bancoFalso(base({ pets: [mel()], tasks: [tarefa(T1, 'Vacina V10 · Mel', { opts: { pet: { p: P1, k: 'vacina' } }, due_date: '2026-12-10', recurrence_days: 365 })], expenses: [{ id: T2, household_id: CASA, pet_id: P1, amount: 60, day: HOJE }] }));
    const r = await N.executar(ctx(b), 'ver_pets', {});
    const [p] = r.structuredContent.pets;
    expect(p.cuidados[0]).toEqual(expect.objectContaining({ tarefa_id: T1, cuidado: 'Vacina V10', atrasado: true }));
    expect(p.racao_acaba_em_dias).toBe(19);
    expect(p.gasto_no_mes).toBe(60);
  });
  test('comprei ração: conta de hoje e o pet de outra casa não aparece', async () => {
    const b = bancoFalso(base({ pets: [mel(), mel({ id: T9, household_id: OUTRA })], expenses: [] }));
    await N.executar(ctx(b), 'comprei_racao', { pet_id: P1, valor: 189.9, dias: 40 });
    expect(b.tabelas.pets[0]).toEqual(expect.objectContaining({ food_since: HOJE, food_days: 40, food_price: 189.9 }));
    expect(b.tabelas.expenses).toHaveLength(1);
    expect((await N.executar(ctx(b), 'comprei_racao', { pet_id: T9 })).isError).toBe(true);
  });
});
