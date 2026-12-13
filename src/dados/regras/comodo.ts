/* A página do cômodo (Gus 25/10, "Páginas dedicadas"): o que foi feito ali e por quem, a divisão por pessoa e o cômodo mais
   esquecido da casa. Lê o mesmo contexto da Casa (emDia, ultimaVez e tarefasDoComodo moram em casa.ts). */
import { diaLocal, diasEntre } from '@/lib/datas';
import { comodosDaFeita, comodosDaTarefa, comodosDe, ultimaVez, type CtxCasa, type Feita } from './casa';

/* o que foi feito no cômodo, o mais novo primeiro; desde = o primeiro dia que o Grátis vê (o de antes só conta) */
export function feitasDoComodo(c: CtxCasa, id: string, desde?: string | null) {
  const xs = c.conclusoes.filter(x => !x.private && comodosDaFeita(c, x).includes(id)).sort((a, b) => b.completed_at.localeCompare(a.completed_at));
  return desde ? { lista: xs.filter(x => diaLocal(x.completed_at) >= desde), antes: xs.filter(x => diaLocal(x.completed_at) < desde).length } : { lista: xs, antes: 0 };
}

/* a última vez de uma tarefa do cômodo: quem fez e há quantos dias */
export function ultimaDaTarefa(c: CtxCasa, t: { id: string; title: string }): { quem: string; n: number } | null {
  const f = c.conclusoes.filter(x => x.task_id === t.id || x.title === t.title).sort((a, b) => b.completed_at.localeCompare(a.completed_at))[0];
  return f ? { quem: f.user_id, n: diasEntre(diaLocal(f.completed_at), c.hoje) } : null;
}

/* quem cuidou do cômodo (no que foi feito): a parte de cada morador, do maior para o menor */
export function divisaoDoComodo(fs: Feita[], membros: { user_id: string }[]) {
  const total = fs.length;
  return membros
    .map(m => ({ m: m.user_id, n: fs.filter(f => f.user_id === m.user_id).length }))
    .filter(x => x.n)
    .map(x => ({ ...x, p: total ? x.n / total : 0 }))
    .sort((a, b) => b.n - a.n);
}

/* o cômodo mais esquecido: o que está há mais tempo sem ninguém cuidar (o nunca cuidado, com tarefa, vem antes) */
export function maisEsquecido(c: CtxCasa) {
  const rs = comodosDe(c.info).map(r => ({ r, u: ultimaVez(c, r.id) }));
  /* a tarefa pode ter mais de um cômodo (opts.cs), como em tarefasDoComodo */
  const nunca = rs.find(x => !x.u && c.tarefas.some(t => t.status === 'open' && !t.private && comodosDaTarefa(t).includes(x.r.id)));
  if (nunca) return { r: nunca.r, n: null as number | null };
  const com = rs.filter(x => x.u).sort((a, b) => b.u!.n - a.u!.n)[0];
  return com ? { r: com.r, n: com.u!.n } : null;
}
