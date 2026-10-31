/* Os dados da casa aberta: tarefas, conclusões, contas, compromissos, quem mora, a lista de compras e as últimas idas ao mercado.
   Como no PWA (PARTS em js/core.js): abre com a cópia do aparelho (funciona sem internet), relê do banco ao abrir, ao voltar
   para o app, quando outra pessoa muda algo (tempo real) e quando a fila termina de enviar. Enquanto há mudança na fila,
   a leitura do banco não passa por cima do que a pessoa acabou de fazer. Toda gravação vai pela fila: a tela muda na hora. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { ler, gravar } from '@/lib/guardado';
import { diaLocal, hojeStr, mesChave, somarDias, somarMeses } from '@/lib/datas';
import { anotarMinutos, chamarFuncao, gravarLinha, novoId, ouvirFila, tirarDaFila } from './fila';
import { useCotacao } from './cotacao';
import { ehRpc } from './fila-regras';
import type { Parte } from './regras/anotar';
import type { Compra, DiaMercado, Frequente, ItemCompra, ItemLista, Ordens, OutroItem, Verba } from './regras/compras';
import { carroDe, type Abastecimento, type Carro, type ItemCarro } from './regras/carro';
import { centavos, tipoDoGasto, type Acerto, type Aporte, type Cotacao, type Extra, type Gasto, type ParteConta, type Renda } from './regras/dinheiro';
import type { Lancamento, Objetivo } from './regras/guardar';
import { tipoDaConta, type PlanoDinheiro } from './regras/plano';
import { pontosDeCada, pontosEsperam, textoDeFeita } from './regras/acesso';
import { maeQueFecha, type ComoConcluir, type Conclusao, type Conta, type Dados, type ItemHoje, type Pagamento, type Tarefa } from './regras/hoje';
import { vaiEmHabitos, type Entrada, type Habito } from './regras/habitos/base';
import { marcaDoTreinoDeHoje, marcasDaTarefa } from './regras/habitos/tarefas';
import type { NotaSemana } from './regras/habitos/mes';
import { useSessao } from './sessao';
import { supabase } from './supabase';
import type { Presente, Stats } from './regras/perfil';
import { INFO_VAZIA, infoDe, type InfoCasa, type Recado, type Voto } from './regras/casa';
import type { Estoque, Missao } from './regras/pontos';
import type { Nota } from './regras/notas';
import type { Filme, ParteDoFilme } from './regras/filmes';
import type { ModeloTarefa } from './regras/tarefas';
import type { Tela } from './regras/telas';

/* compras: a lista inteira (o que falta e o que já está no carrinho); idas: as últimas compras finalizadas, com os itens delas */
export type TudoDaCasa = Dados & {
  compras: ItemLista[];
  frequentes: Frequente[];
  modelosTarefa: ModeloTarefa[];
  idas: Compra[];
  itensIdas: ItemCompra[];
  /* a verba, o Dia do mercado (dia, hora, repetir) e a ordem das seções de cada mercado (aisle_orders) */
  mercado: Verba & DiaMercado & { loja: string | null; ordens: Ordens };
  secoes: Record<string, string>;
  /* outras listas (Farmácia, Livros…), fora do mercado */
  outros: OutroItem[];
  /* código de barras → nome, o que a casa já leu */
  eans: Record<string, string>;
  /* Dinheiro: gastos do dia a dia, a renda de cada um, as entradas extras e quanto quem tem renda "só eu" põe na casa */
  gastos: Gasto[];
  rendas: Renda[];
  extras: Extra[];
  aportes: Aporte[];
  /* as partes pagas das contas divididas, os acertos entre moradores, o carro (abastecimentos e gastos que se repetem) */
  partes: ParteConta[];
  acertos: Acerto[];
  carros: Carro[];
  abastecimentos: Abastecimento[];
  itensCarro: ItemCarro[];
  /* a cotação que a casa guardou (households.fx) e o plano do dinheiro (money_plan: a divisão, a parte de cada tipo, os limites
     e mk, o mercado no acerto; src/dados/regras/plano.ts) */
  cotacaoCasa: { USD?: number; EUR?: number; at?: string } | null;
  planoDinheiro: PlanoDinheiro | null;
  /* Guardar e quitar: os objetivos de juntar dinheiro e de quitar dívida, os lançamentos deles e todos os pagamentos das contas
     ligadas (os de antes dos 4 meses que Dinheiro lê também contam no que já foi guardado) */
  objetivos: Objetivo[];
  lancamentos: Lancamento[];
  pagamentosGuardar: Pagamento[];
  /* Hábitos (a aba Eu): os hábitos e os registros de todos os prontos, e a nota de cada semana (week_checks, só a sua) */
  habitos: Habito[];
  entradas: Entrada[];
  notasSemana: NotaSemana[];
  /* o perfil: os números da casa (house_stats), a surpresa (gift_state), os planos (user_plans), as chaves do admin
     (app_config.flags) e as escolhas da pessoa (get_prefs: o que ela esconde, o nome no ranking). Sem resposta, fica o anterior */
  perfil: Perfil;
  /* a Casa: households (meta, prêmio, cômodos, regras, liga), a meta guardada de cada semana (house_weeks), as votações abertas
     (house_votes) e os recados do mural dos últimos 30 dias (house_posts) */
  casa: InfoCasa;
  metasSemana: Record<string, number>;
  votos: Voto[];
  recados: Recado[];
  /* Pontos e prêmios e Quem fez o quê: as missões em dupla desta semana e da passada (duo_missions), os pagamentos dos últimos
     12 meses com a data em que foram marcados (a Harmonia: contas da casa pagas em dia) e o que tem em casa (shopping_templates.stock) */
  missoes: Missao[];
  pagamentosHarmonia: (Pagamento & { created_at: string | null })[];
  estoque: Estoque[];
  /* Anotações (notes: as "Só eu" de outra pessoa o banco não entrega) e os Filmes da casa (movies e a parte de cada um, movie_people) */
  notas: Nota[];
  filmes: Filme[];
  pessoasFilmes: ParteDoFilme[];
};
export type Plano = { user_id: string; tier: string; until: string | null; lifetime: boolean | null };
export type Perfil = {
  stats: Stats | null;
  presente: Presente | null;
  planos: Plano[] | null;
  flags: Record<string, unknown> | null;
  ocultos: string[] | null;
  nomeRanking: string | null;
  /* a pausa por uns dias ([de, até], get_prefs.away): segura a sequência */
  pausas?: [string, string][] | null;
  /* os passos do Guia que a pessoa já fez (get_prefs.guide_done: valem para o Próximo passo) e o que ela liga em cada tela
     (Editar Hoje: user_state.orders.telas, lido por get_orders, o mesmo do PWA) */
  guias?: string[] | null;
  telas?: Record<string, Tela> | null;
  /* quem da casa não abre o app há 2 dias (house_parados, v153): só a lista, sem a data; volta a contar quando a pessoa abre */
  parados?: string[] | null;
};
export type { Tela };
const PERFIL_VAZIO: Perfil = { stats: null, presente: null, planos: null, flags: null, ocultos: null, nomeRanking: null };
const VAZIO: TudoDaCasa = {
  tarefas: [],
  conclusoes: [],
  contas: [],
  pagamentos: [],
  compromissos: [],
  membros: [],
  compras: [],
  frequentes: [],
  modelosTarefa: [],
  idas: [],
  itensIdas: [],
  mercado: { valor: null, periodo: null, loja: null, dia: null, hora: null, repete: null, val: null, ordens: null },
  secoes: {},
  outros: [],
  eans: {},
  gastos: [],
  rendas: [],
  extras: [],
  aportes: [],
  partes: [],
  acertos: [],
  carros: [],
  abastecimentos: [],
  itensCarro: [],
  cotacaoCasa: null,
  planoDinheiro: null,
  objetivos: [],
  lancamentos: [],
  pagamentosGuardar: [],
  habitos: [],
  entradas: [],
  notasSemana: [],
  perfil: PERFIL_VAZIO,
  casa: INFO_VAZIA,
  metasSemana: {},
  votos: [],
  recados: [],
  missoes: [],
  pagamentosHarmonia: [],
  estoque: [],
  notas: [],
  filmes: [],
  pessoasFilmes: [],
};

