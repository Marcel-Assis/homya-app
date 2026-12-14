/* Fazer um hábito junto com alguém da casa (Gus 12/12/2026, prints em project-files/habitos-juntos, DEC-M-121 e DEC-M-122).
   Cada pessoa continua dona do próprio hábito, que segue Só eu; a dupla (habit_duos, v224) só liga os dois. O banco nunca abre os
   registros de uma pessoa para a outra: cada aparelho monta o resumo da própria pessoa (resumoParaDupla) e grava pela fila
   (dupla_mostrar); o outro lê só esse resumo. Tempo, ritmo, peso, calorias, refeições e anotações não saem do aparelho.
   Sem competição (Gus 12/12/2026 19:10): cada pessoa é comparada só consigo mesma ("12% mais que na semana passada"); os dois
   veem juntos a evolução de cada um. Regras sem tela e sem rede, testadas em __tests__/dupla.test.ts. */
import { diasEntre, somarDias } from '@/lib/datas';
import { inicio, logDoPeriodo, type Ctx, type Habito } from './base';
import { balancoDoDia } from './energia';
import { progresso } from './progresso';

/* o que a outra pessoa vê: p = quanto do próprio alvo (0 a 1, pode passar), t = a frase curta do progresso ("9 de 15 km"),
   e = a evolução dela comparada com ela mesma, d = os 7 dias da semana (1 fez, 0 não, - ainda não chegou), h = fez hoje,
   q = o dia em que o resumo foi feito (o de outra semana não vale mais) */
export type ResumoDupla = { p?: number; t?: string; e?: string; d?: string; h?: 0 | 1; q?: string };
export type Dupla = {
  id: string;
  household_id: string;
  created_by: string;
  partner: string;
  goal_a: string;
  goal_b: string | null;
  kind: string;
  title: string;
  status: 'open' | 'active' | 'no' | 'left';
  view_a: ResumoDupla | null;
  view_b: ResumoDupla | null;
  cheer_a: string | null;
  cheer_b: string | null;
  created_at: string;
  accepted_at: string | null;
};

/* dado de saúde (o ciclo; o humor também, que saiu do app, DEC-M-200) e o que não é hábito ficam fora: o banco recusa os mesmos (dupla_convidar) */
export const FORA_DA_DUPLA = new Set(['cycle', 'mood', 'save', 'debt', 'steps', 'meta', 'rotina']);
export const podeFazerJunto = (g: Habito) => g.status === 'active' && !FORA_DA_DUPLA.has(g.kind);

export const viva = (d: Dupla) => d.status === 'open' || d.status === 'active';
export const naDupla = (d: Dupla, u: string) => d.created_by === u || d.partner === u;
/* a dupla viva do hábito (como dono ou como quem aceitou) */
export const duplaDoHabito = (g: Pick<Habito, 'id'>, ds: Dupla[]) => ds.find(d => viva(d) && (d.goal_a === g.id || d.goal_b === g.id)) ?? null;
/* quantas duplas vivas a pessoa tem (o limite do Grátis, PLAN_LIMITS 'duplas') */
export const contarDuplas = (ds: { created_by: string; partner: string; status: string }[], eu: string) =>
  ds.filter(d => (d.status === 'active' && (d.created_by === eu || d.partner === eu)) || (d.status === 'open' && d.created_by === eu)).length;
/* os convites que esperam a minha resposta, só de quem ainda mora na casa */
export const convitesParaMim = (ds: Dupla[], eu: string, membros: { user_id: string }[]) =>
  ds.filter(d => d.status === 'open' && d.partner === eu && membros.some(m => m.user_id === d.created_by));

/* o meu lado e o do outro */
export function lados(d: Dupla, eu: string) {
  const souA = d.created_by === eu;
  return {
    outro: souA ? d.partner : d.created_by,
    meuGoal: souA ? d.goal_a : d.goal_b,
    minhaVista: souA ? d.view_a : d.view_b,
    vistaDoOutro: souA ? d.view_b : d.view_a,
    minhaForca: souA ? d.cheer_a : d.cheer_b,
    forcaDoOutro: souA ? d.cheer_b : d.cheer_a,
  };
}

