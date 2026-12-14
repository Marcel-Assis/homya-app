/* O Supabase falso dos testes do conector (o mesmo de mcp-nucleo.test.ts, com count e contains): filtra de verdade, inclusive a casa
   e a dona, para provar o isolamento. EU é quem cria as linhas (owner_id) por padrão. */
export const EU = '22222222-2222-4222-8222-222222222222';
export type Linha = Record<string, unknown>;
type Filtro = (r: Linha) => boolean;
const comoIlike = (p: string) => new RegExp('^' + p.replace(/\\([\\%_])|([%_])|([.*+?^${}()|[\]])/g, (_m, esc, cur, re) => (esc ? esc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : cur === '%' ? '.*' : cur === '_' ? '.' : '\\' + re)) + '$', 'i');
/* "opts->pet->>p" lê dentro do JSON, como o PostgREST */
const campo = (r: Linha, c: string): unknown => c.split(/->>?/).reduce<unknown>((v, k) => (v == null ? v : (v as Linha)[k]), r);
export function bancoFalso(tabelas: Record<string, Linha[]>, rpcs: Record<string, (a: Linha) => { data: unknown; error: unknown }> = {}) {
  const log: { tabela: string; op: string; valor?: unknown }[] = [];
  let seq = 0;
  class Q {
    op = 'select';
    valor: unknown;
    fs: Filtro[] = [];
    um: 'maybe' | 'single' | null = null;
    constructor(public tabela: string) {}
    contou = false;
    select(_c?: string, o?: { count?: string; head?: boolean }) {
      if (o?.count) this.contou = true;
      return this;
    }
    insert(v: unknown) { this.op = 'insert'; this.valor = v; return this; }
    update(v: unknown) { this.op = 'update'; this.valor = v; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(c: string, v: unknown) { this.fs.push(r => campo(r, c) === v); return this; }
    neq(c: string, v: unknown) { this.fs.push(r => r[c] !== v); return this; }
    is(c: string, _v: null) { this.fs.push(r => r[c] == null); return this; }
    not(c: string, _op: string, _v: null) { this.fs.push(r => campo(r, c) != null); return this; }
    contains(c: string, v: Linha) { this.fs.push(r => Object.entries(v).every(([k, x]) => (r[c] as Linha | null)?.[k] === x)); return this; }
    in(c: string, v: unknown[]) { this.fs.push(r => v.includes(r[c])); return this; }
    ilike(c: string, p: string) { const re = comoIlike(p); this.fs.push(r => re.test(String(r[c] ?? ''))); return this; }
    gte(c: string, v: string) { this.fs.push(r => String(r[c]) >= v); return this; }
    lte(c: string, v: string) { this.fs.push(r => String(r[c]) <= v); return this; }
    lt(c: string, v: string) { this.fs.push(r => String(r[c]) < v); return this; }
    or() { return this; }
    ordem: { c: string; asc: boolean } | null = null;
    order(c: string, o?: { ascending?: boolean }) { this.ordem ??= { c, asc: o?.ascending !== false }; return this; }
    limit() { return this; }
    maybeSingle() { this.um = 'maybe'; return this; }
    single() { this.um = 'single'; return this; }
    then(ok: (x: { data: unknown; error: unknown; count?: number }) => unknown) {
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
      else {
        data = t.filter(bate);
        const o = this.ordem;
        if (o) data = [...(data as Linha[])].sort((a, b) => (String(a[o.c] ?? '') < String(b[o.c] ?? '') ? -1 : String(a[o.c] ?? '') > String(b[o.c] ?? '') ? 1 : 0) * (o.asc ? 1 : -1));
      }
      if (this.op !== 'select') log.push({ tabela: this.tabela, op: this.op, valor: this.valor });
      if (this.contou) return Promise.resolve({ data: null, count: (data as Linha[]).length, error: null }).then(ok);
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
