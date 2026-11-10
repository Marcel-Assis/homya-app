/* A Constância do Pessoal (Constancia.tsx): o dia conta quando você fez algo seu, um hábito registrado (sem os de parar) ou uma
   tarefa concluída, como no Hoje (Gus 10/11: o dia em que ele concluiu o Hoje não contava). */
import { diaLocal, somarDias } from '@/lib/datas';
import type { Ctx, Habito } from './base';

export type Dados = { feitos: (d: string) => number; seq: number; melhor: number; hoje: string };

/* quantas coisas suas você fez em cada dia (os hábitos registrados, sem os de parar, e as tarefas concluídas), a sequência de
   agora e a melhor */
export function dadosDaConstancia(ativos: Habito[], c: Ctx): Dados {
  const ids = new Set(ativos.filter(g => g.kind !== 'quit').map(g => g.id));
  const porDia = new Map<string, Set<string>>();
  const marcar = (d: string, k: string) => {
    if (!porDia.has(d)) porDia.set(d, new Set());
    porDia.get(d)!.add(k);
  };
  for (const e of c.entradas) if (e.user_id === c.eu && ids.has(e.goal_id)) marcar(e.on_day, e.goal_id);
  for (const x of c.conclusoes) if (x.user_id === c.eu && x.completed_at) marcar(diaLocal(x.completed_at), x.id);
  const feitos = (d: string) => porDia.get(d)?.size ?? 0;
  let seq = 0;
  for (let d = feitos(c.hoje) ? c.hoje : somarDias(c.hoje, -1); feitos(d); d = somarDias(d, -1)) seq++;
  let melhor = 0,
    corre = 0;
  const dias = [...porDia.keys()].sort();
  for (let i = 0; i < dias.length; i++) {
    corre = i && somarDias(dias[i - 1], 1) === dias[i] ? corre + 1 : 1;
    melhor = Math.max(melhor, corre);
  }
  return { feitos, seq, melhor, hoje: c.hoje };
}