/* os tipos que se medem em quantidade (km, copos, páginas, vezes): a evolução compara a soma; os outros contam os dias */
const SOMA = new Set(['habit', 'run', 'water', 'read', 'study', 'count', 'fight', 'calm', 'tasks']);
/* os tipos em que o número do progresso é seguro de mostrar ("9 de 15 km"); nos outros (peso, dieta, sono, jejum) só os dias */
const FRASE_DO_PROGRESSO = new Set(['habit', 'run', 'water', 'read', 'study', 'count', 'fight', 'calm', 'gym', 'tasks', 'quit']);

const QUANDO: Record<string, string> = { day: 'ontem', week: 'na semana passada', month: 'no mês passado' };
const periodoDe = (g: Habito) => (g.period === 'day' || g.period === 'month' ? g.period : 'week');

/* o dia conta para a dupla: anotou algo (na dieta, só o dia dentro do plano) */
function feitoNoDia(g: Habito, c: Ctx, dia: string) {
  if (g.kind === 'diet') {
    const B = balancoDoDia(g, c, dia);
    return B.comeu > 0 && (B.resta == null || B.resta >= 0);
  }
  return vezesDoDia(g, c, dia).length > 0;
}
/* o que a pessoa fez no dia, das mesmas fontes da barra do hábito: tarefas concluídas (tipo tarefas ou hábito ligado a uma tarefa)
   e o que foi anotado no hábito */
function vezesDoDia(g: Habito, c: Ctx, dia: string): number[] {
  if (g.kind === 'tasks' || g.kind === 'habit' || g.task_title)
    return logDoPeriodo(g, dia, somarDias(dia, 1), c)
      .filter(v => v.uid === c.eu)
      .map(v => Number(v.v || 0));
  return c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === dia).map(e => Number(e.amount || 0));
}
const somaNoDia = (g: Habito, c: Ctx, dia: string) => vezesDoDia(g, c, dia).reduce((t, v) => t + v, 0);
function medida(g: Habito, c: Ctx, de: string, n: number) {
  let v = 0;
  for (let i = 0; i < n; i++) {
    const dia = somarDias(de, i);
    v += SOMA.has(g.kind) ? somaNoDia(g, c, dia) : feitoNoDia(g, c, dia) ? 1 : 0;
  }
  return v;
}

/* a evolução da pessoa comparada com ela mesma: o período de agora até hoje contra o mesmo pedaço do anterior
   ("12% mais que na semana passada", "1 dia a mais que na semana passada", "mais hidratado que ontem"). Vazio sem base */
export function evolucao(g: Habito, c: Ctx): string {
  const per = periodoDe(g),
    de = inicio(per, c.hoje),
    n = diasEntre(de, c.hoje) + 1,
    antes = per === 'day' ? somarDias(de, -1) : per === 'month' ? inicio('month', somarDias(de, -1)) : somarDias(de, -7);
  const agora = medida(g, c, de, n),
    passado = medida(g, c, antes, per === 'month' ? Math.min(n, diasEntre(antes, de)) : n),
    quando = QUANDO[per];
  if (!agora && !passado) return '';
  if (!SOMA.has(g.kind)) {
    const dif = agora - passado;
    if (!dif) return `igual ${quando === 'ontem' ? 'a ontem' : quando.replace('na ', 'à ').replace('no ', 'ao ')}`;
    const nome = per === 'day' ? '' : Math.abs(dif) === 1 ? '1 dia' : `${Math.abs(dif)} dias`;
    return per === 'day' ? (dif > 0 ? 'melhor que ontem' : '') : `${nome} a ${dif > 0 ? 'mais' : 'menos'} que ${quando}`;
  }
  if (!passado) return per === 'day' ? (g.kind === 'water' ? 'mais hidratado que ontem' : 'mais que ontem') : `já mais que ${quando}`;
  const pct = Math.round(((agora - passado) / passado) * 100);
  if (Math.abs(pct) < 5) return `no mesmo ritmo ${quando === 'ontem' ? 'de ontem' : `da ${quando.replace('na ', '').replace('no ', '')}`}`.replace('da mês passado', 'do mês passado');
  if (g.kind === 'water' && per === 'day' && pct > 0) return 'mais hidratado que ontem';
  return `${Math.abs(pct)}% ${pct > 0 ? 'mais' : 'menos'} que ${quando}`;
}

