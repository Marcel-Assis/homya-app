/* O perfil, sem tela (js/house.js, js/bordas.js e js/core.js do PWA): nível pelos pontos acumulados (nunca cai), títulos (os dos
   níveis e os selos), bordas (as do nível, Estreia, Aurora boreal, os marcos da sequência e as 47 da surpresa) e a barra da surpresa.
   Os números vêm do banco (house_stats); sem ele, a conta com o que o app carregou. O sorteio da surpresa é no banco (open_gift). */
import { diaLocal, hojeStr } from '@/lib/datas';
import type { ItemPreco } from './medidas';

export const LEVELS: [number, string][] = [
  [0, 'Aprendiz da casa'],
  [60, 'Ajudante'],
  [180, 'Braço direito'],
  [360, 'Mão amiga'],
  [600, 'Pilar da casa'],
  [900, 'Fera da organização'],
  [1300, 'Referência da casa'],
  [1800, 'Alma da casa'],
  [2500, 'Coração do lar'],
  [3500, 'Lenda do lar'],
];
/* a borda n é liberada no nível n (nomes diferentes das ligas, para não confundir) */
/* os emojis sugeridos para você (EMOJI_IDEAS do PWA): o avatar de quem não tem foto */
export const EMOJIS_VOCE = ['🙂', '😎', '🦊', '🐼', '🐯', '🦄', '🐙', '🌵', '🔥', '⚡', '🍀', '🚀', '🐱', '🐶', '🌻', '🎧'] as const;
export const BORDERS = ['Sem borda', 'Cobre', 'Areia', 'Mel', 'Coral', 'Jade', 'Lavanda', 'Turquesa', 'Harmonia', 'Cristal'];
export const STEP_TITLE = 'Morador oficial',
  STEP_BORDER = 11,
  STAGE3_TITLE = 'Alicerce da casa',
  STAGE4_BORDER = 12;
export const GIFT_GOAL = 150,
  GIFT_DAY = 90,
  GIFT_STEP = 15;
/* marcos da sequência (como as medalhas do Duolingo): a borda fica para sempre, mesmo se a sequência zerar */
export const SEQ_BORDERS: [number, string, number][] = [
  [13, 'Faísca', 7],
  [14, 'Fogueira', 30],
  [15, 'Fênix', 100],
  [16, 'Sol', 365],
];
export const GIFT_RARITY: [string, number][] = [
  ['Comum', 60],
  ['Raro', 30],
  ['Épico', 9],
  ['Lendário', 1],
];
export const GIFT_BORDERS: [number, string, string][] = [
  [101, 'Bolhas', 'Comum'],
  [102, 'Folhas', 'Comum'],
  [103, 'Algodão-doce', 'Comum'],
  [104, 'Menta', 'Comum'],
  [105, 'Cítrico', 'Comum'],
  [106, 'Seda', 'Comum'],
  [107, 'Vaga-lume', 'Comum'],
  [108, 'Elétron', 'Comum'],
  [109, 'Coração', 'Comum'],
  [110, 'Tropical', 'Comum'],
  [111, 'Neve', 'Comum'],
  [112, 'Oceano', 'Raro'],
  [113, 'Cometa', 'Raro'],
  [114, 'Pulso', 'Raro'],
  [115, 'Órbita', 'Raro'],
  [116, 'Pétalas', 'Raro'],
  [117, 'Ouro vivo', 'Raro'],
  [118, 'Arco-íris', 'Raro'],
  [119, 'Sereia', 'Raro'],
  [120, 'Pôr do sol', 'Raro'],
  [121, 'Lagoa', 'Raro'],
  [122, 'Meteoro', 'Raro'],
  [123, 'Luar', 'Raro'],
  [124, 'Hélice', 'Raro'],
  [125, 'Satélite', 'Raro'],
  [126, 'Sonar', 'Raro'],
  [127, 'Zen', 'Raro'],
  [128, 'Borboleta', 'Raro'],
  [129, 'Maré', 'Raro'],
  [130, 'Crepúsculo', 'Raro'],
  [131, 'Líquido', 'Épico'],
  [132, 'Neon', 'Épico'],
  [133, 'Holograma', 'Épico'],
  [134, 'Estrelas', 'Épico'],
  [135, 'Raios', 'Épico'],
  [136, 'Magma', 'Épico'],
  [137, 'Pérola', 'Épico'],
  [138, 'Átomo', 'Épico'],
  [139, 'Tornado', 'Épico'],
  [140, 'Orquídea', 'Épico'],
  [141, 'Granada', 'Épico'],
  [142, 'Brasa', 'Épico'],
  [143, 'Lava', 'Lendário'],
  [144, 'Galáxia', 'Lendário'],
  [145, 'Chamas', 'Lendário'],
  [146, 'Nebulosa', 'Lendário'],
  [147, 'Coroa', 'Lendário'],
];
export const giftOf = (k: number) => GIFT_BORDERS.find(g => g[0] === k);
export const seqBorderOf = (k: number) => SEQ_BORDERS.find(b => b[0] === k);

