/* A agenda dos hábitos prontos em Tarefas (kitAgenda do PWA): o treino, a corrida, a luta e o estudo põem uma tarefa só sua em
   cada dia da semana deles, que se repete a cada 7 dias ("Treino de pernas" na terça e na sexta). Na edição a agenda acompanha:
   nome novo renomeia, dia tirado apaga, dia novo cria. Concluir a tarefa marca o hábito (a ligação em src/dados/habitos.ts). */
import { deYmd, somarDias } from '@/lib/datas';
import type { Tarefa } from '../hoje';
import { mesmaTarefa, type Habito } from './base';
import { tarefaDoTreino } from './treino';

export type ItemAgenda = { k: string; t: string; wd: number[]; at?: string | null };
type H = Pick<Habito, 'kind' | 'title' | 'cfg'>;

/* o que o hábito põe na agenda, pela configuração */
export function itensDaAgenda(g: H): ItemAgenda[] {
  const c = (g.cfg || {}) as Record<string, any>,
    dias = (x: { wd?: number[] }) => (Array.isArray(x?.wd) ? x.wd : []);
  if (g.kind === 'gym') return ((c.plan as { id: string; n: string; wd?: number[]; at?: string }[]) || []).filter(p => dias(p).length).map(p => ({ k: p.id, t: tarefaDoTreino(p.n), wd: dias(p), at: p.at || null }));
  if (g.kind === 'run' && dias(c).length) return [{ k: 'run', t: 'Correr', wd: dias(c) }];
  if (g.kind === 'fight' && dias(c).length) return [{ k: 'fight', t: g.title, wd: dias(c) }];
  if (g.kind === 'study' && c.mode === 'cycle') return [{ k: 'cyc', t: 'Ciclo de estudos', wd: [0, 1, 2, 3, 4, 5, 6] }]; // a tarefa de todo dia no ciclo (STUDY_CYC)
  if (g.kind === 'study') return ((c.subj as { id: string; n: string; wd?: number[] }[]) || []).filter(s => dias(s).length).map(s => ({ k: s.id, t: `Estudar ${s.n}`, wd: dias(s) }));
  return [];
}
export const temAgenda = (g: H) => itensDaAgenda(g).length > 0;

const minha = (t: Tarefa, eu: string) => t.status === 'open' && t.created_by === eu && t.recurrence_days === 7;
const diaDa = (t: Tarefa) => deYmd(t.due_date).getDay();
/* a agenda já está em Tarefas? (alguma tarefa sua, semanal, com o nome e num dos dias) */
export const agendaEmTarefas = (itens: ItemAgenda[], tarefas: Tarefa[], eu: string) =>
  tarefas.some(t => minha(t, eu) && itens.some(x => mesmaTarefa(t.title, x.t) && x.wd.includes(diaDa(t))));

/* o que muda em Tarefas: as que entram (sem id, sem casa), as que saem e as que mudam de nome ou de hora.
   novos = [] tira tudo o que a agenda antiga pôs ("Não pôr em Tarefas") */
export function planoDaAgenda(novos: ItemAgenda[], antigos: ItemAgenda[], tarefas: Tarefa[], eu: string, hoje: string) {
  const wd0 = deYmd(hoje).getDay(),
    sai: string[] = [],
    muda: [string, Partial<Tarefa>][] = [],
    entra: Pick<Tarefa, 'title' | 'due_date' | 'due_time' | 'recurrence_days' | 'private' | 'assigned_to'>[] = [];
  antigos.forEach(o => {
    const n = novos.find(x => x.k === o.k);
    tarefas
      .filter(t => minha(t, eu) && mesmaTarefa(t.title, o.t) && o.wd.includes(diaDa(t)))
      .forEach(t => {
        if (!n || !n.wd.includes(diaDa(t))) return void sai.push(t.id);
        const p: Partial<Tarefa> = {};
        if (!mesmaTarefa(n.t, t.title)) p.title = n.t;
        if ((t.due_time || '').slice(0, 5) !== (n.at || '')) p.due_time = n.at || null;
        if (Object.keys(p).length) muda.push([t.id, p]);
      });
  });
  novos.forEach(x =>
    x.wd.forEach(d => {
      const nome = (t: Tarefa) => (muda.find(([id]) => id === t.id)?.[1].title as string | undefined) ?? t.title; // a renomeada já conta com o nome novo
      if (tarefas.some(t => minha(t, eu) && !sai.includes(t.id) && mesmaTarefa(nome(t), x.t) && diaDa(t) === d)) return;
      entra.push({ title: x.t.slice(0, 80), due_date: somarDias(hoje, (d - wd0 + 7) % 7), due_time: x.at || null, recurrence_days: 7, private: true, assigned_to: null });
    }),
  );
  return { entra, sai, muda };
}

/* as outras vezes da mesma tarefa da agenda (a usuária, 02/11): o hábito põe uma tarefa por dia da semana ("Treino de karatê" na
   segunda e na quarta), e mudar o "Quem vê", o "Quem faz" ou a hora numa delas tem de valer nas outras; senão parece que não pegou.
   Só as suas, abertas e semanais, de um hábito seu que tem esse nome na agenda */
export const CAMPOS_DA_AGENDA = ['private', 'assigned_to', 'due_time'] as const;
export function irmasNaAgenda(t: Tarefa, tarefas: Tarefa[], habitos: (H & Pick<Habito, 'status' | 'created_by'>)[], eu: string): Tarefa[] {
  if (t.created_by !== eu || t.recurrence_days !== 7) return [];
  const daAgenda = habitos.some(g => g.status === 'active' && g.created_by === eu && itensDaAgenda(g).some(x => mesmaTarefa(x.t, t.title)));
  if (!daAgenda) return [];
  return tarefas.filter(o => o.id !== t.id && o.status === 'open' && o.created_by === eu && o.recurrence_days === 7 && mesmaTarefa(o.title, t.title));
}
