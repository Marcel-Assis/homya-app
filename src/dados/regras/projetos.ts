/* Projetos (Tarefas › Mais › Projetos do PWA, js/agenda.js e o kind "steps" de js/goals.js): algo grande dividido em etapas
   (reforma, mudança, quarto do bebê). A tabela é goals (kind = steps), as etapas ficam em steps e cada etapa feita é um
   registro em goal_entries com note = o id da etapa. A etapa ligada a uma tarefa (link.k = task) se marca sozinha quando a
   tarefa é concluída depois de ligar. Sem tela e sem rede. */
import { diaLocal, diasEntre, somarDias } from '@/lib/datas';
import type { Conclusao } from './hoje';
import { mesmaTarefa, type Entrada, type Habito } from './habitos/base';

/* d: o prazo da etapa (AAAA-MM-DD), u: quem faz, s: 'doing' quando já começou (o Quadro: A fazer · Fazendo · Feito) */
export type Etapa = { id: string; t: string; link?: { k: string; title?: string; id?: string; at?: string } | null; d?: string | null; u?: string | null; s?: 'doing' | null };
export type EstadoEtapa = { uid: string | null; dia: string; entrada?: Entrada; sozinha?: boolean } | null;

const etapasDe = (g: Pick<Habito, 'steps'>) => (Array.isArray(g.steps) ? (g.steps as Etapa[]).filter(x => x && typeof x.t === 'string') : []);

/* os projetos que a pessoa vê: os da casa e os só seus; abertos primeiro, pelos mais novos */
export function projetosDe(gs: Habito[], eu: string) {
  return gs
    .filter(g => g.kind === 'steps' && (!g.private || g.created_by === eu))
    .sort((a, b) => Number(a.status !== 'active') - Number(b.status !== 'active') || String(b.created_at).localeCompare(String(a.created_at)));
}

/* feita à mão (o registro com a nota) ou sozinha, pela tarefa ligada (stepState e stepAuto do PWA) */
export function estadoDaEtapa(g: Pick<Habito, 'id'>, x: Etapa, es: Entrada[], cs: Conclusao[]): EstadoEtapa {
  const e = es.find(y => y.goal_id === g.id && y.note === x.id);
  if (e) return { uid: e.user_id, dia: e.on_day, entrada: e };
  const L = x.link;
  if (L?.k === 'task' && L.title) {
    const c = cs
      .filter(c => mesmaTarefa(c.title, L.title!) && (!L.at || c.completed_at >= L.at))
      .sort((a, b) => a.completed_at.localeCompare(b.completed_at))[0];
    if (c) return { uid: c.user_id, dia: diaLocal(c.completed_at), sozinha: true };
  }
  return null;
}

export function progressoDoProjeto(g: Habito, es: Entrada[], cs: Conclusao[]) {
  const xs = etapasDe(g);
  const st = xs.map(x => estadoDaEtapa(g, x, es, cs));
  const feitas = st.filter(Boolean).length;
  return {
    etapas: xs.map((x, i) => ({ x, st: st[i] })),
    feitas,
    total: xs.length,
    pct: xs.length ? feitas / xs.length : 0,
    texto: xs.length && feitas >= xs.length ? 'tudo feito' : `${feitas} de ${xs.length} etapas`,
  };
}

/* o formulário: o nome e uma etapa por linha (pelo menos 2, até 30, até 80 letras cada); a etapa com o mesmo texto mantém o id
   (e o que já foi marcado nela) */
export function lerProjeto(titulo: string, linhas: string[], antes: Etapa[] = [], novoId: () => string) {
  const nome = titulo.trim().slice(0, 60);
  if (!nome) return { erro: ['titulo', 'Escreva o nome do projeto, como “Reformar o banheiro”.'] as const };
  const ls = linhas.map(s => s.trim().slice(0, 80)).filter(Boolean).slice(0, 30);
  if (ls.length < 2) return { erro: ['etapa', 'Escreva pelo menos 2 etapas e toque no +.'] as const };
  const vistos = new Set<string>();
  const steps: Etapa[] = ls.map(t => {
    const o = antes.find(x => x.t === t && !vistos.has(x.id));
    const id = o ? o.id : novoId().slice(0, 8);
    vistos.add(id);
    return o ? { ...o, id, t } : { id, t };
  });
  return { nome, steps };
}