/* o que o banco manda (house_stats e gift_state) */
export type StatMembro = { user_id: string; total_points: number; tasks_done: number; best_streak: number; streak?: { n?: number } | null };
export type Stats = {
  members: StatMembro[];
  weeks_hit: number;
  purchases_priced: number;
  badges: { user_id: string; early: number; night: number; wknd: number; bills_paid: number }[];
  /* o fechamento de cada semana (a meta que valeu) */
  weeks?: { ws: string; goal: number }[] | null;
};
export type Presente = { from: string | null; carry: number; owned: number[]; today: boolean; day?: string; videos?: number; pontos?: boolean };
export type MembroPerfil = { user_id: string; display_name: string; title?: string | null; border?: number | null; steps_stage?: number | null; photo?: string | null; avatar?: string | null };

/* o que as contas leem */
export type CtxPerfil = {
  eu: string;
  hoje: string;
  stats: Stats | null;
  presente: Presente | null;
  membros: MembroPerfil[];
  conclusoes: { user_id: string; points?: number | null; completed_at: string; task_id?: string | null; title?: string }[];
  idas: { priced_count?: number | null; created_by?: string | null; created_at?: string | null }[];
  precos: ItemPreco[];
  /* os dias em que a pessoa usou cada parte do app (para a barra da surpresa) */
  usos: { dia: string; parte: string }[];
  /* as contas pagas (o selo Conta paga: vale o maior entre o banco e o carregado) */
  pagamentos?: { paid_by?: string | null; paid?: boolean | null }[];
  /* o admin com "Liberar tudo" ligado (Seu perfil): todas as bordas e títulos dele valem */
  tudo?: boolean;
};
const tudoDe = (c: CtxPerfil, uid: string) => !!c.tudo && uid === c.eu;

/* a cor do anel que a pessoa escolheu (members.border; bordas/anel.ts decide se ainda vale) */
export const escolhaDoAnelDe = (c: CtxPerfil, uid: string) => c.membros.find(m => m.user_id === uid)?.border ?? null;

export function nivelDe(total: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && total >= LEVELS[i + 1][0]) i++;
  const cur = LEVELS[i][0],
    next = LEVELS[i + 1]?.[0];
  return { n: i + 1, nome: LEVELS[i][1], pct: next ? Math.round(((total - cur) / (next - cur)) * 100) : 100, proximo: next ?? null };
}
export function statDe(c: CtxPerfil, uid: string): StatMembro {
  const m = c.stats?.members?.find(x => x.user_id === uid);
  if (m) return m;
  const mine = c.conclusoes.filter(x => x.user_id === uid);
  return { user_id: uid, total_points: mine.reduce((s, x) => s + Number(x.points || 0), 0), tasks_done: mine.length, best_streak: 0 };
}
export const nivel = (c: CtxPerfil, uid: string) => nivelDe(statDe(c, uid).total_points);
const membro = (c: CtxPerfil, uid: string) => c.membros.find(m => m.user_id === uid) || null;

