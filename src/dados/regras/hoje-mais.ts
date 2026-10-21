/* O que entra no Hoje além das tarefas, contas e compromissos (testado em __tests__/ligacoes.test.tsx): o gasto do carro vencido ou de
   hoje (carVencidosHoje em js/carro.js do PWA) e o hábito que pede algo hoje (goalsForHome e goalForToday em js/home.js).
   O hábito cuja tarefa já está no Hoje não ganha outra linha: concluir a tarefa já marca o hábito (o sono e a dieta ficam,
   porque anotar a noite e a refeição não se fazem pela tarefa). */
import { carroDe, detalheDoItem, itensDo, proximaVez, valorDoItem, type Abastecimento, type Carro, type ItemCarro } from './carro';
import { doDia, mesmaTarefa, nomesDasTarefas, type Ctx } from './habitos';
import { meusAtivos, ordemDeHoje, pedeHoje } from './habitos/progresso';
import type { ItemHoje, Membro, Tarefa } from './hoje';

/* o carro da casa (o "só eu" de outra pessoa não), para quem cuida do dinheiro (o dependente não) */
export function carroNoHoje(cs: Carro[], ls: Abastecimento[], its: ItemCarro[], membros: Membro[], eu: string, hoje: string): ItemHoje[] {
  const c = carroDe(cs);
  if (!c || (c.private && c.created_by && c.created_by !== eu)) return [];
  if (membros.find(m => m.user_id === eu)?.role === 'dependent') return [];
  return itensDo(c, its)
    .map(it => ({ it, n: proximaVez(it, c, ls, its, hoje) }))
    .filter(x => x.n?.vence && x.n.dias != null && x.n.dias <= 0)
    .sort((a, b) => a.n!.vence!.localeCompare(b.n!.vence!))
    .map(({ it, n }) => {
      const [texto, estado] = detalheDoItem(it, n);
      const v = valorDoItem(it);
      return { tipo: 'carro', id: `carro:${it.id}`, titulo: it.title, detalhe: [texto, c.name || 'Carro'], estado, hora: null, it, valor: v || null };
    });
}

/* os hábitos que pedem algo hoje, na ordem da aba Eu, sem os que já estão no Hoje pela tarefa e sem o "Fiz hoje" já marcado
   (o de 5 vezes na semana feito hoje volta amanhã) */
export function habitosNoHoje(c: Ctx, tarefasDoHoje: Pick<Tarefa, 'title'>[]): ItemHoje[] {
  const pelaTarefa = (g: Ctx['habitos'][number]) =>
    !['sleep', 'diet'].includes(g.kind) && nomesDasTarefas(g).some(([n]) => tarefasDoHoje.some(t => mesmaTarefa(t.title, n)));
  return ordemDeHoje(
    meusAtivos(c).filter(g => pedeHoje(g, c) && !pelaTarefa(g) && !(g.kind === 'habit' && doDia(g, c))),
    c,
  ).map(g => ({ tipo: 'habito', id: `habito:${g.id}`, titulo: g.title, detalhe: [], estado: 'normal', hora: null, g }));
}
