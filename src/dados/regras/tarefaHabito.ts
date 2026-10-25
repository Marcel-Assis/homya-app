/* A tarefa que um hábito pôs em Tarefas (kitTaskHtml e studyTaskHtml do PWA, js/goals-kits.js e js/estudo.js): na janela da tarefa,
   o treino mostra os exercícios com a última carga e "Registrar treino"; "Correr", "Registrar corrida"; o "Ciclo de estudos", a
   matéria da vez e "Estudar". Só do hábito em que você pode marcar. */
import { mesmaTarefa, podeMarcar, type Ctx, type Habito } from './habitos/base';
import { CICLO, daVez } from './habitos/estudo';
import { nomeDoExercicio, planos, series, tarefaDoTreino, ultimaVez, type Plano } from './habitos/treino';

export type DoHabito =
  | { k: 'treino'; g: Habito; p: Plano; exs: { id: string; n: string; ultima: string }[] }
  | { k: 'corrida'; g: Habito }
  | { k: 'estudo'; g: Habito; materia: { id: string; n: string } };

export function habitoDaTarefa(titulo: string, c: Ctx): DoHabito | null {
  const ativos = c.habitos.filter(g => g.status === 'active' && podeMarcar(g, c));
  if (mesmaTarefa(titulo, CICLO)) {
    for (const g of ativos.filter(x => x.kind === 'study')) {
      const m = daVez(g, c);
      if (m) return { k: 'estudo', g, materia: { id: m.id, n: m.n } };
    }
  }
  for (const g of ativos) {
    if (g.kind === 'run' && mesmaTarefa(titulo, 'Correr')) return { k: 'corrida', g };
    if (g.kind !== 'gym') continue;
    const p = planos(g).find(x => (x.wd || []).length && mesmaTarefa(tarefaDoTreino(x.n), titulo));
    if (p)
      return {
        k: 'treino',
        g,
        p,
        exs: (p.ex || []).map(id => {
          const u = ultimaVez(g, c, id);
          return { id, n: nomeDoExercicio(g, id), ultima: u ? series(u) : '' };
        }),
      };
  }
  return null;
}