/* quanto economizou comprando mais barato que da última vez (o mesmo produto, na mesma medida) */
export function economia(precos: ItemPreco[]) {
  let saved = 0;
  const L = precos.filter(i => i.up != null && i.dim && i.amt).sort((a, b) => a.date.localeCompare(b.date));
  for (const i of L) {
    const b = L.filter(x => x.key === i.key && x.dim === i.dim && x.date < i.date).at(-1);
    if (!b) continue;
    const d = (b.up! - i.up!) * i.amt!;
    if (d > 0.004) saved += d;
  }
  return Math.round(saved * 100) / 100;
}

/* sem desafio nem sequência (placar fora de vista, DEC-M-034; Gus 13/12/2026, escolha B do pente fino): os 6 títulos que pediam
   isso agora pedem o que a pessoa vê no app (tarefas feitas, compras e contas). Os nomes e os ids ficam, para o título já escolhido valer */
export const SELOS: [string, string, string, (s: Record<string, number>) => boolean][] = [
  ['first', 'Primeira tarefa', 'Conclua a primeira tarefa', s => s.tasks_done >= 1],
  ['t25', 'Mão na massa', 'Conclua 25 tarefas', s => s.tasks_done >= 25],
  ['t100', 'Incansável', 'Conclua 100 tarefas', s => s.tasks_done >= 100],
  ['s7', 'Embalado', 'Conclua 50 tarefas', s => s.tasks_done >= 50],
  ['s30', 'Imparável', 'Conclua 500 tarefas', s => s.tasks_done >= 500],
  ['w1', 'Casa em dia', 'Pague 3 contas da casa', s => s.bills_paid >= 3],
  ['w4', 'Time afinado', '25 idas ao mercado registradas', s => s.purchases >= 25],
  ['p3', 'De olho no preço', '3 compras registradas com preço', s => s.purchases_priced >= 3],
  ['m10', 'Freguês fiel', '10 idas ao mercado registradas', s => s.purchases >= 10],
  ['sv50', 'Caçador de ofertas', 'Economize R$ 50 comprando mais barato', s => s.saved >= 50],
  ['t250', 'Máquina de tarefas', 'Conclua 250 tarefas', s => s.tasks_done >= 250],
  ['s14', 'Ritmo firme', '10 compras registradas com preço', s => s.purchases_priced >= 10],
  ['w12', 'Casa nota 10', 'Pague 25 contas da casa', s => s.bills_paid >= 25],
  ['early', 'Madrugador', '10 tarefas antes das 8h', s => s.early >= 10],
  ['night', 'Coruja', '10 tarefas depois das 22h', s => s.night >= 10],
  ['wknd', 'Fim de semana produtivo', '20 tarefas no sábado ou domingo', s => s.wknd >= 20],
  ['bill1', 'Conta paga', 'Pague a primeira conta da casa', s => s.bills_paid >= 1],
  ['bill10', 'Guardião das contas', 'Pague 10 contas da casa', s => s.bills_paid >= 10],
];
export function selos(c: CtxPerfil, uid: string) {
  const mine = c.conclusoes.filter(x => x.user_id === uid),
    hr = (x: { completed_at: string }) => new Date(x.completed_at).getHours(),
    dw = (x: { completed_at: string }) => new Date(x.completed_at).getDay();
  const bk = c.stats?.badges?.find(x => x.user_id === uid),
    mx = (n: number | undefined, m: number) => Math.max(Number(n) || 0, m);
  const st = statDe(c, uid);
  const s: Record<string, number> = {
    tasks_done: st.tasks_done,
    best_streak: st.best_streak,
    weeks_hit: c.stats?.weeks_hit ?? 0,
    purchases_priced: c.stats?.purchases_priced ?? c.idas.filter(p => Number(p.priced_count) > 0).length,
    purchases: c.idas.length,
    saved: economia(c.precos),
    early: mx(bk?.early, mine.filter(x => hr(x) < 8).length),
    night: mx(bk?.night, mine.filter(x => hr(x) >= 22).length),
    wknd: mx(bk?.wknd, mine.filter(x => dw(x) === 0 || dw(x) === 6).length),
    bills_paid: mx(bk?.bills_paid, (c.pagamentos || []).filter(p => p.paid !== false && p.paid_by === uid).length),
  };
  return SELOS.map(([id, nome, como, ok]) => ({ id, nome, como, on: ok(s) }));
}
export type Titulo = { nome: string; on: boolean; como: string; selo?: boolean };
export function titulos(c: CtxPerfil, uid: string): Titulo[] {
  const n = nivel(c, uid).n,
    st = membro(c, uid)?.steps_stage || 0,
    t = tudoDe(c, uid);
  return [
    ...LEVELS.map(([, nome], i) => ({ nome, on: t || i < n, como: `Nível ${i + 1}` })),
    ...selos(c, uid).map(b => ({ nome: b.nome, on: t || b.on, como: b.como, selo: true })),
    { nome: STEP_TITLE, on: t || st >= 1, como: 'Terminar o Próximo passo', selo: true },
    { nome: STAGE3_TITLE, on: t || st >= 3, como: 'Usar o dia a dia: tarefas, compras, contas e mural', selo: true },
  ];
}
/* o título em uso: o escolhido (se ainda liberado) ou o do nível */
export function tituloDe(c: CtxPerfil, uid: string) {
  const t = membro(c, uid)?.title;
  return t && titulos(c, uid).some(x => x.on && x.nome === t) ? t : nivel(c, uid).nome;
}

