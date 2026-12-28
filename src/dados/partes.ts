/* A leitura da casa em partes (como PARTS em js/core.js do PWA): cada parte faz uma ou duas consultas e devolve só os campos dela.
   Ao abrir sem cópia, relê todas; depois, só as que uma gravação, um aviso do tempo real ou a volta ao app disseram que mudaram
   (regras em regras/leitura.ts). Parte que falhou (sem internet, banco recusou) não volta: a tela fica com o que já tinha. */
import { hojeStr, mesChave, somarDias, somarMeses } from '@/lib/datas';
import { supabase } from './supabase';
import type { Perfil, TudoDaCasa } from './dados';
import type { Compra, Frequente, ItemCompra, ItemLista, Ordens, ListaPronta, OutroItem, DiaMercado, PrecoVisto } from './regras/compras';
import type { Abastecimento, Carro, ItemCarro } from './regras/carro';
import type { Acerto, Aporte, BolsoCfg, Extra, Gasto, ParteConta, Renda } from './regras/dinheiro';
import type { Lancamento, Objetivo } from './regras/guardar';
import type { PlanoDinheiro } from './regras/plano';
import type { Conclusao, Conta, Dados, Pagamento, Tarefa } from './regras/hoje';
import { SAIU_DO_APP, vaiEmHabitos, type Entrada, type Habito } from './regras/habitos/base';
import type { NotaSemana } from './regras/habitos/mes';
import type { Presente, Stats } from './regras/perfil';
import { infoDe, type Recado, type Voto } from './regras/casa';
import type { Estoque, Missao } from './regras/pontos';
import type { Dupla } from './regras/habitos/dupla';
import type { Nota } from './regras/notas';
import type { Filme, ParteDoFilme } from './regras/filmes';
import type { Prato, Receita } from './regras/cardapio';
import type { GastoPet, Pet } from './regras/pets';
import type { ModeloTarefa } from './regras/tarefas';
import type { Tela } from './regras/telas';
import { lerNivoHoje, ondeValido } from './regras/hojeJunto';

type Pedaco = Partial<Omit<TudoDaCasa, 'perfil'>>;
type Resp = { data: unknown; error: unknown };
/* null: a parte falhou (fica a anterior) */
type Parte = (casaId: string) => Promise<Pedaco | null>;

/* o banco devolve no máximo 1000 linhas por pedido: as tabelas que passam disso vêm em partes (allRows do PWA) */
async function todas<T>(mk: () => { range: (a: number, b: number) => PromiseLike<{ data: T[] | null; error: unknown }> }, max = 20000) {
  const out: T[] = [];
  for (let a = 0; a < max; a += 1000) {
    const r = await mk().range(a, a + 999);
    if (r.error) return { data: null, error: r.error };
    out.push(...(r.data ?? []));
    if ((r.data ?? []).length < 1000) break;
  }
  return { data: out, error: null };
}

/* uma consulta → um campo */
const uma =
  <T>(q: () => PromiseLike<Resp>, f: (rows: T) => Pedaco): Parte =>
  async () => {
    const r = await Promise.resolve(q()).then(
      x => x,
      () => null,
    );
    if (!r || r.error) return null;
    return f((r.data ?? []) as T);
  };
const dia = (x: unknown) => String(x).slice(0, 10);
const num = (x: unknown) => (x == null ? null : Number(x));

