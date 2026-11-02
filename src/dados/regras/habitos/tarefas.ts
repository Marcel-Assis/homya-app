/* A ligação entre Hábitos e Tarefas (kitTaskDone, kitTaskUndo e goalTasksDone em js/goals-kits.js do PWA), sem tela e sem rede.
   Concluir a tarefa que o hábito pôs em Tarefas ("Treino de pernas", o nome da luta, "Estudar Inglês" com o tempo) marca o hábito;
   e o contrário: anotar hoje no hábito (treino, corrida, estudo, luta) conclui a tarefa dele que vence hoje ou já passou. */
import type { Tarefa } from '../hoje';
import { cfgDe, mesmaTarefa, num, quemPode, type Ctx, type Habito } from './base';
import { CICLO, ESTUDO, daVez, ehCiclo } from './estudo';
import { planos, tarefaDoTreino, treinou } from './treino';

type Base = Pick<Ctx, 'eu' | 'hoje' | 'entradas' | 'membros' | 'habitos'>;
/* o registro que a conclusão põe no hábito: o dia do treino ('@id do treino', 0), a luta do dia (1), os minutos da matéria */
export type Marca = { goal_id: string; amount: number; note: string | null };

const ativos = (c: Base, kind: string) => c.habitos.filter(g => g.kind === kind && g.status === 'active' && quemPode(g, c.membros).includes(c.eu));
const doDia = (g: Habito, c: Base) => c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === c.hoje);

/* concluir hoje a tarefa com este nome: o que vai para cada hábito (minutos: o tempo do cronômetro) */
export function marcasDaTarefa(titulo: string, c: Base, minutos?: number | null): Marca[] {
  const out: Marca[] = [];
  /* luta: a tarefa tem o nome do hábito; marca o treino do dia se ainda não tem */
  const luta = ativos(c, 'fight').find(g => mesmaTarefa(g.title, titulo));
  if (luta) {
    if (!doDia(luta, c).some(e => num(e.amount) > 0)) out.push({ goal_id: luta.id, amount: 1, note: null });
    return out;
  }
  /* treino: "Treino de pernas" marca o dia desse treino, mesmo sem anotar exercício (karatê, dança…) */
  for (const g of ativos(c, 'gym')) {
    const p = planos(g).find(x => (x.wd || []).length && mesmaTarefa(tarefaDoTreino(x.n), titulo));
    if (p && !treinou(g, c as Ctx, p, c.hoje)) out.push({ goal_id: g.id, amount: 0, note: `@${p.id}` });
    if (p) return out;
  }
  /* estudo: o tempo do cronômetro vai para a matéria ("Estudar Inglês") ou, no ciclo, para a da vez */
  if (minutos && minutos > 0)
    for (const g of ativos(c, 'study')) {
      const x = cfgDe(g, ESTUDO);
      const m = ehCiclo(x) && mesmaTarefa(CICLO, titulo) ? daVez(g, c as Ctx, x) : x.subj.find(s => mesmaTarefa(`Estudar ${s.n}`, titulo));
      if (m) return [{ goal_id: g.id, amount: minutos, note: m.id }];
    }
  return out;
}

/* desfazer a conclusão: a marca de treino que ela pôs (só a desse treino, hoje); a luta e os minutos saem pelo id da marca */
export function marcaDoTreinoDeHoje(titulo: string, c: Base) {
  for (const g of ativos(c, 'gym')) {
    const p = planos(g).find(x => mesmaTarefa(tarefaDoTreino(x.n), titulo));
    if (p) return doDia(g, c).filter(e => e.note === `@${p.id}`);
  }
  return [];
}

/* os nomes das tarefas que um registro de hoje conclui. o.note: a matéria do estudo ou '@id do treino'; o.ex: o exercício anotado */
export function tarefasDoRegistro(g: Habito, o: { note?: string | null; ex?: string } = {}, hoje: string): string[] {
  if (g.kind === 'run') return ['Correr'];
  if (g.kind === 'fight') return [g.title];
  if (g.kind === 'study') {
    const x = cfgDe(g, ESTUDO);
    if (ehCiclo(x)) return [CICLO];
    const m = x.subj.find(s => s.id === o.note);
    return m ? [`Estudar ${m.n}`] : [];
  }
  if (g.kind === 'gym') {
    const dia = new Date(`${hoje}T12:00:00`).getDay();
    const ps = planos(g).filter(p => (p.wd || []).length);
    const ex = o.ex ?? (o.note?.includes('|') ? o.note.split('|')[0] : undefined); // o exercício anotado: note = "ex|séries|repetições"
    /* o exercício anotado: o treino de hoje que o tem, senão o outro treino que o tem (anotar o supino na segunda, dia do karatê,
       é o treino de superiores, não conclui o karatê) */
    const comEx = (x: (typeof ps)[number]) => !!ex && (x.ex || []).includes(ex);
    const p = o.note?.startsWith('@') ? ps.find(x => `@${x.id}` === o.note) : ex ? (ps.find(x => (x.wd || []).includes(dia) && comEx(x)) ?? ps.find(comEx)) : undefined;
    /* sem um treino certo, as tarefas de cada treino de hoje */
    return (p ? [p] : ps.filter(x => (x.wd || []).includes(dia))).map(x => tarefaDoTreino(x.n));
  }
  return [];
}

/* as suas tarefas abertas com esses nomes, que vencem hoje ou já passaram (a só sua, só se é sua) */
export function tarefasParaConcluir(nomes: string[], tarefas: Tarefa[], eu: string, hoje: string) {
  if (!nomes.length) return [];
  return tarefas.filter(
    t =>
      t.status === 'open' &&
      t.due_date <= hoje &&
      (t.private ? !t.created_by || t.created_by === eu : !t.assigned_to || t.assigned_to === eu) &&
      nomes.some(n => mesmaTarefa(n, t.title)),
  );
}

/* o fim do aviso: "· tarefa de hoje concluída" */
export const textoDasTarefas = (n: number) => (n ? ` · ${n === 1 ? 'tarefa de hoje concluída' : `${n} tarefas de hoje concluídas`}` : '');