/* os 7 dias da semana (segunda a domingo): 1 fez, 0 não fez, - ainda não chegou */
export function diasDaSemana(g: Habito, c: Ctx) {
  const seg = inicio('week', c.hoje);
  return Array.from({ length: 7 }, (_, i) => {
    const dia = somarDias(seg, i);
    return dia > c.hoje ? '-' : feitoNoDia(g, c, dia) ? '1' : '0';
  }).join('');
}

/* o resumo que vai para a outra pessoa: só o que está aqui, nunca o registro */
export function resumoParaDupla(g: Habito, c: Ctx): ResumoDupla {
  const d = diasDaSemana(g, c),
    feitos = d.split('').filter(x => x === '1').length,
    e = evolucao(g, c).slice(0, 60);
  let p: number, t: string;
  if (FRASE_DO_PROGRESSO.has(g.kind)) {
    const P = progresso(g, c);
    p = P.alvo > 0 ? P.pct : feitos / 7;
    /* o período já está no alto do cartão ("Esta semana"): sai o "na semana" do fim */
    t = (g.kind === 'quit' ? `${P.cur} ${P.cur === 1 ? 'dia sem' : 'dias sem'}` : P.de ? `${P.val} de ${P.de}` : String(P.val)).replace(/ (na semana|no mês|hoje|por dia|por semana)$/, '');
  } else {
    p = feitos / 7;
    t = g.kind === 'diet' ? `no plano em ${feitos} de 7 dias` : `${feitos} de 7 dias`;
  }
  const r: ResumoDupla = { p: Math.round(Math.max(0, Math.min(10, p || 0)) * 100) / 100, t: t.slice(0, 40), d, h: feitoNoDia(g, c, c.hoje) ? 1 : 0, q: c.hoje };
  if (e) r.e = e;
  return r;
}
/* o banco (jsonb) devolve as chaves em outra ordem e o número como veio: compara chave a chave, para não mandar de novo o mesmo */
const KEYS = ['p', 't', 'e', 'd', 'h', 'q'] as const;
export const mesmoResumo = (a: ResumoDupla | null | undefined, b: ResumoDupla | null | undefined) =>
  !!a === !!b && (!a || KEYS.every(k => String(a[k] ?? '') === String(b![k] ?? '')));

/* os pedaços da barra de cada um: nos tipos de quantidade, o quanto do próprio alvo (10 pedaços); nos de dias, os 7 dias da semana */
export function partesDaBarra(kind: string, r: ResumoDupla | null): boolean[] {
  if (!FRASE_DO_PROGRESSO.has(kind) && r?.d) return r.d.split('').map(x => x === '1');
  const n = Math.round(Math.min(1, Math.max(0, r?.p ?? 0)) * 10);
  return Array.from({ length: 10 }, (_, i) => i < n);
}

/* o resumo do outro ainda vale? o de outra semana não conta (a pessoa não abriu o app desde então): fica zerado */
export function vistaValida(v: ResumoDupla | null | undefined, hoje: string, periodo?: string | null): ResumoDupla | null {
  if (!v) return null;
  const dias = (d?: string) => '-------'.split('').map((_, i) => (somarDias(inicio('week', hoje), i) > hoje ? '-' : d?.[i] === '1' ? '1' : '0')).join('');
  if (!v.q || v.q < inicio('week', hoje)) return { p: 0, d: dias(), h: 0 };
  if (v.q === hoje) return v;
  /* de outro dia: no hábito diário o progresso e a evolução eram daquele dia, então zeram; os dias da semana continuam valendo */
  return periodo === 'day' ? { p: 0, d: dias(v.d), h: 0 } : { ...v, h: 0 };
}