async function lerMetas(): Promise<Pedaco | null> {
  const [g, e] = await Promise.all([
    supabase
      .from('goals')
      .select('id,title,emoji,kind,target,start_value,unit,period,due,private,contrib,contributors,bill_id,task_title,steps,status,done_at,created_by,created_at,sleep,cfg')
      .order('created_at'),
    todas(() => supabase.from('goal_entries').select('id,goal_id,user_id,amount,note,on_day,created_at,info').order('on_day').order('id')),
  ]).catch(() => [null, null]);
  if (!g || g.error || !e || e.error) return null;
  const metas = ((g.data ?? []) as Habito[]).map(x => ({ ...x, target: num(x.target), start_value: num(x.start_value), due: x.due ? dia(x.due) : null }));
  const objetivos: Objetivo[] = metas.filter(x => x.kind === 'save' || x.kind === 'debt');
  const deGuardar = new Set(objetivos.map(x => x.id));
  const sairam = new Set(metas.filter(x => SAIU_DO_APP.includes(x.kind)).map(x => x.id)); // os registros do humor (DEC-M-200) ficam no banco
  const entradas = ((e.data ?? []) as Entrada[]).map(x => ({ ...x, amount: Number(x.amount), on_day: dia(x.on_day) }));
  return {
    objetivos,
    lancamentos: entradas.filter(x => deGuardar.has(x.goal_id)).map(({ info: _, ...x }) => x as Lancamento),
    habitos: metas.filter(vaiEmHabitos), // os projetos (steps) e as metas vêm junto: moram em Tarefas › Projetos e em Metas; o Ctx dos hábitos tira
    entradas: entradas.filter(x => !deGuardar.has(x.goal_id) && !sairam.has(x.goal_id)),
  };
}

/* todos os pagamentos das contas ligadas a um objetivo de Guardar e quitar (os de antes dos 12 meses também contam) */
async function lerGuardarPagos(): Promise<Pedaco | null> {
  const g = await Promise.resolve(supabase.from('goals').select('bill_id').in('kind', ['save', 'debt']).not('bill_id', 'is', null)).then(
    x => x,
    () => null,
  );
  if (!g || g.error) return null;
  const ligadas = [...new Set(((g.data ?? []) as { bill_id: string }[]).map(x => x.bill_id))];
  if (!ligadas.length) return { pagamentosGuardar: [] };
  const pg = await Promise.resolve(supabase.from('bill_payments').select('id,bill_id,month,amount,paid,paid_by,paid_on').in('bill_id', ligadas).limit(5000)).then(
    x => x,
    () => null,
  );
  if (!pg || pg.error) return null;
  return { pagamentosGuardar: ((pg.data ?? []) as Pagamento[]).map(x => ({ ...x, amount: Number(x.amount), month: dia(x.month) })) };
}

