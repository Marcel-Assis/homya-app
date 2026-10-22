/* Projetos (Tarefas › Mais › Projetos do PWA, js/agenda.js e o kind "steps" de js/goals.js): algo grande dividido em etapas
   (reforma, mudança, quarto do bebê). A tabela é goals (kind = steps), as etapas ficam em steps e cada etapa feita é um
   registro em goal_entries com note = o id da etapa. A etapa ligada a uma tarefa (link.k = task) se marca sozinha quando a
   tarefa é concluída depois de ligar. Sem tela e sem rede. */
import { diaLocal } from '@/lib/datas';
import type { Conclusao } from './hoje';
import { mesmaTarefa, type Entrada, type Habito } from './habitos/base';

export type Etapa = { id: string; t: string; link?: { k: string; title?: string; id?: string; at?: string } | null };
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
    return o?.link ? { id, t, link: o.link } : { id, t };
  });
  return { nome, steps };
}