export const nomeDaBorda = (k: number) =>
  k === STEP_BORDER ? 'Estreia' : k === STAGE4_BORDER ? 'Aurora boreal' : seqBorderOf(k)?.[1] || giftOf(k)?.[1] || BORDERS[k - 1] || BORDERS[0];
export function bordaLiberada(c: CtxPerfil, uid: string, k: number) {
  const st = membro(c, uid)?.steps_stage || 0;
  if (tudoDe(c, uid)) return k === STEP_BORDER || k === STAGE4_BORDER || (k >= 1 && k <= 10) || !!seqBorderOf(k) || !!giftOf(k);
  if (k >= 1 && k <= 10) return k <= nivel(c, uid).n;
  if (k === STEP_BORDER) return st >= 2;
  if (k === STAGE4_BORDER) return st >= 4;
  const sq = seqBorderOf(k);
  if (sq) return (statDe(c, uid).best_streak || 0) >= sq[2];
  return uid === c.eu && c.presente ? c.presente.owned.includes(k) : !!giftOf(k);
}
/* a borda em uso: a escolhida (se ainda liberada) ou a do nível */
/* a borda que o avatar mostra: o nível (o anel de luz segue o nível, Homya Seda, Gus 04/12/2026); a borda guardada não vale mais */
export const bordaDe = (c: CtxPerfil, uid: string) => nivel(c, uid).n;
export type ItemBorda = { k: number; nome: string; grupo: 'nivel' | 'passo' | 'seq' | 'presente'; on: boolean; como: string; rar?: string };
export function catalogo(c: CtxPerfil, uid: string): ItemBorda[] {
  const n = tudoDe(c, uid) ? BORDERS.length : nivel(c, uid).n;
  return [
    ...BORDERS.map((nome, i) => ({ k: i + 1, nome, grupo: 'nivel' as const, on: i + 1 <= n, como: `Nível ${i + 1}` })),
    { k: STEP_BORDER, nome: 'Estreia', grupo: 'passo', on: bordaLiberada(c, uid, STEP_BORDER), como: 'Próximo passo' },
    { k: STAGE4_BORDER, nome: 'Aurora boreal', grupo: 'passo', on: bordaLiberada(c, uid, STAGE4_BORDER), como: 'Hábito, água, humor e respirar' },
    ...SEQ_BORDERS.map(([k, nome, d]) => ({ k, nome, grupo: 'seq' as const, on: bordaLiberada(c, uid, k), como: `${d} dias seguidos` })),
    ...GIFT_BORDERS.map(([k, nome, rar]) => ({ k, nome, grupo: 'presente' as const, rar, on: tudoDe(c, uid) || !!c.presente?.owned.includes(k), como: 'Na surpresa' })),
  ];
}
/* as próximas (no máximo 2): a do próximo nível com quanto falta, o Próximo passo, o próximo marco da sequência */
export function proximasBordas(c: CtxPerfil, uid: string) {
  const L = nivel(c, uid),
    st = membro(c, uid)?.steps_stage || 0,
    S = statDe(c, uid),
    out: (string | null)[] = [];
  const lv = (n: number) => (LEVELS[n - 1] && n <= BORDERS.length ? `Nível ${n} · faltam ${Math.max(0, LEVELS[n - 1][0] - S.total_points)} pts` : null);
  out.push(lv(L.n + 1));
  if (st < 2) out.push('Próximo passo');
  const best = S.best_streak || 0,
    sq = SEQ_BORDERS.find(b => b[2] > best);
  if (sq) out.push(`${sq[2]} dias seguidos · faltam ${sq[2] - Math.min(Number(S.streak?.n) || 0, sq[2] - 1)}`);
  if (st >= 2 && st < 4) out.push('Hábito, água, humor e respirar');
  out.push(lv(L.n + 2));
  return out.filter((x): x is string => !!x).slice(0, 2);
}