/* o perfil vem à parte: um erro aqui não derruba o resto (fica o que já tinha) */
async function lerPerfil(): Promise<Partial<Perfil>> {
  const [st, gi, pl, fl, pr, od, pa] = await Promise.all([
    supabase.rpc('house_stats'),
    supabase.rpc('gift_state'),
    supabase.from('user_plans').select('user_id,tier,until,lifetime'),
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
  if (pl && !pl.error) o.planos = (pl.data ?? []) as Plano[];
  if (fl && !fl.error) o.flags = ((fl.data ?? [])[0]?.value as Record<string, unknown>) ?? {};
  if (pr && !pr.error && pr.data) {
    const p = pr.data as { hide?: string[]; rank_name?: string | null };
    o.ocultos = Array.isArray(p.hide) ? p.hide : [];
    o.nomeRanking = p.rank_name ?? null;
    o.pausas = Array.isArray((p as { away?: unknown }).away) ? ((p as { away: [string, string][] }).away) : [];
    const gd = (p as { guide_done?: unknown }).guide_done;
    o.guias = Array.isArray(gd) ? gd.map(String) : [];
  }
  if (od && !od.error && od.data) {
    const t = (od.data as { telas?: Record<string, Tela> }).telas;
    o.telas = t && typeof t === 'object' ? t : {};
  }
  if (pa && !pa.error && Array.isArray(pa.data)) o.parados = (pa.data as unknown[]).map(String);
  return o;
}

type Ctx = {
  dados: TudoDaCasa;
  /* ainda sem nada (nem cópia nem banco) */
  carregando: boolean;
  doBanco: boolean;
  eu: string | null;
  concluir: (t: Tarefa, o?: ComoConcluir) => () => void;
  /* o aviso de feita da tarefa ("Feita: X", ou que os pontos esperam o ok de um responsável) */
  feita: (t: Tarefa, titulo?: string) => string;
  /* desfazer a conclusão de uma feita hoje (o círculo das feitas): volta a ficar aberta, sem os pontos */
  desconcluir: (c: Conclusao) => void;
  pagar: (i: Extract<ItemHoje, { tipo: 'conta' }>) => () => void;
  anotar: (ps: Parte[]) => { n: number; desfazer: () => void };
  recarregar: () => void;
  /* para as gravações das áreas (src/dados/compras.ts): muda a cópia na hora e guarda no aparelho */
  mudar: (f: (d: TudoDaCasa) => TudoDaCasa) => void;
  casaId: string | null;
  /* dólar e euro em real (src/dados/cotacao.ts) */
  cotacao: Cotacao | null;
};
const C = createContext<Ctx | null>(null);
const chave = (casa: string) => `homya-dados-${casa}`;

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

async function lerDoBanco(casaId: string): Promise<Omit<TudoDaCasa, 'perfil'> | null> {
  const desde = somarDias(hojeStr(), -90),
    d120 = somarDias(hojeStr(), -120),
    mes0 = somarMeses(mesChave(), -4);
  const r = await Promise.all([
    /* as feitas nos últimos 90 dias, como no PWA: a data de criação delas decide se a conclusão foi rápida (os pontos válidos) */
    todas(() => supabase.from('tasks').select('*').or(`status.eq.open,completed_at.gte.${desde}`).order('due_date').order('id')),
    todas(() =>
      supabase
        .from('completions')
        .select('id,task_id,title,user_id,completed_at,logged_by,points,on_time,minutes,private,held')
        .gte('completed_at', d120)
        .order('completed_at', { ascending: false })
        .order('id'),
    ),
    supabase.from('bills').select('*').order('due_day'),
    supabase.from('bill_payments').select('id,bill_id,month,amount,paid,paid_by,paid_on').gte('month', mes0).limit(3000),
    supabase.from('events').select('id,title,on_day,at_time,end_day,private,created_by,yearly').order('on_day').limit(1000),
    /* members: tudo, para a foto (v155) vir quando a coluna existir */
    supabase.from('members').select('*').order('created_at'),
    supabase.from('shopping_items').select('id,title,quantity,checked,checked_at,price,brand,added_by,created_at').order('created_at').limit(800),
    supabase.from('shopping_templates').select('id,title,quantity,uses,repeat_days,repeat_next,repeat_ask,stock,stock_at').order('uses', { ascending: false }).limit(300),
    supabase
      .from('purchases')
      .select('id,purchased_on,store,total,item_count,priced_count,created_by,created_at,discount,cnpj,purchase_items(id,purchase_id,title,quantity,price,brand,ean,code)')
      .order('purchased_on', { ascending: false })
      .limit(80),
    supabase.from('shop_others').select('id,list,title,price,link,done,done_at,created_by,created_at,repeat_days,repeat_until,private,room').order('created_at').limit(1000),
    supabase.from('households').select('*').eq('id', casaId).maybeSingle(),
    supabase.from('shop_aisles').select('key,aisle'),
    supabase.from('shop_eans').select('ean,title').limit(2000),
    supabase
      .from('expenses')
      .select('id,user_id,title,amount,category,day,private,bill_id,created_at,split,split_parts,review')
      .gte('day', mes0)
      .order('day', { ascending: false })
      .limit(3000),
    supabase.from('incomes').select('user_id,amount,shared,currency,months'),
    supabase.from('income_extras').select('id,user_id,title,amount,currency,month,recurring,private,created_at').order('created_at', { ascending: false }).limit(2000),
    supabase.from('house_contribs').select('user_id,amount'),
    supabase.from('bill_shares').select('id,bill_id,month,user_id,amount,paid_on').gte('month', somarMeses(mesChave(), -12)).limit(5000),
    supabase.from('settlements').select('id,user_id,other_id,inbound,amount,day').gte('day', somarMeses(mesChave(), -13)).limit(5000),
    supabase.from('cars').select('id,name,active,private,kind,budget,budget_unit,budget_period,created_by').order('created_at'),
    supabase
      .from('fuel_logs')
      .select('id,car_id,on_day,amount,km,paid_by,created_by,created_at,fuel,price,full_tank')
      .gte('on_day', somarMeses(mesChave(), -13))
      .order('on_day')
      .limit(3000),
    supabase.from('car_items').select('id,car_id,title,active,every_months,every_km,warn_days,hist').order('created_at'),
    supabase
      .from('goals')
      .select('id,title,emoji,kind,target,start_value,unit,period,due,private,contrib,contributors,bill_id,task_title,steps,status,done_at,created_by,created_at,sleep,cfg')
      .order('created_at'),
    todas(() => supabase.from('goal_entries').select('id,goal_id,user_id,amount,note,on_day,created_at,info').order('on_day').order('id')),
    supabase.from('week_checks').select('user_id,week,rating,tags,updated_at').gte('week', somarDias(hojeStr(), -400)),
    supabase.from('house_weeks').select('ws,goal').gte('ws', d120),
    supabase.from('house_votes').select('*').eq('status', 'open'),
    supabase.from('house_posts').select('id,user_id,body,created_at').gte('created_at', somarDias(hojeStr(), -30)).order('created_at', { ascending: false }).limit(40),
    supabase.from('duo_missions').select('*').gte('ws', somarDias(hojeStr(), -14)),
    supabase.from('bill_payments').select('id,bill_id,month,amount,paid,paid_by,paid_on,created_at').gte('month', somarMeses(mesChave(), -12)).limit(5000),
    supabase.from('shopping_templates').select('title,stock,stock_at').not('stock', 'is', null).limit(500),
    supabase.from('notes').select('*').order('created_at').limit(1000),
    supabase.from('movies').select('*').order('created_at').limit(500),
    supabase.from('movie_people').select('movie_id,user_id,going,rating,updated_at').limit(3000),
    /* o banco de tarefas (templates do PWA): as que a casa mais usa, sugeridas ao escrever o nome de uma nova */
    supabase.from('templates').select('id,title,uses,recurrence_days,points').order('uses', { ascending: false }).limit(200),
  ]);
  if (r.some(x => x.error)) return null; // sem internet (ou o banco recusou): fica com a cópia
  const metas = ((r[22].data ?? []) as Habito[]).map(g => ({
    ...g,
    target: g.target == null ? null : Number(g.target),
    start_value: g.start_value == null ? null : Number(g.start_value),
    due: g.due ? String(g.due).slice(0, 10) : null,
  }));
  const objetivos: Objetivo[] = metas.filter(g => g.kind === 'save' || g.kind === 'debt');
  const deGuardar = new Set(objetivos.map(g => g.id));
  const entradas = ((r[23].data ?? []) as Entrada[]).map(x => ({ ...x, amount: Number(x.amount), on_day: String(x.on_day).slice(0, 10) }));
  const ligadas = [...new Set(objetivos.map(g => g.bill_id).filter(Boolean))] as string[];
  const pg = ligadas.length
    ? await supabase.from('bill_payments').select('id,bill_id,month,amount,paid,paid_by,paid_on').in('bill_id', ligadas).limit(5000)
    : { data: [], error: null };
  if (pg.error) return null;
  const [t, c, b, p, e, m, s, f, pu, ou] = r.map(x => (x.data ?? []) as unknown[]);
  const casa = (r[10].data ?? {}) as Record<string, unknown>;
  const fx = casa.fx as { USD?: number; EUR?: number; at?: string } | null;
  const brutas = pu as (Compra & { purchase_items?: ItemCompra[] })[];
  const idas = brutas.map(({ purchase_items: _, ...x }) => ({ ...x, purchased_on: String(x.purchased_on).slice(0, 10), total: Number(x.total), discount: x.discount == null ? null : Number(x.discount) }));
  return {
    tarefas: t as Tarefa[],
    conclusoes: c as Conclusao[],
    contas: (b as Conta[]).map(x => ({ ...x, amount: x.amount == null ? null : Number(x.amount) })),
    pagamentos: (p as Pagamento[]).map(x => ({ ...x, amount: Number(x.amount), month: String(x.month).slice(0, 10) })),
    compromissos: e as Dados['compromissos'],
    membros: m as Dados['membros'],
    compras: (s as ItemLista[]).map(x => ({ ...x, price: x.price == null ? null : Number(x.price) })),
    frequentes: f as Frequente[],
    idas,
    itensIdas: brutas.flatMap(x => x.purchase_items ?? []).map(x => ({ ...x, price: x.price == null ? null : Number(x.price) })),
    mercado: {
      valor: casa.market_budget == null ? null : Number(casa.market_budget),
      periodo: (casa.market_budget_period as string) ?? null,
      extra: casa.market_budget_extra == null ? null : Number(casa.market_budget_extra),
      extraDesde: (casa.market_budget_extra_from as string) ?? null,
      loja: (casa.market_store as string) ?? null,
      dia: casa.market_day ? String(casa.market_day).slice(0, 10) : null,
      hora: (casa.market_time as string) ?? null,
      repete: (casa.market_repeat as DiaMercado['repete']) ?? null,
      val: casa.market_repeat_val == null ? null : Number(casa.market_repeat_val),
      ordens: (casa.aisle_orders as Ordens) ?? null,
    },
    secoes: Object.fromEntries(((r[11].data ?? []) as { key: string; aisle: string }[]).map(x => [x.key, x.aisle])),
    outros: (ou as OutroItem[]).map(x => ({ ...x, price: x.price == null ? null : Number(x.price) })),
    eans: Object.fromEntries(((r[12].data ?? []) as { ean: string; title: string }[]).map(x => [x.ean, x.title])),
    gastos: ((r[13].data ?? []) as Gasto[]).map(x => ({ ...x, amount: Number(x.amount), day: String(x.day).slice(0, 10) })),
    rendas: ((r[14].data ?? []) as Renda[]).map(x => ({ ...x, amount: Number(x.amount) })),
    extras: ((r[15].data ?? []) as Extra[]).map(x => ({ ...x, amount: Number(x.amount), month: String(x.month).slice(0, 10) })),
    aportes: ((r[16].data ?? []) as Aporte[]).map(x => ({ ...x, amount: Number(x.amount) })),
    partes: ((r[17].data ?? []) as ParteConta[]).map(x => ({ ...x, amount: Number(x.amount), month: String(x.month).slice(0, 10) })),
    acertos: ((r[18].data ?? []) as Acerto[]).map(x => ({ ...x, amount: Number(x.amount), day: String(x.day).slice(0, 10) })),
    carros: ((r[19].data ?? []) as Carro[]).map(c => ({ ...c, budget: c.budget == null ? null : Number(c.budget) })),
    abastecimentos: ((r[20].data ?? []) as Abastecimento[]).map(x => ({
      ...x,
      amount: Number(x.amount),
      price: x.price == null ? null : Number(x.price),
      km: x.km == null ? null : Number(x.km),
      on_day: String(x.on_day).slice(0, 10),
    })),
    itensCarro: (r[21].data ?? []) as ItemCarro[],
    cotacaoCasa: fx && (fx.USD || fx.EUR) ? { USD: fx.USD ? Number(fx.USD) : undefined, EUR: fx.EUR ? Number(fx.EUR) : undefined, at: fx.at } : null,
    planoDinheiro: (casa.money_plan as PlanoDinheiro | null) ?? null,
    objetivos,
    lancamentos: entradas.filter(x => deGuardar.has(x.goal_id)).map(({ info: _, ...x }) => x as Lancamento),
    pagamentosGuardar: ((pg.data ?? []) as Pagamento[]).map(x => ({ ...x, amount: Number(x.amount), month: String(x.month).slice(0, 10) })),
    habitos: metas.filter(vaiEmHabitos), // os projetos (steps) e as metas vêm junto: moram em Tarefas › Projetos e em Metas; o Ctx dos hábitos tira
    entradas: entradas.filter(x => !deGuardar.has(x.goal_id)),
    notasSemana: ((r[24].data ?? []) as NotaSemana[]).map(x => ({ ...x, week: String(x.week).slice(0, 10), tags: x.tags || [] })),
    casa: infoDe(casa),
    metasSemana: Object.fromEntries(((r[25].data ?? []) as { ws: string; goal: number }[]).map(x => [String(x.ws).slice(0, 10), Number(x.goal)])),
    votos: (r[26].data ?? []) as Voto[],
    recados: (r[27].data ?? []) as Recado[],
    missoes: ((r[28].data ?? []) as Missao[]).map(x => ({ ...x, ws: String(x.ws).slice(0, 10) })),
    pagamentosHarmonia: ((r[29].data ?? []) as (Pagamento & { created_at: string | null })[]).map(x => ({ ...x, amount: Number(x.amount), month: String(x.month).slice(0, 10) })),
    estoque: (r[30].data ?? []) as Estoque[],
    notas: ((r[31].data ?? []) as Nota[]).map(n => ({ ...n, due_on: n.due_on ? String(n.due_on).slice(0, 10) : null })),
    filmes: ((r[32].data ?? []) as Filme[]).map(m => ({ ...m, genres: m.genres || [], watched_by: m.watched_by || [], watched_on: m.watched_on ? String(m.watched_on).slice(0, 10) : null })),
    pessoasFilmes: (r[33].data ?? []) as ParteDoFilme[],
    modelosTarefa: (r[34].data ?? []) as ModeloTarefa[],
  };
}

export function DadosProvider({ children }: { children: ReactNode }) {
  const { casa, sessao } = useSessao();
  const eu = sessao?.user.id ?? null;
  const casaId = casa?.id ?? null;
  const [dados, setDados] = useState<TudoDaCasa>(VAZIO);
  const [carregando, setCarregando] = useState(true);
  /* já leu do banco nesta abertura (o que se grava a partir do que a casa tem, como a meta da semana, espera por isso) */
  const [doBanco, setDoBanco] = useState(false);
  const pendentes = useRef(0);
  const atual = useRef<TudoDaCasa>(VAZIO);

  const mudar = useCallback(
    (f: (d: TudoDaCasa) => TudoDaCasa) => {
      const novo = f(atual.current);
      atual.current = novo;
      setDados(novo);
      if (casaId) gravar(chave(casaId), novo);
    },
    [casaId],
  );

  const recarregar = useCallback(async () => {
    if (!casaId || pendentes.current) return; // com mudança na fila, espera ela sair (a fila chama de novo)
    const [d, pf] = await Promise.all([lerDoBanco(casaId), lerPerfil()]);
    if (!d || pendentes.current) return;
    mudar(a => ({ ...d, perfil: { ...PERFIL_VAZIO, ...a.perfil, ...pf } }));
    setCarregando(false);
    setDoBanco(true);
  }, [casaId, mudar]);

  /* ao abrir a casa: a cópia do aparelho na hora, depois o banco */
  useEffect(() => {
    if (!casaId) return;
    let vivo = true;
    setCarregando(true);
    setDoBanco(false);
    ler<TudoDaCasa | null>(chave(casaId), null).then(c => {
      if (!vivo) return;
      atual.current = c ? { ...VAZIO, ...c } : VAZIO; // a cópia de uma versão anterior pode não ter as partes novas
      setDados(atual.current);
      if (c) setCarregando(false);
      recarregar();
    });
    return () => {
      vivo = false;
    };
  }, [casaId, recarregar]);

  /* a fila esvaziou: relê para pegar o que o banco calculou (a próxima da tarefa que repete, os pontos) */
  useEffect(
    () =>
      ouvirFila(e => {
        const antes = pendentes.current;
        pendentes.current = e.pendentes;
        if (antes && !e.pendentes) recarregar();
      }),
    [recarregar],
  );

  /* voltou para o app, ou outra pessoa da casa mudou algo */
  useEffect(() => {
    if (!casaId) return;
    const s = AppState.addEventListener('change', st => st === 'active' && recarregar());
    let espera: ReturnType<typeof setTimeout> | null = null;
    const logo = () => {
      if (espera) clearTimeout(espera);
      espera = setTimeout(recarregar, 800);
    };
    const canal = supabase.channel(`casa-${casaId}`);
    for (const t of [
      'tasks',
      'completions',
      'bills',
      'bill_payments',
      'events',
      'shopping_items',
      'shopping_templates',
      'purchases',
      'shop_others',
      'expenses',
      'incomes',
      'income_extras',
      'house_contribs',
      'bill_shares',
      'settlements',
      'cars',
      'fuel_logs',
      'car_items',
      'members',
      'goals',
      'goal_entries',
      'week_checks',
      'house_weeks',
      'house_votes',
      'house_posts',
      'duo_missions',
      'notes',
      'movies',
      'movie_people',
    ])
      canal.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: `household_id=eq.${casaId}` }, logo);
    canal.on('postgres_changes', { event: '*', schema: 'public', table: 'households', filter: `id=eq.${casaId}` }, logo);
    canal.subscribe();
    return () => {
      s.remove();
      if (espera) clearTimeout(espera);
      supabase.removeChannel(canal);
    };
  }, [casaId, recarregar]);

  /* concluir: some da lista na hora; a função do banco dá os pontos e cria a próxima, se repete (complete_task, como no PWA) */
  const concluir = useCallback(
    (t: Tarefa, o: ComoConcluir = {}) => {
      if (!eu || !casaId) return () => {};
      const agora = new Date().toISOString();
      const por = o.por?.length ? o.por : [eu];
      const outro = por.length > 1 || por[0] !== eu || (!!o.dia && o.dia !== hojeStr());
      const quando = o.dia && o.dia !== hojeStr() ? `${o.dia}T12:00:00` : agora;
      /* os pontos e o prazo, como o banco grava (complete_task): a capa da Casa soma na hora; feita a dois, cada um leva a sua parte */
      const pts = pontosDeCada(t.due_date, o.dia ?? hojeStr(), por.length);
      const cs: Conclusao[] = por.map((u, i) => {
        /* dependente sem "Ganhar pontos sem o ok": nasce com 0 pts e os pontos em held, até um responsável aprovar; vale quem fez, não quem marcou */
        const espera = pontosEsperam(atual.current.membros.find(m => m.user_id === u), t);
        return {
          id: i === 0 && o.cid ? o.cid : novoId(),
          task_id: t.id,
          title: t.title,
          user_id: u,
          completed_at: quando,
          points: espera ? 0 : pts,
          ...(espera && pts > 0 ? { held: pts } : {}),
          on_time: t.due_date >= (o.dia ?? hojeStr()),
          private: !!t.private,
          ...(i === 0 && o.minutos ? { minutes: o.minutos } : {}),
        };
      });
      /* a última de dentro aberta encerra a mãe junto, sem pontos (blockCloseIfLast do PWA) */
      const mae = maeQueFecha(t, atual.current.tarefas, o.junto);
      const fim = { status: 'done', completed_by: por[0], completed_at: agora };
      mudar(d => ({
        ...d,
        tarefas: d.tarefas.map(x => (x.id === t.id ? { ...x, status: 'done', completed_by: por[0], completed_at: quando } : mae && x.id === mae.id ? { ...x, ...fim } : x)),
        conclusoes: [...cs, ...d.conclusoes],
      }));
      if (mae) gravarLinha('tasks', { id: mae.id }, { patch: fim }, casaId);
      chamarFuncao('complete_task', { p_task_id: t.id, p_today: hojeStr(), p_done_at: agora, ...(outro ? { p_by: por, p_day: o.dia ?? hojeStr() } : {}) }, casaId, { cid: cs[0].id });
      if (o.minutos) anotarMinutos(cs[0].id, o.minutos, casaId);
      /* a tarefa que um hábito pôs em Tarefas marca o hábito (kitTaskDone do PWA): o dia do treino, a luta, os minutos da matéria */
      const hoje = hojeStr();
      const marcas: Entrada[] =
        por.includes(eu) && (o.dia ?? hoje) === hoje
          ? marcasDaTarefa(t.title, { ...atual.current, eu, hoje }, o.minutos).map(m => ({ id: novoId(), goal_id: m.goal_id, user_id: eu, amount: m.amount, note: m.note, on_day: hoje, created_at: agora }))
          : [];
      if (marcas.length) {
        mudar(d => ({ ...d, entradas: [...d.entradas, ...marcas] }));
        marcas.forEach(({ id, ...row }) => gravarLinha('goal_entries', { id }, { ins: { ...row, household_id: casaId } }, casaId));
      }
      return () => {
        const ids = new Set(cs.map(c => c.id));
        if (marcas.length) {
          const fora = new Set(marcas.map(m => m.id));
          mudar(d => ({ ...d, entradas: d.entradas.filter(x => !fora.has(x.id)) }));
          marcas.forEach(m => gravarLinha('goal_entries', { id: m.id }, { del: true }, casaId));
        }
        mudar(d => ({ ...d, tarefas: d.tarefas.map(x => (x.id === t.id ? t : mae && x.id === mae.id ? mae : x)), conclusoes: d.conclusoes.filter(x => !ids.has(x.id)) }));
        if (mae) gravarLinha('tasks', { id: mae.id }, { patch: { status: 'open', completed_by: null, completed_at: null } }, casaId);
        const saiu = !tirarDaFila(op => ehRpc(op) && op.rpc === 'complete_task' && op.args.p_task_id === t.id);
        if (saiu) chamarFuncao('undo_complete', { p_task_id: t.id }, casaId);
      };
    },
    [eu, casaId, mudar],
  );

  const feita = useCallback(
    (t: Tarefa, titulo = t.title) => textoDeFeita(titulo, pontosEsperam(dados.membros.find(m => m.user_id === eu), t), pontosDeCada(t.due_date, hojeStr())),
    [dados.membros, eu],
  );

  /* desfazer uma conclusão que já saiu do aviso (undoTask do PWA): a tarefa volta a ficar aberta, as conclusões dela saem e,
     na que se repete, a próxima criada por esta conclusão também (undo_complete faz o mesmo no banco) */
  const desconcluir = useCallback(
    (c: Conclusao) => {
      if (!casaId) return;
      const t = dados.tarefas.find(x => x.id === c.task_id);
      const at = t?.completed_at ? Date.parse(t.completed_at) : NaN;
      const proxima = (x: Tarefa) => !!t?.recurrence_days && x.id !== t.id && x.status === 'open' && x.title === t.title && x.recurrence_days === t.recurrence_days && !!x.created_at && Date.parse(x.created_at) === at;
      mudar(d => ({
        ...d,
        tarefas: d.tarefas.filter(x => !proxima(x)).map(x => (x.id === c.task_id ? { ...x, status: 'open', completed_by: null, completed_at: null } : x)),
        conclusoes: d.conclusoes.filter(x => x.task_id !== c.task_id),
      }));
      const saiu = !tirarDaFila(op => ehRpc(op) && op.rpc === 'complete_task' && op.args.p_task_id === c.task_id);
      if (saiu) chamarFuncao('undo_complete', { p_task_id: c.task_id }, casaId);
      /* a marca de treino que a conclusão de hoje pôs no hábito sai junto (kitTaskUndo do PWA); as cargas anotadas ficam */
      if (eu && c.user_id === eu && diaLocal(c.completed_at) === hojeStr()) {
        const fora = marcaDoTreinoDeHoje(c.title, { ...atual.current, eu, hoje: hojeStr() });
        if (fora.length) {
          const ids = new Set(fora.map(e => e.id));
          mudar(d => ({ ...d, entradas: d.entradas.filter(x => !ids.has(x.id)) }));
          fora.forEach(e => gravarLinha('goal_entries', { id: e.id }, { del: true }, casaId));
        }
      }
    },
    [eu, casaId, dados.tarefas, mudar],
  );

  /* pagar num toque: o valor do mês, pago hoje por você (payBill do PWA) */
  const pagar = useCallback(
    (i: Extract<ItemHoje, { tipo: 'conta' }>) => {
      if (!eu || !casaId || i.valor == null) return () => {};
      const p: Pagamento = { id: novoId(), bill_id: i.c.id, month: i.mes, amount: i.valor, paid: true, paid_by: eu, paid_on: hojeStr() };
      mudar(d => ({ ...d, pagamentos: [...d.pagamentos, p] }));
      gravarLinha(
        'bill_payments',
        { id: p.id },
        { ins: { household_id: casaId, bill_id: p.bill_id, month: p.month, amount: p.amount, paid: true, paid_by: eu, paid_on: p.paid_on } },
        casaId,
      );
      return () => {
        mudar(d => ({ ...d, pagamentos: d.pagamentos.filter(x => x.id !== p.id) }));
        gravarLinha('bill_payments', { id: p.id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );

  /* o que o Anotar entendeu, cada parte na tabela dela; o que já existe não é gravado de novo */
  const anotar = useCallback(
    (ps: Parte[]) => {
      if (!eu || !casaId) return { n: 0, desfazer: () => {} };
      const feitos: [string, string][] = [];
      const agora = new Date().toISOString();
      for (const p of ps) {
        const id = novoId();
        if (p.tipo === 'compra') {
          if (p.ja) continue;
          const row = { household_id: casaId, title: p.titulo.slice(0, 80), quantity: p.qtd || null, added_by: eu, checked: false };
          mudar(d => ({ ...d, compras: [...d.compras, { id, title: row.title, quantity: row.quantity, checked: false, added_by: eu, created_at: agora }] }));
          gravarLinha('shopping_items', { id }, { ins: row }, casaId);
          feitos.push(['shopping_items', id]);
        } else if (p.tipo === 'conta') {
          if (p.ja) continue;
          const row = {
            household_id: casaId,
            title: p.titulo.slice(0, 80),
            private: false,
            amount: p.valor,
            variable: p.valor == null,
            due_day: p.diaVence,
            category: tipoDaConta(p.titulo),
            recurring: true,
            month: null,
            currency: null,
            installments: null,
            start_month: p.inicio,
            active: true,
            created_by: eu,
          };
          mudar(d => ({ ...d, contas: [...d.contas, { ...row, id, assigned_to: null, split: null, yearly: false, created_at: agora }] }));
          gravarLinha('bills', { id }, { ins: row }, casaId);
          feitos.push(['bills', id]);
        } else if (p.tipo === 'gasto') {
          // como a janela Novo gasto (anotarGasto em src/dados/dinheiro.ts): quem anota é quem pagou
          if (!(p.valor && p.valor > 0)) continue;
          const row = { household_id: casaId, user_id: eu, title: p.titulo.slice(0, 80), amount: centavos(p.valor), category: tipoDoGasto(p.titulo), day: p.dia, private: false, bill_id: null };
          mudar(d => ({ ...d, gastos: [{ ...row, id, created_at: agora }, ...d.gastos] }));
          gravarLinha('expenses', { id }, { ins: row }, casaId);
          feitos.push(['expenses', id]);
        } else if (p.tipo === 'abastecer') {
          // como o Abastecer do carro (abastecer em src/dados/carro.ts): tanque cheio, hoje, pago por você
          const carro = carroDe(atual.current.carros);
          if (!carro || !(p.valor && p.valor > 0) || !(p.preco && p.preco > 0)) continue;
          const row = { household_id: casaId, car_id: carro.id, fuel: p.combustivel, amount: centavos(p.valor), price: p.preco, full_tank: true, km: null, on_day: hojeStr(), paid_by: eu, created_by: eu };
          mudar(d => ({ ...d, abastecimentos: [...d.abastecimentos, { ...row, id, created_at: agora }] }));
          gravarLinha('fuel_logs', { id }, { ins: row }, casaId);
          feitos.push(['fuel_logs', id]);
        } else if (p.tipo === 'compromisso') {
          const row = { household_id: casaId, title: p.titulo.slice(0, 120), on_day: p.dia, at_time: p.hora, private: false, created_by: eu };
          mudar(d => ({ ...d, compromissos: [...d.compromissos, { ...row, id, end_day: null, yearly: false }] }));
          gravarLinha('events', { id }, { ins: row }, casaId);
          feitos.push(['events', id]);
        } else if (p.tipo === 'tarefa') {
          const row = {
            household_id: casaId,
            title: p.titulo.slice(0, 120),
            due_date: p.dia,
            due_time: p.hora,
            recurrence_days: p.repete,
            points: 10,
            created_by: eu,
            private: false,
            opts: null,
          };
          mudar(d => ({ ...d, tarefas: [...d.tarefas, { ...row, id, status: 'open', assigned_to: null, completed_by: null, completed_at: null }] }));
          gravarLinha('tasks', { id }, { ins: row }, casaId);
          feitos.push(['tasks', id]);
        } else if (p.tipo === 'nota') {
          // como a Nova anotação (salvar em src/dados/notas.ts), só sua: "ideia: festa surpresa"
          const row = { household_id: casaId, body: p.texto, folder: null, items: null, private: true, pinned: false, remind_at: null, due_on: null, archived: false, created_by: eu };
          mudar(d => ({ ...d, notas: [...d.notas, { ...row, id, reminded_at: null, created_at: agora, updated_at: agora }] }));
          gravarLinha('notes', { id }, { ins: row }, casaId);
          feitos.push(['notes', id]);
        }
      }
      return {
        n: feitos.length,
        desfazer: () => {
          const ids = new Set(feitos.map(f => f[1]));
          mudar(d => ({
            ...d,
            compras: d.compras.filter(x => !ids.has(x.id)),
            contas: d.contas.filter(x => !ids.has(x.id)),
            compromissos: d.compromissos.filter(x => !ids.has(x.id)),
            tarefas: d.tarefas.filter(x => !ids.has(x.id)),
            gastos: d.gastos.filter(x => !ids.has(x.id)),
            abastecimentos: d.abastecimentos.filter(x => !ids.has(x.id)),
            notas: d.notas.filter(x => !ids.has(x.id)),
          }));
          feitos.forEach(([t, id]) => gravarLinha(t, { id }, { del: true }, casaId)); // ainda na fila, a criação e a exclusão se anulam
        },
      };
    },
    [eu, casaId, mudar],
  );

  const outraMoeda = dados.contas.some(c => c.currency) || dados.rendas.some(r => r.currency) || dados.extras.some(x => x.currency);
  const cotacao = useCotacao(dados.cotacaoCasa, outraMoeda);

  const valor = useMemo(
    () => ({ dados, carregando, doBanco, eu, concluir, feita, desconcluir, pagar, anotar, recarregar, mudar, casaId, cotacao }),
    [dados, carregando, doBanco, eu, concluir, feita, desconcluir, pagar, anotar, recarregar, mudar, casaId, cotacao],
  );
  return <C.Provider value={valor}>{children}</C.Provider>;
}

export function useDados() {
  const c = useContext(C);
  if (!c) throw new Error('useDados fora do DadosProvider');
  return c;
}

/* quem da casa fez o quê hoje (o sino): as conclusões de outras pessoas, da mais nova para a mais velha */
export const daCasaHoje = (d: TudoDaCasa, eu: string | null) => d.conclusoes.filter(c => c.user_id !== eu && diaLocal(c.completed_at) === hojeStr());