export const PARTES: Record<string, Parte> = {
  /* as feitas nos últimos 90 dias, como no PWA: a data de criação delas decide se a conclusão foi rápida (os pontos válidos) */
  tarefas: async () => {
    const r = await todas(() => supabase.from('tasks').select('*').or(`status.eq.open,completed_at.gte.${somarDias(hojeStr(), -90)}`).order('due_date').order('id')).catch(() => null);
    return r && !r.error ? { tarefas: (r.data ?? []) as Tarefa[] } : null;
  },
  conclusoes: async () => {
    const r = await todas(() =>
      supabase
        .from('completions')
        .select('id,task_id,title,user_id,completed_at,logged_by,points,on_time,minutes,private,held')
        .gte('completed_at', somarDias(hojeStr(), -120))
        .order('completed_at', { ascending: false })
        .order('id'),
    ).catch(() => null);
    return r && !r.error ? { conclusoes: (r.data ?? []) as Conclusao[] } : null;
  },
  contas: uma<Conta[]>(
    () => supabase.from('bills').select('*').order('due_day'),
    b => ({ contas: b.map(x => ({ ...x, amount: num(x.amount) })) }),
  ),
  /* uma consulta só para os dois: Finanças usa os mesmos 12 meses (as atrasadas); a Harmonia, 12 meses com a data em que foram marcados */
  pagamentos: uma<(Pagamento & { created_at: string | null })[]>(
    () => supabase.from('bill_payments').select('id,bill_id,month,amount,paid,paid_by,paid_on,left_unpaid,created_at').gte('month', somarMeses(mesChave(), -12)).limit(5000),
    p => {
      const todos = p.map(x => ({ ...x, amount: Number(x.amount), month: dia(x.month) }));
      const mes0 = somarMeses(mesChave(), -12); // as atrasadas acompanham até 12 meses
      return { pagamentosHarmonia: todos, pagamentos: todos.filter(x => x.month >= mes0).map(({ created_at: _, ...x }) => x as Pagamento) };
    },
  ),
  guardarPagos: lerGuardarPagos,
  compromissos: uma<Dados['compromissos']>(
    () => supabase.from('events').select('id,title,on_day,at_time,end_day,private,created_by,yearly').order('on_day').limit(1000),
    e => ({ compromissos: e }),
  ),
  /* members: tudo, para a foto (v155) vir quando a coluna existir */
  membros: uma<Dados['membros']>(
    () => supabase.from('members').select('*').order('created_at'),
    m => ({ membros: m }),
  ),
  compras: uma<ItemLista[]>(
    () => supabase.from('shopping_items').select('id,title,quantity,checked,checked_at,price,brand,added_by,created_at').order('created_at').limit(800),
    s => ({ compras: s.map(x => ({ ...x, price: num(x.price) })) }),
  ),
  frequentes: async () => {
    const [f, e] = await Promise.all([
      supabase.from('shopping_templates').select('id,title,quantity,uses,repeat_days,repeat_next,repeat_ask,stock,stock_at').order('uses', { ascending: false }).limit(300),
      supabase.from('shopping_templates').select('title,stock,stock_at').not('stock', 'is', null).limit(500),
    ]).catch(() => [null, null]);
    if (!f || f.error || !e || e.error) return null;
    return { frequentes: (f.data ?? []) as Frequente[], estoque: (e.data ?? []) as Estoque[] };
  },
  idas: uma<(Compra & { purchase_items?: ItemCompra[] })[]>(
    () =>
      supabase
        .from('purchases')
        .select('id,purchased_on,store,total,item_count,priced_count,created_by,created_at,discount,cnpj,private,pocket,purchase_items(id,purchase_id,title,quantity,price,brand,ean,code,added_by)')
        .order('purchased_on', { ascending: false })
        .limit(80),
    brutas => ({
      idas: brutas.map(({ purchase_items: _, ...x }) => ({ ...x, purchased_on: dia(x.purchased_on), total: Number(x.total), discount: num(x.discount) })),
      itensIdas: brutas.flatMap(x => x.purchase_items ?? []).map(x => ({ ...x, price: num(x.price) })),
    }),
  ),
  outros: uma<OutroItem[]>(
    () => supabase.from('shop_others').select('id,list,title,price,link,done,done_at,created_by,created_at,repeat_days,repeat_until,private,room').order('created_at').limit(1000),
    o => ({ outros: o.map(x => ({ ...x, price: num(x.price) })) }),
  ),
  /* as listas prontas, que existem mesmo vazias (v209, Gus 10/12/2026). Sem a tabela no banco (antes de colar a v209), fica vazia
     em vez de falhar: uma parte que falha deixaria a casa "carregando" para sempre */
  listas: async () => {
    const r = await Promise.resolve(supabase.from('shop_lists').select('id,name,private,created_by').order('created_at').limit(200)).then(
      x => x,
      () => null,
    );
    if (r && r.error && /PGRST205|42P01/.test(String(r.error.code))) return { listasProntas: [] };
    if (!r || r.error) return null;
    return { listasProntas: (r.data ?? []) as ListaPronta[] };
  },
  casa: async casaId => {
    const r = await Promise.resolve(supabase.from('households').select('*').eq('id', casaId).maybeSingle()).then(
      x => x,
      () => null,
    );
    if (!r || r.error) return null;
    const casa = (r.data ?? {}) as Record<string, unknown>;
    const fx = casa.fx as { USD?: number; EUR?: number; at?: string } | null;
    return {
      mercado: {
        valor: num(casa.market_budget),
        periodo: (casa.market_budget_period as string) ?? null,
        extra: num(casa.market_budget_extra),
        extraDesde: (casa.market_budget_extra_from as string) ?? null,
        loja: (casa.market_store as string) ?? null,
        dia: casa.market_day ? dia(casa.market_day) : null,
        hora: (casa.market_time as string) ?? null,
        repete: (casa.market_repeat as DiaMercado['repete']) ?? null,
        val: num(casa.market_repeat_val),
        ordens: (casa.aisle_orders as Ordens) ?? null,
      },
      cotacaoCasa: fx && (fx.USD || fx.EUR) ? { USD: fx.USD ? Number(fx.USD) : undefined, EUR: fx.EUR ? Number(fx.EUR) : undefined, at: fx.at } : null,
      planoDinheiro: (casa.money_plan as PlanoDinheiro | null) ?? null,
      casa: infoDe(casa),
    };
  },
  secoes: uma<{ key: string; aisle: string }[]>(
    () => supabase.from('shop_aisles').select('key,aisle'),
    s => ({ secoes: Object.fromEntries(s.map(x => [x.key, x.aisle])) }),
  ),
  eans: uma<{ ean: string; title: string }[]>(
    () => supabase.from('shop_eans').select('ean,title').limit(2000),
    e => ({ eans: Object.fromEntries(e.map(x => [x.ean, x.title])) }),
  ),
  /* o preço visto num mercado sem ter comprado ali (v168, Gus 01/11) */
  vistos: uma<PrecoVisto[]>(
    () => supabase.from('store_prices').select('pkey,skey,title,store,price,quantity,seen_on').order('seen_on', { ascending: false }).limit(3000),
    v => ({ precosVistos: v.map(x => ({ ...x, price: Number(x.price) })) }),
  ),
  gastos: uma<Gasto[]>(
    () =>
      supabase
        .from('expenses')
        .select('id,user_id,title,amount,category,day,private,pocket,bill_id,created_at,split,split_parts,review,parcela')
        .gte('day', somarMeses(mesChave(), -4))
        .order('day', { ascending: false })
        .limit(3000),
    g => ({ gastos: g.map(x => ({ ...x, amount: Number(x.amount), day: dia(x.day) })) }),
  ),
  /* com as fontes de renda (v217); antes da v217 no banco, sem elas (a coluna não existe e a leitura não pode falhar) */
  rendas: async () => {
    const ler = (cols: string) => Promise.resolve(supabase.from('incomes').select(cols)).then(x => x, () => null);
    let r = await ler('user_id,amount,shared,currency,months,sources');
    if (!r || r.error) r = await ler('user_id,amount,shared,currency,months');
    if (!r || r.error) return null;
    return { rendas: ((r.data ?? []) as unknown as Renda[]).map(x => ({ ...x, amount: Number(x.amount) })) };
  },
  /* o plano das dívidas da pessoa (money_coach, v217; sem a tabela, fica vazio) */
  coach: async () => {
    const r = await Promise.resolve(supabase.from('money_coach').select('user_id,data').limit(1)).then(x => x, () => null);
    const row = r && !r.error ? ((r.data ?? [])[0] as { data?: Record<string, unknown> } | undefined) : undefined;
    return { coach: row?.data ?? null };
  },
  /* sem a tabela (antes da v174) ou com erro, a lista fica vazia: os bolsos continuam saindo dos itens */
  bolsos: async () => {
    const r = await Promise.resolve(supabase.from('pockets').select('id,user_id,name,income,currency,plan').order('name')).then(
      x => x,
      () => null,
    );
    const rows = (r && !r.error ? r.data : []) as BolsoCfg[];
    return { bolsos: rows.map(x => ({ ...x, income: x.income == null ? null : Number(x.income) })) };
  },
  /* com a fonte de renda de onde caiu (v217); antes da v217, sem ela */
  extras: async () => {
    const ler = (cols: string) =>
      Promise.resolve(supabase.from('income_extras').select(cols).order('created_at', { ascending: false }).limit(2000)).then(x => x, () => null);
    const base = 'id,user_id,title,amount,currency,month,recurring,private,pocket,created_at';
    let r = await ler(`${base},source`);
    if (!r || r.error) r = await ler(base);
    if (!r || r.error) return null;
    return { extras: ((r.data ?? []) as unknown as Extra[]).map(x => ({ ...x, amount: Number(x.amount), month: dia(x.month) })) };
  },
  aportes: uma<Aporte[]>(
    () => supabase.from('house_contribs').select('user_id,amount'),
    a => ({ aportes: a.map(x => ({ ...x, amount: Number(x.amount) })) }),
  ),
  partes: uma<ParteConta[]>(
    () => supabase.from('bill_shares').select('id,bill_id,month,user_id,amount,paid_on').gte('month', somarMeses(mesChave(), -12)).limit(5000),
    p => ({ partes: p.map(x => ({ ...x, amount: Number(x.amount), month: dia(x.month) })) }),
  ),
  acertos: uma<Acerto[]>(
    () => supabase.from('settlements').select('id,user_id,other_id,inbound,amount,day').gte('day', somarMeses(mesChave(), -13)).limit(5000),
    a => ({ acertos: a.map(x => ({ ...x, amount: Number(x.amount), day: dia(x.day) })) }),
  ),
  carros: uma<Carro[]>(
    () => supabase.from('cars').select('id,name,active,private,kind,budget,budget_unit,budget_period,created_by').order('created_at'),
    c => ({ carros: c.map(x => ({ ...x, budget: num(x.budget) })) }),
  ),
  abastecimentos: uma<Abastecimento[]>(
    () =>
      supabase
        .from('fuel_logs')
        .select('id,car_id,on_day,amount,km,paid_by,created_by,created_at,fuel,price,full_tank')
        .gte('on_day', somarMeses(mesChave(), -13))
        .order('on_day')
        .limit(3000),
    a => ({ abastecimentos: a.map(x => ({ ...x, amount: Number(x.amount), price: num(x.price), km: num(x.km), on_day: dia(x.on_day) })) }),
  ),
  itensCarro: uma<ItemCarro[]>(
    () => supabase.from('car_items').select('id,car_id,title,active,every_months,every_km,warn_days,hist').order('created_at'),
    i => ({ itensCarro: i }),
  ),
  metas: lerMetas,
  notasSemana: uma<NotaSemana[]>(
    () => supabase.from('week_checks').select('user_id,week,rating,tags,updated_at').gte('week', somarDias(hojeStr(), -400)),
    n => ({ notasSemana: n.map(x => ({ ...x, week: dia(x.week), tags: x.tags || [] })) }),
  ),
  /* a semana com a IA (v203): só as da própria pessoa (RLS), as semanas que Sua semana deixa voltar (~4 meses); guardada com o resto */
  semanasIA: uma<TudoDaCasa['semanasIA']>(
    () => supabase.from('semanas_ia').select('semana,texto').gte('semana', somarDias(hojeStr(), -130)).order('semana', { ascending: false }).limit(20),
    n => ({ semanasIA: n.map(x => ({ ...x, semana: dia(x.semana) })) }),
  ),
  /* o Hoje junto com o Nivo (v241): a lista de hoje que o Nivo mandou e a ligação, só da própria pessoa (RLS). Sem a tabela no banco
     (a migração ainda não colada), fica sem ligação */
  nivo: async () => {
    const [h, l] = await Promise.all([
      Promise.resolve(supabase.from('nivo_hoje').select('id,dia,titulo,area,minutos,tipo,feito,ordem').gte('dia', somarDias(hojeStr(), -1)).order('ordem').limit(80)).catch(() => null),
      Promise.resolve(supabase.from('nivo_ligacao').select('onde').maybeSingle()).catch(() => null),
    ]);
    if (!h || !l) return null;
    const semTabela = (x: typeof h | typeof l) => !!x.error && /PGRST205|42P01/.test(String(x.error.code));
    if (semTabela(h) || semTabela(l)) return { nivoHoje: [], nivoLigacao: null };
    if (h.error || l.error) return null;
    const onde = ondeValido(l.data?.onde);
    return { nivoHoje: lerNivoHoje(h.data ?? []), nivoLigacao: onde ? { onde } : null };
  },
  metasSemana: uma<{ ws: string; goal: number }[]>(
    () => supabase.from('house_weeks').select('ws,goal').gte('ws', somarDias(hojeStr(), -120)),
    m => ({ metasSemana: Object.fromEntries(m.map(x => [dia(x.ws), Number(x.goal)])) }),
  ),
  votos: uma<Voto[]>(
    () => supabase.from('house_votes').select('*').eq('status', 'open'),
    v => ({ votos: v }),
  ),
  recados: uma<Recado[]>(
    () => supabase.from('house_posts').select('id,user_id,body,created_at').gte('created_at', somarDias(hojeStr(), -30)).order('created_at', { ascending: false }).limit(40),
    r => ({ recados: r }),
  ),
  missoes: uma<Missao[]>(
    () => supabase.from('duo_missions').select('*').gte('ws', somarDias(hojeStr(), -14)),
    m => ({ missoes: m.map(x => ({ ...x, ws: dia(x.ws) })) }),
  ),
  /* as duplas de hábito (v224): o RLS já traz só as da pessoa; as que acabaram há mais de 30 dias ficam fora */
  duplas: uma<Dupla[]>(
    () => supabase.from('habit_duos').select('*').or(`status.in.(open,active),updated_at.gte.${somarDias(hojeStr(), -30)}`).limit(200),
    d => ({ duplas: d }),
  ),
  notas: uma<Nota[]>(
    () => supabase.from('notes').select('*').order('created_at').limit(1000),
    n => ({ notas: n.map(x => ({ ...x, due_on: x.due_on ? dia(x.due_on) : null })) }),
  ),
  filmes: uma<Filme[]>(
    () => supabase.from('movies').select('*').order('created_at').limit(500),
    f => ({ filmes: f.map(m => ({ ...m, genres: m.genres || [], watched_by: m.watched_by || [], watched_on: m.watched_on ? dia(m.watched_on) : null })) }),
  ),
  /* o cardápio da semana (v228): as receitas e os pratos dos últimos 30 dias em diante. Sem as tabelas no banco (antes de colar a v228),
     fica vazio em vez de falhar: uma parte que falha deixaria a casa "carregando" para sempre */
  cardapio: async () => {
    const [r, p] = await Promise.all([
      Promise.resolve(supabase.from('recipes').select('id,title,items,servings,minutes,kcal,steps,private,created_by,created_at,updated_at,info').order('created_at').limit(500)),
      Promise.resolve(supabase.from('meals').select('id,day,meal,recipe_id,title,cook,eaten,private,created_by,created_at,updated_at').gte('day', somarDias(hojeStr(), -30)).order('day').limit(1000)),
    ]).then(
      x => x,
      () => [null, null] as const,
    );
    const semTabela = (x: typeof r | typeof p) => !!x && !!x.error && /PGRST205|42P01/.test(String(x.error.code));
    if (semTabela(r) || semTabela(p)) return { receitas: [], pratos: [] };
    if (!r || r.error || !p || p.error) return null;
    return {
      receitas: (r.data ?? []).map(x => ({ ...x, items: x.items || [], info: (x.info ?? {}) as Receita['info'] })) as Receita[],
      pratos: (p.data ?? []).map(x => ({ ...x, day: dia(x.day) })) as Prato[],
    };
  },
  /* os pets da casa (v229): os pets e os gastos de cada um no último ano (a Finanças lê só 4 meses). Sem a tabela no banco (antes de
     colar a v229) fica vazio em vez de falhar, como o cardápio */
  pets: async () => {
    const [p, g] = await Promise.all([
      Promise.resolve(supabase.from('pets').select('id,name,kind,birth,weight,breed,vet,food_name,food_days,food_since,food_price,private,created_by,created_at,updated_at').order('created_at').limit(100)),
      Promise.resolve(supabase.from('expenses').select('id,pet_id,user_id,title,amount,day,private').not('pet_id', 'is', null).gte('day', somarDias(hojeStr(), -400)).order('day', { ascending: false }).limit(2000)),
    ]).then(
      x => x,
      () => [null, null] as const,
    );
    const semTabela = (x: typeof p | typeof g) => !!x && !!x.error && /PGRST205|42P01|42703|PGRST204/.test(String(x.error.code));
    if (semTabela(p) || semTabela(g)) return { pets: [], gastosPets: [] };
    if (!p || p.error || !g || g.error) return null;
    return {
      pets: (p.data ?? []).map(x => ({ ...x, weight: x.weight == null ? null : Number(x.weight), food_price: x.food_price == null ? null : Number(x.food_price), birth: x.birth ? dia(x.birth) : null, food_since: x.food_since ? dia(x.food_since) : null })) as Pet[],
      gastosPets: (g.data ?? []).map(x => ({ ...x, amount: Number(x.amount), day: dia(x.day) })) as GastoPet[],
    };
  },
  pessoasFilmes: uma<ParteDoFilme[]>(
    () => supabase.from('movie_people').select('movie_id,user_id,going,rating,updated_at').limit(3000),
    p => ({ pessoasFilmes: p }),
  ),
  /* o banco de tarefas (templates do PWA): as que a casa mais usa, sugeridas ao escrever o nome de uma nova */
  modelosTarefa: uma<ModeloTarefa[]>(
    () => supabase.from('templates').select('id,title,uses,recurrence_days,points').order('uses', { ascending: false }).limit(200),
    m => ({ modelosTarefa: m }),
  ),
};

