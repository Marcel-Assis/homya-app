/* Sua semana e Seu mês (js/mes.js): o que a pessoa fez (tarefas e cada hábito) e a comparação com o período anterior. Tudo sai do que
   o app já carregou (conclusões dos últimos 120 dias e os registros dos hábitos). A nota da semana fica em week_checks (uma linha por
   pessoa e semana, a segunda-feira); só a própria pessoa lê. Cada hábito usa a mesma conta do bloco Desempenho dele (perfDe). */
import { deYmd, diaLocal, diasEntre, nomeMes, somarDias } from '@/lib/datas';
import { anterior, ehHabito, inicio, nasceu, proximo, type Ctx, type Habito } from './base';
import { perfDe } from './progresso';
import { venceu } from '../hoje';
import { livros } from './leitura';

export type NotaSemana = { household_id?: string; user_id: string; week: string; rating: number; tags: string[]; updated_at?: string };
/* nota → carinha do Humor (1 a 5) e o nome */
export const NOTAS_SEMANA: Record<number, [number, string]> = { 1: [5, 'Produtiva'], 2: [3, 'Mais ou menos'], 3: [1, 'Procrastinei'] };
export const ATRAPALHOU = ['Cansaço', 'Celular', 'Imprevisto', 'Muita coisa', 'Sem vontade', 'Sem plano'];
const DICAS: Record<string, string> = {
  Cansaço: 'Que tal deixar o mais difícil para a hora em que você tem mais energia?',
  Celular: 'Que tal deixar o celular em outro cômodo na hora das tarefas?',
  Imprevisto: 'Deixe um dia da semana mais leve, para caber o que aparecer.',
  'Muita coisa': 'Escolha as 3 tarefas que mais importam e deixe o resto para depois.',
  'Sem vontade': 'Comece por 5 minutos: no cronômetro da tarefa, o difícil é começar.',
  'Sem plano': 'No domingo, ponha um dia em cada tarefa da semana.',
};
export const DIAS_DE_MARCAR = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

/* o pedaço do mês que vale comparar: o mês inteiro, ou até hoje quando é o mês atual (e o mesmo número de dias no anterior) */
export function faixaDoMes(k: string, hoje: string) {
  const end = proximo('month', k),
    cur = hoje >= k && hoje < end,
    b = cur ? somarDias(hoje, 1) : end;
  const pk = anterior('month', k),
    dias = diasEntre(k, b),
    pb = cur ? (d => (d < k ? d : k))(somarDias(pk, dias)) : k;
  return { a: k, b, cur, pk, pa: pk, pb, prev: undefined as string | undefined };
}
export type Faixa = ReturnType<typeof faixaDoMes>;
export const feitasEntre = (c: Ctx, a: string, b: string) => c.conclusoes.filter(x => x.user_id === c.eu && x.completed_at && (d => d >= a && d < b)(diaLocal(x.completed_at)));
export const variacao = (v: number, p: number) => (p > 0 ? Math.round(((v - p) / p) * 100) : null);
export const variacaoTexto = (ch: number | null, prev: string) => (ch == null ? '' : ch === 0 ? `igual ${prev.startsWith('a ') ? 'à' + prev.slice(1) : 'a ' + prev}` : `${ch > 0 ? '▲' : '▼'} ${Math.abs(ch)}% ${ch > 0 ? 'a mais' : 'a menos'} que ${prev}`);

