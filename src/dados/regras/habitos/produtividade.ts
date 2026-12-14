/* A produtividade da semana (Gus, 10/12/2026, DEC-M-063): a página Sua semana vira o painel do Plus.
   - Sua semana em dia: uma nota de 0 a 100% que junta as tarefas feitas no prazo e os hábitos no ritmo do alvo.
   - Seu ritmo: o dia da semana que mais rende, o mais parado e a parte do dia em que as tarefas saem.
   - O que se liga com o quê: as semanas com um hábito no alvo contra as outras, e as ligações dos hábitos entre si.
   Tudo por regras, sem IA. Só aparece o que se repetiu o bastante; "anda junto" não quer dizer que um causa o outro. */
import { deYmd, diaLocal, diasEntre, somarDias } from '@/lib/datas';
import { inicio, meusAtivos, nasceu, type Ctx, type Habito } from './index';
import { descobertas, fonteDe, type Descoberta } from './analise';

const media = (v: number[]) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0);

/* o hábito no ritmo do alvo na semana w (a semana atual conta só os dias que já passaram, como o "em dia" do Pessoal) */
export function habitoNaSemana(g: Habito, c: Ctx, w: string): boolean | null {
  const f = fonteDe(g, c);
  if (!f) return null;
  const fim = somarDias(w, 7),
    n0 = nasceu(g, c.hoje);
  /* a semana antes de o hábito existir não conta (nem na nota nem nas ligações); a semana em que nasceu cobra só os dias dele */
  if (n0 >= fim) return null;
  const de = n0 > w ? n0 : w,
    ate = fim > c.hoje ? somarDias(c.hoje, 1) : fim,
    /* o ritmo conta os dias que já passaram, sem hoje (hoje ainda dá tempo), como o emDia */
    passados = fim > c.hoje ? diasEntre(de, c.hoje) : diasEntre(de, fim);
  if (f.media) {
    if (!(f.alvoDia > 0)) return null;
    const v = f.val(de, ate);
    return v > 0 ? v >= f.alvoDia * 0.95 : false;
  }
  if (!(f.alvoSemana > 0)) return null;
  return f.val(de, ate) >= (f.alvoSemana * Math.max(0, passados)) / 7;
}

const minhas = (c: Ctx, a: string, b: string) => c.conclusoes.filter(x => x.user_id === c.eu && x.completed_at && (d => d >= a && d < b)(diaLocal(x.completed_at)));
const minhaTarefa = (c: Ctx, t: Ctx['tarefas'][number]) => (t.assigned_to ? t.assigned_to === c.eu : t.created_by === c.eu);

export type SemanaEmDia = { pct: number | null; feitas: number; noPrazo: number; venceram: number; habitos: { no: number; de: number } };
export function semanaEmDia(c: Ctx, w: string): SemanaEmDia {
  const fim = somarDias(w, 7),
    ate = fim > c.hoje ? c.hoje : fim;
  const feitas = minhas(c, w, fim),
    noPrazo = feitas.filter(x => x.on_time !== false).length;
  /* as que venceram na semana e seguem abertas (as do dia de hoje ainda dão tempo) */
  const venceram = c.tarefas.filter(t => t.status === 'open' && minhaTarefa(c, t) && t.due_date >= w && t.due_date < ate).length;
  const hs = meusAtivos(c)
    .map(g => habitoNaSemana(g, c, w))
    .filter((x): x is boolean => x != null);
  const partes: number[] = [];
  if (feitas.length + venceram > 0) partes.push(noPrazo / (feitas.length + venceram));
  if (hs.length) partes.push(hs.filter(Boolean).length / hs.length);
  return {
    pct: partes.length ? Math.round(media(partes) * 100) : null,
    feitas: feitas.length,
    noPrazo,
    venceram,
    habitos: { no: hs.filter(Boolean).length, de: hs.length },
  };
}

/* as últimas 8 semanas (até w) para o gráfico, e a diferença para a semana anterior */
export function semanasEmDia(c: Ctx, w: string) {
  const ws = Array.from({ length: 8 }, (_, i) => somarDias(w, -7 * (7 - i)));
  const lista = ws.map(x => ({ w: x, ...semanaEmDia(c, x) }));
  const atual = lista[7],
    ant = lista[6];
  return { lista, atual, mudou: atual.pct != null && ant.pct != null ? atual.pct - ant.pct : null };
}