/* o perfil vem à parte: um erro aqui não derruba o resto (fica o que já tinha) */
export async function lerPerfil(): Promise<Partial<Perfil>> {
  const [st, gi, pl, fl, pr, od, pa] = await Promise.all([
    supabase.rpc('house_stats'),
    supabase.rpc('gift_state'),
    supabase.from('user_plans').select('user_id,tier,until,lifetime,source,teste,casa'),
    supabase.from('app_config').select('key,value').eq('key', 'flags'),
    supabase.rpc('get_prefs'),
    supabase.rpc('get_orders'),
    supabase.rpc('house_parados'),
  ]).catch(() => [] as never[]);
  const o: Partial<Perfil> = {};
  if (st && !st.error && st.data) o.stats = st.data as Stats;
  if (gi && !gi.error && gi.data) {
    const g = gi.data as Presente;
    o.presente = { ...g, from: g.from ? String(g.from).slice(0, 10) : null, carry: Number(g.carry || 0), owned: (g.owned || []).map(Number), day: hojeStr() };
  }
  if (pl && !pl.error) o.planos = (pl.data ?? []) as Perfil['planos'];
  if (fl && !fl.error) o.flags = ((fl.data ?? [])[0]?.value as Record<string, unknown>) ?? {};
  if (pr && !pr.error && pr.data) {
    const p = pr.data as { hide?: string[]; rank_name?: string | null };
    /* a página O que você usa saiu (Gus 27/12/2026, DEC-M-249): Finanças (bills) e o resto escondido de antes voltam a aparecer, para
       ninguém ficar sem a parte do dinheiro e sem ter onde ligar de volta. Só o "Sem pontos" das boas-vindas (game) continua valendo */
    o.ocultos = Array.isArray(p.hide) ? p.hide.filter(x => x === 'game') : [];
    o.nomeRanking = p.rank_name ?? null;
    o.pausas = Array.isArray((p as { away?: unknown }).away) ? (p as { away: [string, string][] }).away : [];
    const gd = (p as { guide_done?: unknown }).guide_done;
    o.guias = Array.isArray(gd) ? gd.map(String) : [];
    const hf = (p as { house_feed?: unknown }).house_feed;
    o.casaFaz = hf === 'tudo' || hf === 'nada' ? hf : 'meu';
    const fc = (p as { closed?: unknown }).closed;
    o.fechados = Array.isArray(fc) ? fc.filter(Array.isArray).map(x => [String(x[0]).slice(0, 10), Number(x[1]) || 0, Number(x[2]) || 0] as [string, number, number]) : [];
  }
  if (od && !od.error && od.data) {
    const t = (od.data as { telas?: Record<string, Tela> }).telas;
    o.telas = t && typeof t === 'object' ? t : {};
  }
  if (pa && !pa.error && Array.isArray(pa.data)) o.parados = (pa.data as unknown[]).map(String);
  return o;
}