/* livre: o detalhe sem a comparação com o anterior (no Grátis, a comparação é do Plus) */
export type LinhaHabito = { g: Habito; v: number; ch: number | null; valor: string; detalhe: string; livre: string };
/* uma linha por hábito com registro no período: o valor e a comparação com o anterior */
export function linhasDosHabitos(R: Faixa, c: Ctx): LinhaHabito[] {
  const prev = R.prev || nomeMes(R.pk);
  return c.habitos
    .filter(g => ehHabito(g) && (g.created_by === c.eu || g.status === 'active'))
    .map(g => {
      const o = perfDe(g, c);
      if (!o) return null;
      const v = o.val(R.a, R.b);
      if (!(v > 0)) return null;
      const pv = nasceu(g, c.hoje) < R.pb ? o.val(R.pa, R.pb) : 0,
        ch = o.media ? null : variacao(v, pv);
      const lidos = g.kind === 'read' ? livros(g).filter(x => x.done && x.done >= R.a && x.done < R.b).length : 0;
      const detalhe = lidos
        ? `${lidos} livro${lidos > 1 ? 's' : ''} terminado${lidos > 1 ? 's' : ''}`
        : o.media
          ? 'média por dia'
          : variacaoTexto(ch, prev) || (R.prev ? 'primeira semana' : 'primeiro mês');
      const livre = lidos || o.media ? detalhe : R.prev ? (R.cur ? 'nesta semana' : 'na semana') : 'no mês';
      return { g, v, ch, valor: o.fmt(v), detalhe, livre };
    })
    .filter((x): x is LinhaHabito => !!x);
}
/* o destaque: a maior subida (tarefas ou um hábito), numa frase */
export function destaque(R: Faixa, tarefas: { n: number; ch: number | null }, linhas: LinhaHabito[]) {
  const nm = nomeMes(R.pk);
  const cands = [{ ch: tarefas.ch, t: `${tarefas.n} tarefas feitas, ${tarefas.ch}% a mais que em ${nm}` }].concat(
    linhas.map(r => ({ ch: r.ch, t: `${r.g.title}: ${r.ch}% a mais que em ${nm}` })),
  );
  const best = cands.filter(x => (x.ch || 0) > 0).sort((a, b) => (b.ch || 0) - (a.ch || 0))[0];
  if (best) return best.t + '.';
  return tarefas.n ? `${tarefas.n} tarefa${tarefas.n > 1 ? 's' : ''} feita${tarefas.n > 1 ? 's' : ''} ${R.cur ? 'até agora' : 'no mês'}. Cada uma conta.` : '';
}
export function seuMes(k: string, c: Ctx) {
  const R = faixaDoMes(k, c.hoje),
    feitas = feitasEntre(c, R.a, R.b),
    antes = feitasEntre(c, R.pa, R.pb);
  const tarefas = { n: feitas.length, ch: variacao(feitas.length, antes.length), pts: feitas.reduce((s, x) => s + Number(x.points || 0), 0) };
  const dias = new Set(feitas.map(x => diaLocal(x.completed_at)).concat(c.entradas.filter(e => e.user_id === c.eu && e.on_day >= R.a && e.on_day < R.b).map(e => e.on_day))).size;
  const linhas = linhasDosHabitos(R, c);
  /* mês a mês: tarefas feitas nos últimos 4 meses (o app guarda 120 dias de conclusões) */
  let s = inicio('month', c.hoje);
  const ms: string[] = [];
  for (let i = 0; i < 4; i++) {
    ms.unshift(s);
    s = anterior('month', s);
  }
  const barras = ms.map(m => {
    const n = feitasEntre(c, m, proximo('month', m)).length;
    return { rotulo: nomeMes(m).slice(0, 3), v: n, dica: `${nomeMes(m)}: ${n} tarefa${n === 1 ? '' : 's'}`, destaque: m === k };
  });
  return { R, tarefas, dias, linhas, destaque: destaque(R, tarefas, linhas), barras, primeiro: anterior('month', ms[0]) >= k, ano: deYmd(k).getFullYear(), nome: nomeMes(k) };
}
/* a linha "Seu mês" em Hábitos: só com algo no mês */
export function resumoDoMes(c: Ctx) {
  const k = inicio('month', c.hoje),
    n = feitasEntre(c, k, somarDias(c.hoje, 1)).length,
    g = linhasDosHabitos(faixaDoMes(k, c.hoje), c).length;
  if (!n && !g) return null;
  return `${n} tarefa${n === 1 ? '' : 's'}${g ? ` · ${g} hábito${g > 1 ? 's' : ''} com registro` : ''}`;
}

