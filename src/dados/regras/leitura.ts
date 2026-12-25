/* Ler só o que mudou (como o PWA: PARTS, TABLE_PARTS, RPC_TABLES e isEcho em js/core.js). Regras sem tela e sem rede,
   testadas em __tests__/leitura.test.ts. A leitura da casa é feita de partes (src/dados/partes.ts), uma ou duas consultas
   cada; uma gravação, um aviso do tempo real ou a volta ao app relê só as partes das tabelas que mudaram. */

/* tabela do banco → partes da leitura que dependem dela ('perfil': os números da pessoa, house_stats e afins) */
export const TABELA_PARTES: Record<string, string[]> = {
  tasks: ['tarefas', 'perfil'],
  completions: ['conclusoes', 'perfil'],
  bills: ['contas'],
  bill_payments: ['pagamentos', 'guardarPagos'],
  events: ['compromissos'],
  members: ['membros', 'perfil'],
  shopping_items: ['compras'],
  shopping_templates: ['frequentes'],
  purchases: ['idas', 'perfil'],
  purchase_items: ['idas'],
  shop_others: ['outros'],
  shop_lists: ['listas'],
  households: ['casa'],
  shop_aisles: ['secoes'],
  shop_eans: ['eans'],
  store_prices: ['vistos'],
  expenses: ['gastos', 'pets'], // os gastos dos pets (v229) vêm junto com os pets
  incomes: ['rendas'],
  income_extras: ['extras'],
  pockets: ['bolsos'],
  money_coach: ['coach'],
  house_contribs: ['aportes'],
  bill_shares: ['partes'],
  settlements: ['acertos'],
  cars: ['carros'],
  fuel_logs: ['abastecimentos'],
  car_items: ['itensCarro'],
  goals: ['metas', 'guardarPagos'],
  goal_entries: ['metas'],
  week_checks: ['notasSemana'],
  semanas_ia: ['semanasIA'],
  nivo_hoje: ['nivo'], // o Hoje junto com o Nivo (v241), só da pessoa
  nivo_ligacao: ['nivo'],
  house_weeks: ['metasSemana'],
  house_votes: ['votos'],
  house_posts: ['recados'],
  duo_missions: ['missoes', 'perfil'],
  habit_duos: ['duplas'],
  notes: ['notas'],
  movies: ['filmes'],
  recipes: ['cardapio'], // o cardápio da semana (v228)
  meals: ['cardapio'],
  pets: ['pets'], // os pets da casa (v229)
  movie_people: ['pessoasFilmes'],
  templates: ['modelosTarefa'],
  /* não é tabela: preferências da pessoa (get_prefs, get_orders, o plano) */
  perfil: ['perfil'],
  day_closes: ['perfil'], // os dias fechados (v225) vêm em get_prefs
};
export const TODAS_AS_PARTES = [...new Set(Object.values(TABELA_PARTES).flat())];

/* funções do banco que a fila manda: as tabelas que cada uma muda. 'perfil' = só preferência da pessoa; [] = não muda o que
   a tela lê. Função fora daqui relê tudo (o seguro, para quem esquecer de pôr a nova). */
export const RPC_TABELAS: Record<string, string[]> = {
  complete_task: ['tasks', 'completions'],
  nivo_marcar: ['nivo_hoje'], // o Hoje junto com o Nivo (v241)
  nivo_escolher: ['nivo_ligacao'],
  nivo_desligar: ['nivo_hoje', 'nivo_ligacao'],
  mudar_de_casa: ['tasks', 'completions', 'bills', 'bill_payments', 'goals', 'goal_entries', 'shop_others', 'shop_lists'], // levar para outra casa (v209)
  remover_morador: ['members', 'tasks', 'bills'], // tirar alguém da casa (v209)
  set_como_conheceu: [], // "Como conheceu" (v197): o app não lê de volta
  set_semana_ia: [], // o ok e os objetivos da semana com a IA (v203): o app não lê de volta
  set_aceite_saude: ['goals', 'goal_entries', 'tasks', 'completions'], // o aceite de dados de saúde (v220): tirar apaga ciclo e remédios (e o humor antigo)
  finish_purchase: ['shopping_items', 'shopping_templates', 'purchases', 'purchase_items', 'completions', 'tasks'],
  undo_complete: ['tasks', 'completions'],
  approve_completion: ['tasks', 'completions'],
  set_completion_minutes: ['completions'],
  save_purchase_item: ['purchases', 'purchase_items'],
  delete_purchase_item: ['purchases', 'purchase_items'],
  set_purchase_discount: ['purchases'],
  merge_item_titles: ['shopping_items', 'shopping_templates', 'purchase_items'],
  cancel_vote: ['house_votes'],
  duo_propose: ['duo_missions'],
  duo_answer: ['duo_missions'],
  duo_cancel: ['duo_missions'],
  duo_claim: ['duo_missions', 'completions'],
  goal_day_add: ['goal_entries'],
  dupla_convidar: ['habit_duos'], // fazer um hábito junto (v224)
  dupla_responder: ['habit_duos'],
  dupla_sair: ['habit_duos'],
  dupla_mostrar: ['habit_duos'],
  dupla_forca: ['habit_duos'],
  money_review: ['expenses', 'bills'],
  set_member_access: ['members'],
  set_away: ['perfil'],
  set_hide: ['perfil'],
  set_order: ['perfil'],
  set_tela: ['perfil'],
  mark_guide_done: ['perfil'],
  feedback_seen: [],
  seen_announcements: [],
  save_app_push: [],
  save_push_subscription: [],
  remove_app_push: [],
  set_morning: [],
  set_morning_at: [], // a hora do resumo da manhã (v225): o app não lê de volta
  set_evening: [], // fechar o dia: ligado e a hora (v225)
  set_house_feed: ['perfil'], // o que a casa faz: meu, tudo ou nada (v225): a linha do Hoje relê
  close_day: ['perfil'], // fechar o dia (v225): os dias fechados voltam em get_prefs
  set_mya_day: [], // a energia da Mya do dia (v232): o app guarda a sua e relê get_mya_days sozinho
  set_notify_done: [],
  set_nudges: [],
  set_push_cat: [],
  mya_guardar_financas: [], // só o aviso da Mya lê (user_state.mya_fin, v221): nada na tela muda
  set_push_prefs: [],
  set_share_prices: [],
};

