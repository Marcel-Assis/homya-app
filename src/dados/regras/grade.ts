/* Tarefas › Dia em grade de horas (agItems, agLayout e agGridHtml do PWA, js/agenda.js): de 15 em 15 min, o que tem hora no seu
   horário (a tarefa sem fim ocupa meia hora), com o sono, a água e as refeições dos seus hábitos; o que não tem hora fica em
   "Sem horário", acima. Horários que se encontram dividem a largura, até 2 lado a lado; do 2º em diante, num grupo de 3 ou mais,
   viram um bloco só "+N" com os nomes, que abre a lista (nada fica escondido atrás de outro). */
import type { Membro } from './hoje';
import { quemPode, type Habito } from './habitos/base';
import { cfgDieta, diaDeDieta } from './habitos/dieta';
import { sonoDe } from './habitos/sono';
import { regraDe, type ItemAgenda } from './tarefas';

export const MIN_SEM_FIM = 30;
export const ATE_2 = 2;
export type BlocoGrade = (
  | { k: 'item'; i: ItemAgenda }
  | { k: 'sono' | 'agua' | 'refeicao'; g: Habito; det: string }
  | { k: 'varios'; itens: BlocoGrade[] }
) & { id: string; titulo: string; s: number; e: number; col: number; n: number };
type Solto = BlocoGrade extends infer B ? (B extends unknown ? Omit<B, 'col' | 'n'> : never) : never;

export const minDe = (h: string | null | undefined) => (h && /^\d{1,2}:\d{2}/.test(h) ? +h.slice(0, h.indexOf(':')) * 60 + +h.slice(h.indexOf(':') + 1, h.indexOf(':') + 3) : null);
export const hmDe = (m: number) => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;

/* o fim de cada item: a tarefa com "Termina", o filme com a duração; o resto, meia hora */
function fimDe(i: ItemAgenda, s: number) {
  const f = i.tipo === 'tarefa' ? minDe(regraDe(i.t).e as string | undefined) : i.tipo === 'filme' ? minDe(i.fim) : null;
  return Math.max(s + 15, f != null && f > s ? f : s + MIN_SEM_FIM);
}

/* os seus hábitos que têm hora (agSleep, agWater e agDiet do PWA). bebeu(g) = quanto já bebeu hoje; agora em minutos, só hoje */
export function habitosNoDia(hs: Habito[], eu: string, membros: Membro[], dia: string, hoje: string, agora: number | null, bebeu: (g: Habito) => number): Solto[] {
  const meus = hs.filter(g => g.status === 'active' && quemPode(g, membros).includes(eu));
  const out: Solto[] = [];
  const wd = new Date(`${dia}T12:00:00`).getDay();
  for (const g of meus) {
    if (g.kind === 'water') {
      const c = { every: 120, from: '08:00', to: '22:00', ...(g.cfg || {}) } as { every: number; from: string; to: string };
      const a = minDe(c.from), z = minDe(c.to), passo = +c.every || 0;
      if (!passo || a == null || z == null || (dia === hoje && bebeu(g) >= (Number(g.target) || 2000))) continue;
      for (let m = a, n = 0; m <= z && n < 24; m += passo, n++)
        if (dia !== hoje || agora == null || m + 30 > agora) out.push({ k: 'agua', g, id: `${g.id}-${m}`, titulo: 'Água', det: hmDe(m), s: m, e: m + 30 });
    } else if (g.kind === 'sleep') {
      const p = sonoDe(g), bed = minDe(p.bed), wake = minDe(p.wake);
      if (bed == null || wake == null) continue;
      /* os dias do plano são os de acordar: a noite entra no dia anterior a um dia do plano */
      if (p.days.includes(wd)) out.push({ k: 'sono', g, id: `${g.id}-a`, titulo: 'Acordar', det: `até ${hmDe(wake)}`, s: Math.max(bed < wake ? bed : 0, Math.min(Math.floor(wake / 60) * 60, wake - 30)), e: wake });
      if (p.days.includes((wd + 1) % 7) && bed > wake) out.push({ k: 'sono', g, id: `${g.id}-d`, titulo: 'Dormir', det: `${hmDe(bed)}–${hmDe(wake)}`, s: bed, e: 1440 });
    } else if (g.kind === 'diet') {
      const c = cfgDieta(g);
      if (!diaDeDieta(c, dia)) continue;
      c.meals.forEach(m => {
        const s = minDe(m.at);
        if (s != null) out.push({ k: 'refeicao', g, id: `${g.id}-${m.id}`, titulo: m.n, det: [hmDe(s), m.foods.map(x => x.n).join(', ')].filter(Boolean).join(' · '), s, e: s + 30 });
      });
    }
  }
  return out;
}

/* lado a lado (agLayout do PWA) */
function arrumar(xs: Solto[]): BlocoGrade[] {
  const ord = [...xs].sort((a, b) => a.s - b.s || b.e - a.e);
  const res: BlocoGrade[] = [];
  const pôr = (g: Solto[]) => {
    const cols: number[] = [];
    const comCol = g.map(it => {
      let c = cols.findIndex(e => e <= it.s);
      if (c < 0) c = cols.push(0) - 1;
      cols[c] = it.e;
      return { ...it, col: c, n: 0 } as BlocoGrade;
    });
    const sobra = cols.length > ATE_2 ? comCol.filter(it => it.col >= ATE_2 - 1) : [];
    const fica = comCol.filter(it => !sobra.includes(it));
    if (sobra.length)
      fica.push({ k: 'varios', itens: sobra, id: `+${sobra[0].id}`, titulo: `+${sobra.length} · ${sobra.map(x => x.titulo).join(', ')}`, s: Math.min(...sobra.map(x => x.s)), e: Math.max(...sobra.map(x => x.e)), col: ATE_2 - 1, n: 0 });
    fica.forEach(it => res.push({ ...it, n: Math.min(cols.length, ATE_2) }));
  };
  let grupo: Solto[] = [], fim = -1;
  ord.forEach(it => {
    if (it.s >= fim && grupo.length) (pôr(grupo), (grupo = []));
    grupo.push(it);
    fim = Math.max(fim, it.e);
  });
  if (grupo.length) pôr(grupo);
  return res;
}

/* o dia inteiro: blocos na grade, o que fica sem horário e as atrasadas (que moram na lista). h0 começa uma hora antes do
   primeiro item ou do agora, sem a madrugada vazia (dia sem nada, às 8h); h1 vai até as 20h ou até o último */
export function gradeDoDia(itens: ItemAgenda[], habitos: Solto[], agora: number | null) {
  const atrasadas = itens.filter(i => i.tipo === 'tarefa' && i.atrasado);
  const resto = itens.filter(i => !(i.tipo === 'tarefa' && i.atrasado));
  const semHora = resto.filter(i => minDe(i.hora) == null);
  const soltos: Solto[] = [
    ...resto
      .filter(i => minDe(i.hora) != null)
      .map(i => {
        const s = minDe(i.hora)!;
        return { k: 'item' as const, i, id: i.id, titulo: i.titulo, s, e: fimDe(i, s) };
      }),
    ...habitos,
  ];
  const blocos = arrumar(soltos);
  const primeiras = [...blocos.map(b => Math.floor(b.s / 60)), ...(agora != null ? [Math.floor(agora / 60)] : [])];
  const h0 = primeiras.length ? Math.max(0, Math.min(...primeiras) - 1) : 8;
  const h1 = Math.min(24, Math.max(20, h0 + 2, ...blocos.map(b => Math.ceil(b.e / 60))));
  return { h0, h1, blocos, semHora, atrasadas };
}