/* ---------- Sua semana ---------- */
/* o dia de marcar (padrão domingo); -1 = não lembrar. Fica nas escolhas do Hoje: "semdia_N" em on, "semana" em off */
export function diaDeMarcar(tela: { on: string[]; off: string[] }) {
  if (tela.off.includes('semana')) return -1;
  const m = tela.on.map(x => /^semdia_([0-6])$/.exec(x)).find(Boolean);
  return m ? +m[1] : 0;
}
export const comDiaDeMarcar = (tela: { on: string[]; off: string[] }, d: number) => ({
  ...tela,
  on: [...tela.on.filter(x => !/^semdia_/.test(x)), ...(d > 0 ? [`semdia_${d}`] : [])],
  off: [...tela.off.filter(x => x !== 'semana'), ...(d < 0 ? ['semana'] : [])],
});
/* a semana para marcar: no último dia de marcar; de sexta a domingo, a que está acabando; de segunda a quinta, a anterior */
export function semanaDeMarcar(dia: number, hoje: string) {
  const d = Math.max(0, dia),
    a = somarDias(hoje, -((deYmd(hoje).getDay() - d + 7) % 7));
  return (d + 6) % 7 >= 4 ? inicio('week', a) : anterior('week', inicio('week', a));
}
export const notaDa = (notas: NotaSemana[], eu: string, w: string) => notas.find(r => r.user_id === eu && r.week === w) || null;
export function faixaDaSemana(w: string) {
  const f = deYmd(w),
    l = deYmd(somarDias(w, 6));
  return `${f.getDate()}${f.getMonth() !== l.getMonth() ? ` de ${nomeMes(w)}` : ''} a ${l.getDate()} de ${nomeMes(somarDias(w, 6))}`;
}
export const minutosTexto = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m} min`);
/* uma dica, pelo que a pessoa marcou: o que mais atrapalhou nas últimas 4 semanas */
export function dicaDaSemana(notas: NotaSemana[], eu: string, w: string) {
  const c = notaDa(notas, eu, w);
  if (!c || c.rating === 1 || !c.tags.length) return '';
  const last = [0, 1, 2, 3].map(i => notaDa(notas, eu, somarDias(w, -7 * i))).filter((x): x is NotaSemana => !!x),
    cnt = (t: string) => last.filter(x => x.tags.includes(t)).length;
  const top = c.tags.slice().sort((a, b) => cnt(b) - cnt(a))[0],
    n = cnt(top);
  return `${n > 1 ? `${top} atrapalhou em ${n} das últimas 4 semanas.` : `${top} atrapalhou nesta semana.`} ${DICAS[top] || ''}`.trim();
}
const atrasada = (t: Ctx['tarefas'][number], hoje: string) => venceu(t, hoje) && !t.opts?.in;
export function suaSemana(w: string, c: Ctx, notas: NotaSemana[]) {
  const cur = w === inicio('week', c.hoje),
    b = cur ? somarDias(c.hoje, 1) : somarDias(w, 7),
    pb = somarDias(w, cur ? diasEntre(w, b) - 7 : 0);
  const feitas = feitasEntre(c, w, b),
    n = feitas.length,
    ch = variacao(n, feitasEntre(c, somarDias(w, -7), pb).length);
  const noPrazo = n ? Math.round((feitas.filter(x => x.on_time !== false).length / n) * 100) : null,
    min = feitas.reduce((s, x) => s + Number(x.minutes || 0), 0);
  const nota = notaDa(notas, c.eu, w),
    atrasadas = c.tarefas.filter(t => atrasada(t, c.hoje) && (t.assigned_to ? t.assigned_to === c.eu : t.created_by === c.eu)).length;
  const dica = dicaDaSemana(notas, c.eu, w),
    frase = n
      ? ch && ch > 0
        ? `${n} tarefa${n > 1 ? 's' : ''} feita${n > 1 ? 's' : ''}, ${ch}% a mais que na semana anterior.`
        : `${n} tarefa${n > 1 ? 's' : ''} feita${n > 1 ? 's' : ''}${cur ? ' até agora' : ''}. Cada uma conta.`
      : '',
    fraseLivre = n ? `${n} tarefa${n > 1 ? 's' : ''} feita${n > 1 ? 's' : ''}${cur ? ' até agora' : ''}. Cada uma conta.` : '';
  const linhas = linhasDosHabitos({ a: w, b, pa: somarDias(w, -7), pb, prev: 'a anterior', cur, pk: somarDias(w, -7) }, c);
  const semanas = Array.from({ length: 7 }, (_, i) => somarDias(w, -7 * (6 - i))).map(x => ({ w: x, nota: notaDa(notas, c.eu, x)?.rating || 0 }));
  let s = inicio('week', c.hoje);
  const bw: string[] = [];
  for (let i = 0; i < 8; i++) {
    bw.unshift(s);
    s = anterior('week', s);
  }
  const lb = (x: string) => `${deYmd(x).getDate()}/${deYmd(x).getMonth() + 1}`;
  const barras = bw.map(x => {
    const k = feitasEntre(c, x, somarDias(x, 7)).length;
    return { rotulo: lb(x), v: k, dica: `Semana de ${lb(x)}: ${k} tarefa${k === 1 ? '' : 's'}`, destaque: x === w };
  });
  return {
    cur,
    n,
    ch,
    noPrazo,
    min,
    nota,
    atrasadas: atrasadas && (cur || w === anterior('week', inicio('week', c.hoje))) ? atrasadas : 0,
    dica,
    frase,
    fraseLivre,
    linhas,
    semanas,
    barras,
    primeira: anterior('week', w) < inicio('week', somarDias(c.hoje, -119)),
  };
}
/* no Hoje (e no sino): no dia de marcar e no seguinte, "Como foi sua semana?", até a pessoa marcar. Quem entrou no meio da semana começa na próxima */
export function pedidoDaSemana(c: Ctx, notas: NotaSemana[], dia: number, desde: (string | null | undefined)[]) {
  const atras = dia < 0 ? 9 : (deYmd(c.hoje).getDay() - dia + 7) % 7;
  if (atras > 1) return null;
  const w = semanaDeMarcar(dia, c.hoje);
  if (notaDa(notas, c.eu, w)) return null;
  if (desde.some(d => String(d || '').slice(0, 10) > w)) return null;
  const n = feitasEntre(c, w, somarDias(w, 7)).length;
  /* desde: o dia em que o pedido apareceu (o dia de marcar); o sino conta só até a pessoa abrir o sino depois dele */
  return { w, desde: somarDias(c.hoje, -atras), texto: 'Como foi sua semana?', sub: `${n} tarefa${n === 1 ? '' : 's'} feita${n === 1 ? '' : 's'} · marque em um toque` };
}
/* a nota nova: Produtiva limpa o que atrapalhou; trocar uma etiqueta liga ou desliga (até 6) */
export const comNota = (cur: NotaSemana | null, eu: string, w: string, v: number): NotaSemana => ({ user_id: eu, week: w, rating: v, tags: v === 1 ? [] : cur?.tags || [] });
export const comEtiqueta = (cur: NotaSemana, t: string): NotaSemana => ({ ...cur, tags: cur.tags.includes(t) ? cur.tags.filter(x => x !== t) : [...cur.tags, t].slice(0, 6) });