/* ---------- Seu ritmo ---------- */
const NOME_DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export type Achado = { id: string; titulo: string; detalhe: string; tom: 'bom' | 'atencao' | 'info' };
export function seuRitmo(c: Ctx, w: string): Achado[] {
  const de = somarDias(w, -49),
    ate = somarDias(w, 7) > c.hoje ? c.hoje : somarDias(w, 7);
  const out: Achado[] = [];
  /* o que foi feito em cada dia: tarefas concluídas e hábitos anotados por você */
  const feito = new Map<string, number>();
  minhas(c, de, ate).forEach(x => feito.set(diaLocal(x.completed_at), (feito.get(diaLocal(x.completed_at)) || 0) + 1));
  c.entradas.filter(e => e.user_id === c.eu && e.on_day >= de && e.on_day < ate).forEach(e => feito.set(e.on_day, (feito.get(e.on_day) || 0) + 1));
  const total = [...feito.values()].reduce((s, x) => s + x, 0);
  if (total >= 20) {
    const porDia = Array.from({ length: 7 }, () => [] as number[]);
    for (let d = de; d < ate; d = somarDias(d, 1)) porDia[deYmd(d).getDay()].push(feito.get(d) || 0);
    const m = porDia.map((l, i) => ({ i, m: media(l), n: l.length })).filter(x => x.n >= 3);
    if (m.length >= 5) {
      const melhor = m.reduce((a, b) => (b.m > a.m ? b : a), m[0]),
        pior = m.reduce((a, b) => (b.m < a.m ? b : a), m[0]);
      if (melhor.m >= 1 && melhor.m >= pior.m * 1.5) {
        const um = (v: number) => `${Math.round(v * 10) / 10}`.replace('.', ',');
        out.push({ id: 'melhor', titulo: `${NOME_DIA[melhor.i]} é o seu melhor dia`, detalhe: `em média ${um(melhor.m)} coisas feitas, entre tarefas e hábitos`, tom: 'bom' });
        out.push({ id: 'pior', titulo: `${NOME_DIA[pior.i]} é o dia mais parado`, detalhe: `em média ${um(pior.m)} ${pior.m === 1 ? 'coisa feita' : 'coisas feitas'}`, tom: 'atencao' });
      }
    }
  }
  /* a parte do dia em que as tarefas saem (com 10 tarefas, no mínimo) */
  const horas = minhas(c, de, ate).map(x => new Date(x.completed_at).getHours());
  if (horas.length >= 10) {
    const partes: [string, (h: number) => boolean][] = [
      ['de manhã', h => h >= 5 && h < 12],
      ['à tarde', h => h >= 12 && h < 18],
      ['à noite', h => h >= 18 || h < 5],
    ];
    const cont = partes.map(([n, f]) => ({ n, k: horas.filter(f).length }));
    const top = cont.reduce((a, b) => (b.k > a.k ? b : a), cont[0]);
    const pc = Math.round((top.k / horas.length) * 10);
    if (pc >= 5) out.push({ id: 'hora', titulo: `Você rende mais ${top.n}`, detalhe: `${pc} de cada 10 tarefas saem ${top.n}`, tom: 'info' });
  }
  return out;
}

/* ---------- O que se liga com o quê ---------- */
export function ligacoesDaSemana(c: Ctx, w: string): Achado[] {
  const out: Achado[] = [];
  const ws = Array.from({ length: 8 }, (_, i) => somarDias(w, -7 * (8 - i))); // as 8 semanas inteiras antes de w
  const tarefas = ws.map(x => minhas(c, x, somarDias(x, 7)).length);
  let melhor: (Achado & { peso: number }) | null = null;
  for (const g of meusAtivos(c)) {
    const no = ws.map(x => habitoNaSemana(g, c, x));
    const sim = tarefas.filter((_, i) => no[i] === true),
      nao = tarefas.filter((_, i) => no[i] === false);
    if (sim.length < 3 || nao.length < 3) continue;
    const a = media(sim),
      b = media(nao);
    if (!(b > 0) || a < b * 1.2) continue;
    const peso = a / b;
    if (melhor && melhor.peso >= peso) continue;
    const um = (v: number) => `${Math.round(v)}`;
    melhor = { id: `tarefas:${g.id}`, titulo: `Semana com ${g.title} no alvo, mais tarefas feitas`, detalhe: `em média ${um(a)} tarefas, contra ${um(b)} nas outras semanas`, tom: 'bom', peso };
  }
  if (melhor) out.push({ id: melhor.id, titulo: melhor.titulo, detalhe: melhor.detalhe, tom: melhor.tom });
  /* as ligações entre hábitos que cada página já achou (o sono e o treino, o treino e a água…) */
  const vistas = new Set<string>();
  meusAtivos(c)
    .flatMap(g => descobertas(g, c).filter(d => /^(sono|com):/.test(d.id)))
    .sort((a, b) => b.peso - a.peso)
    .forEach((d: Descoberta) => {
      if (out.length >= 3 || vistas.has(d.titulo)) return;
      vistas.add(d.titulo);
      out.push({ id: d.id, titulo: d.titulo, detalhe: d.detalhe, tom: d.tom });
    });
  return out;
}
export const semanaAtual = (c: Ctx) => inicio('week', c.hoje);