/* o verbo do hábito, para "Ana correu hoje" / "Ana ainda não correu hoje" */
const VERBO: Record<string, string> = {
  run: 'correu',
  gym: 'treinou',
  water: 'bebeu água',
  read: 'leu',
  study: 'estudou',
  sleep: 'anotou a noite',
  fight: 'treinou',
  calm: 'respirou',
};
export function fraseDoOutro(nome: string, kind: string, v: ResumoDupla | null) {
  if (!v) return `${nome} ainda não começou`;
  if (kind === 'quit') return `${nome} segue firme`;
  if (kind === 'diet') return v.h ? `${nome} ficou no plano hoje` : `${nome} ainda não anotou hoje`;
  const fez = VERBO[kind] ?? 'fez';
  return v.h ? `${nome} ${fez} hoje` : `${nome} ainda não ${fez} hoje`;
}

/* a primeira letra do nome, para o rostinho da dupla */
export const inicial = (nome: string | null | undefined) => (String(nome ?? '').trim().charAt(0) || '?').toUpperCase();

/* as pílulas do alvo no convite, nos tipos que se criam com um número só (o alvo é de cada um; o de quem chamou não vai junto,
   porque o hábito dele é Só eu). Os outros tipos (água, treino, dieta, sono…) abrem o formulário do tipo para criar o seu */
export const ALVOS_DO_CONVITE: Record<string, { campo: 'rt' | 'pages' | 'target' | 'ml' | 'gt'; valores: number[]; rotulo: (v: number) => string; pergunta: string }> = {
  run: { campo: 'rt', valores: [5, 10, 15, 20], rotulo: v => `${v} km`, pergunta: 'Seu alvo na semana' },
  read: { campo: 'pages', valores: [10, 20, 30], rotulo: v => `${v} páginas`, pergunta: 'Seu alvo por dia' },
  habit: { campo: 'target', valores: [2, 3, 5, 7], rotulo: v => `${v} vezes`, pergunta: 'Quantas vezes na semana' },
  water: { campo: 'ml', valores: [1500, 2000, 2500, 3000], rotulo: v => `${String(v / 1000).replace('.', ',')} L`, pergunta: 'Sua meta por dia' },
  gym: { campo: 'gt', valores: [2, 3, 4, 5], rotulo: v => `${v} treinos`, pergunta: 'Treinos na semana' },
};

/* "Como vocês estão" (Plus): a pessoa contra ela mesma antes da dupla. A média por semana desde que a dupla começou contra a das
   4 semanas antes (soma nos de quantidade, dias nos outros). Só com 2 semanas de dupla e alguma coisa antes; senão, nada */
export function desdeADupla(g: Habito, c: Ctx, comecou: string | null): { pct: number; frase: string } | null {
  if (!comecou) return null;
  const ini = inicio('week', comecou.slice(0, 10)),
    semanas = Math.floor(diasEntre(ini, inicio('week', c.hoje)) / 7);
  if (semanas < 2) return null;
  const depois = medida(g, c, ini, semanas * 7) / semanas,
    antes = medida(g, c, somarDias(ini, -28), 28) / 4;
  if (!(antes > 0)) return null;
  const pct = Math.round(((depois - antes) / antes) * 100);
  return {
    pct,
    frase:
      Math.abs(pct) < 5
        ? 'Desde que a dupla começou, você manteve o seu ritmo de antes.'
        : `Desde que a dupla começou, você faz ${Math.abs(pct)}% ${pct > 0 ? 'mais' : 'menos'} por semana do que antes.`,
  };
}