/* ---------- a página do projeto (Etapas · Quadro · Notas · Atividade) ---------- */
type P = ReturnType<typeof progressoDoProjeto>;
/* o Quadro: o que falta, o que já começou e o feito (o mais novo no alto) */
export function quadroDoProjeto(p: P) {
  return {
    fazer: p.etapas.filter(e => !e.st && e.x.s !== 'doing'),
    fazendo: p.etapas.filter(e => !e.st && e.x.s === 'doing'),
    feito: p.etapas.filter(e => e.st).sort((a, b) => (b.st!.dia || '').localeCompare(a.st!.dia || '')),
  };
}
/* a etapa trocada de coluna (ou com outro prazo, quem faz, nome): as outras ficam como estão */
export const trocarEtapa = (xs: Etapa[], id: string, patch: Partial<Etapa>) =>
  xs.map(x => {
    if (x.id !== id) return x;
    const y: Etapa = { ...x, ...patch };
    (['d', 'u', 's'] as const).forEach(k => y[k] == null && delete y[k]);
    return y;
  });
/* o prazo em palavras: "vence hoje", "vence amanhã", "venceu 12/10", "até 30/10" */
export function textoDoPrazo(d: string | null | undefined, hoje: string) {
  if (!d) return '';
  const n = diasEntre(hoje, d);
  if (n < 0) return n === -1 ? 'atrasada desde ontem' : `atrasada desde ${d.slice(8, 10)}/${d.slice(5, 7)}`; // DEC-M-180
  return n === 0 ? 'vence hoje' : n === 1 ? 'vence amanhã' : `até ${d.slice(8, 10)}/${d.slice(5, 7)}`;
}
/* os prazos para escolher, de hoje até 1 mês */
export const PRAZOS: [number, string][] = [
  [0, 'Hoje'],
  [1, 'Amanhã'],
  [3, 'Em 3 dias'],
  [7, 'Em 1 semana'],
  [14, 'Em 2 semanas'],
  [30, 'Em 1 mês'],
];
export const diaDoPrazo = (n: number, hoje: string) => somarDias(hoje, n);
/* a Atividade: cada etapa feita, com quem e quando, a mais nova primeiro; desde = o primeiro dia que o Grátis vê */
export function atividadeDoProjeto(p: P, desde?: string | null) {
  const xs = quadroDoProjeto(p).feito;
  return { lista: desde ? xs.filter(e => (e.st!.dia || '') >= desde) : xs, antes: desde ? xs.filter(e => (e.st!.dia || '') < desde).length : 0 };
}
/* o ritmo (etapas por semana, nas últimas 4 semanas com algo feito) e quando deve terminar nesse ritmo */
export function ritmoDoProjeto(p: P, hoje: string) {
  const de = somarDias(hoje, -27);
  const n = p.etapas.filter(e => e.st && e.st.dia >= de && e.st.dia <= hoje).length;
  const porSemana = n / 4;
  const faltam = p.total - p.feitas;
  if (!faltam) return { porSemana, fim: null as string | null, faltam };
  return { porSemana, fim: porSemana > 0 ? somarDias(hoje, Math.ceil((faltam / porSemana) * 7)) : null, faltam };
}

/* a tarefa que é uma etapa (a ligação pelo nome, como o stepAuto do PWA): o projeto aberto e a etapa, para a janela da tarefa
   ter "Abrir o projeto" */
export function projetoDaTarefa(titulo: string, gs: Habito[]) {
  for (const g of gs) {
    if (g.kind !== 'steps' || g.status !== 'active') continue;
    const x = ((g.steps as Etapa[]) ?? []).find(e => e.link?.k === 'task' && e.link.title && mesmaTarefa(e.link.title, titulo));
    if (x) return { g, x };
  }
  return null;
}

/* as etapas para o Hoje (Gus 25/10): de um projeto aberto que você vê, com prazo até hoje, ainda não feitas, e suas ou de
   qualquer um (a de outra pessoa fica no projeto); a vencida antes, depois pela ordem do projeto */
export function etapasDeHoje(gs: Habito[], eu: string, hoje: string, es: Entrada[], cs: Conclusao[]) {
  const out: { g: Habito; x: Etapa; atrasada: boolean }[] = [];
  for (const g of projetosDe(gs, eu)) {
    if (g.status !== 'active') continue;
    for (const { x, st } of progressoDoProjeto(g, es, cs).etapas)
      if (!st && x.d && x.d <= hoje && (!x.u || x.u === eu)) out.push({ g, x, atrasada: x.d < hoje });
  }
  return out.sort((a, b) => Number(b.atrasada) - Number(a.atrasada) || (a.x.d ?? '').localeCompare(b.x.d ?? ''));
}