/* '*' = tudo */
export const tabelasDaOp = (o: { t?: string; rpc?: string }): string[] => (o.rpc ? (RPC_TABELAS[o.rpc] ?? ['*']) : o.t ? [o.t] : ['*']);

/* as partes que as tabelas tocam; tabela que a leitura não conhece ou '*': todas */
export function partesDe(tabelas: Iterable<string>): string[] {
  const out = new Set<string>();
  for (const t of tabelas) {
    const ps = TABELA_PARTES[t];
    if (!ps) return TODAS_AS_PARTES.slice();
    ps.forEach(p => out.add(p));
  }
  return [...out];
}

/* tabelas cujo contador (house_revs, v97) o banco não sobe: a volta ao app relê sempre (são pequenas) */
export const SEM_CONTADOR = ['week_checks', 'notes', 'movies', 'movie_people', 'semanas_ia', 'nivo_hoje', 'nivo_ligacao'];

/* volta ao app ou abertura com a cópia: as partes a reler, comparando os contadores de agora com os da última leitura.
   null: sem base para comparar (relê tudo). */
export function partesQueMudaram(agora: Record<string, number> | null, base: Record<string, number> | null): string[] | null {
  if (!agora || !base || !Object.keys(agora).length || !Object.keys(base).length) return null;
  const ts = new Set<string>(['perfil', ...SEM_CONTADOR]); // perfil depende do dia (sequência, semana, quem está parado)
  for (const t of Object.keys(TABELA_PARTES)) if ((agora[t] ?? 0) !== (base[t] ?? 0)) ts.add(t);
  return partesDe(ts);
}

/* o mesmo valor, venha como número ou texto, data ou carimbo (o banco manda "12.50" e a tela guarda 12.5) */
export function mesmoValor(a: unknown, b: unknown): boolean {
  if (a === b || (a == null && b == null)) return true;
  if (a == null || b == null) return false;
  if (typeof a === 'object' || typeof b === 'object') return JSON.stringify(a) === JSON.stringify(b);
  const sa = String(a),
    sb = String(b);
  if (sa === sb) return true;
  if ((typeof a === 'number' || typeof b === 'number') && Number(a) === Number(b)) return true;
  if (/^\d{4}-\d\d-\d\dT/.test(sa) && /^\d{4}-\d\d-\d\dT/.test(sb)) return Date.parse(sa) === Date.parse(sb);
  return false;
}

type Aviso = { eventType?: string; new?: Record<string, unknown> | null; old?: Record<string, unknown> | null };
/* o eco da própria gravação: o aviso traz a linha igual à que já está na tela (só as colunas que a tela guarda contam;
   o carimbo updated_at não). Apagada: já não está na tela. Sem a lista da tabela, nunca é eco. */
export function ehEco(linhas: readonly object[] | null, ev: Aviso): boolean {
  if (!linhas || !ev) return false;
  const lista = linhas as readonly Record<string, unknown>[];
  if (ev.eventType === 'DELETE') {
    const id = ev.old?.id;
    return id != null && !lista.some(r => r.id === id);
  }
  const n = ev.new;
  if (!n || n.id == null) return false;
  const cur = lista.find(r => r.id === n.id);
  return !!cur && Object.keys(n).every(k => k === 'updated_at' || !(k in cur) || mesmoValor(n[k], cur[k]));
}