/* lê as partes pedidas ('perfil' incluído). porParte: só as que vieram; ok: nenhuma falhou */
export async function lerPartes(casaId: string, nomes: readonly string[]): Promise<{ porParte: Record<string, Pedaco>; perfil: Partial<Perfil> | null; ok: boolean }> {
  const ps = nomes.filter(n => PARTES[n]);
  const [rs, perfil] = await Promise.all([Promise.all(ps.map(n => PARTES[n](casaId).catch(() => null))), nomes.includes('perfil') ? lerPerfil() : Promise.resolve(null)]);
  const porParte: Record<string, Pedaco> = {};
  rs.forEach((r, i) => {
    if (r) porParte[ps[i]] = r;
  });
  return { porParte, perfil, ok: Object.keys(porParte).length === ps.length };
}

/* os contadores de cada tabela da casa (house_revs, v97): uma consulta pequena que diz o que mudou. null: sem resposta */
export async function lerContadores(): Promise<Record<string, number> | null> {
  const r = await Promise.resolve(supabase.rpc('house_revs')).then(
    x => x,
    () => null,
  );
  return r && !r.error && r.data && typeof r.data === 'object' ? (r.data as Record<string, number>) : null;
}

/* a lista que a tela guarda de cada tabela, para reconhecer o eco da própria gravação no tempo real */
export const LISTA_DA_TABELA: Record<string, (d: TudoDaCasa) => readonly object[]> = {
  tasks: d => d.tarefas,
  completions: d => d.conclusoes,
  bills: d => d.contas,
  bill_payments: d => d.pagamentosHarmonia,
  events: d => d.compromissos,
  members: d => d.membros,
  shopping_items: d => d.compras,
  shopping_templates: d => d.frequentes,
  purchases: d => d.idas,
  purchase_items: d => d.itensIdas,
  shop_others: d => d.outros,
  shop_lists: d => d.listasProntas,
  expenses: d => d.gastos,
  income_extras: d => d.extras,
  pockets: d => d.bolsos,
  money_coach: d => (d.coach ? [d.coach] : []),
  bill_shares: d => d.partes,
  settlements: d => d.acertos,
  cars: d => d.carros,
  fuel_logs: d => d.abastecimentos,
  car_items: d => d.itensCarro,
  goals: d => [...d.habitos, ...d.objetivos],
  goal_entries: d => [...d.entradas, ...d.lancamentos],
  house_votes: d => d.votos,
  house_posts: d => d.recados,
  duo_missions: d => d.missoes,
  habit_duos: d => d.duplas,
  notes: d => d.notas,
  movies: d => d.filmes,
  recipes: d => d.receitas,
  pets: d => d.pets,
  meals: d => d.pratos,
};