/* a barra da surpresa: a sobra do último + 15 por parte do app usada em cada dia desde que a barra recomeçou, até 90 por dia
   (a mesma conta de private.gift_points; o banco decide ao abrir) */
export function barraDaSurpresa(c: CtxPerfil) {
  const g = c.presente;
  if (!g?.from) return { pts: 0, hoje: 0, pronta: false, abriuHoje: false };
  const dias: Record<string, Set<string>> = {};
  c.usos.forEach(u => {
    const d = String(u.dia).slice(0, 10);
    if (d >= g.from!) (dias[d] ||= new Set()).add(u.parte);
  });
  const dia = (d: string) => Math.min(GIFT_DAY, (dias[d]?.size || 0) * GIFT_STEP),
    hoje = dia(c.hoje);
  const pts = Math.max(0, (g.carry || 0) + Object.keys(dias).reduce((s, d) => s + dia(d), 0));
  const abriuHoje = !!g.today && (g.day || c.hoje) === c.hoje;
  return { pts, hoje, pronta: !abriuHoje && pts >= GIFT_GOAL && g.owned.length < GIFT_BORDERS.length, abriuHoje };
}
/* os usos do dia (tarefas, compras, contas, hábitos) a partir do que o app carregou */
export function usosDe(
  eu: string,
  d: {
    conclusoes: { user_id: string; completed_at: string; task_id?: string | null; title?: string }[];
    entradas: { user_id: string; on_day: string }[];
    compras: { added_by?: string | null; created_at?: string | null }[];
    idas: { created_by?: string | null; created_at?: string | null }[];
    pagamentos: { paid_by?: string | null; paid?: boolean | null; paid_on?: string | null }[];
  },
) {
  const out: { dia: string; parte: string }[] = [];
  d.conclusoes.forEach(x => x.user_id === eu && out.push({ dia: diaLocal(x.completed_at), parte: !x.task_id && x.title === 'Ida ao mercado' ? 'shop' : 'tasks' }));
  d.entradas.forEach(x => x.user_id === eu && out.push({ dia: x.on_day, parte: 'goals' }));
  d.compras.forEach(x => x.added_by === eu && x.created_at && out.push({ dia: diaLocal(x.created_at), parte: 'shop' }));
  d.idas.forEach(x => x.created_by === eu && x.created_at && out.push({ dia: diaLocal(x.created_at), parte: 'shop' }));
  d.pagamentos.forEach(x => x.paid_by === eu && x.paid !== false && x.paid_on && out.push({ dia: x.paid_on, parte: 'bills' }));
  return out;
}
export const hojeDoPerfil = hojeStr;

/* a borda de alguém de outra casa (bdOk do PWA): a escolhida, se é especial ou do nível que já tem; senão a do nível */
export const bordaDeFora = (b: number | null | undefined, n: number) =>
  b && (b === STEP_BORDER || b === STAGE4_BORDER || seqBorderOf(b) || (b >= 101 && b <= 147) || (b >= 1 && b <= n)) ? b : n;
