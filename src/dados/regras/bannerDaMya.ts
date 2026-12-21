/* O banner da Mya no Grátis (Gus 21/12/2026, thread "Revisar o produto e a experiência mobile"): o campo do alto passou a ser só da
   Mya (anotar rápido é pelo +); no Grátis, no lugar dele, um banner no mesmo formato oferece a Mya e chama para o Plus, mostrando o
   que a pessoa perde (PLUS MOSTRA A PERDA, Gus 06/12/2026): um exemplo do que a Mya faria e quantas coisas ela anotou à mão no mês. */
import type { Gasto } from './dinheiro';
import type { Tarefa } from './hoje';
import type { ItemLista } from './compras';

export type AbaDoBanner = 'hoje' | 'casa' | 'compras' | 'financas' | 'pessoal';

/* o exemplo de cada aba: a frase que a pessoa escreveria e o que a Mya faria com ela */
export const EXEMPLO_DO_BANNER: Record<AbaDoBanner, string> = {
  hoje: '“dentista quarta 15h” já entra na agenda.',
  casa: '“lavar o banheiro todo sábado, revezando” vira a tarefa da casa.',
  compras: '“acabou o arroz e o café” põe os dois na lista.',
  financas: '“paguei a luz 180” marca a Luz como paga.',
  pessoal: '“bebi 2 copos de água” anota no seu hábito.',
};

type Base = { gastos: Pick<Gasto, 'user_id' | 'day'>[]; tarefas: Pick<Tarefa, 'created_by' | 'created_at'>[]; compras: Pick<ItemLista, 'added_by' | 'created_at'>[] };

/* quantas coisas a pessoa anotou à mão no mês (gastos, tarefas e itens da lista que ela criou), para o banner mostrar a perda */
export function anotadasNoMes(d: Base, eu: string, mes: string) {
  const m = mes.slice(0, 7);
  const doMes = (x: string | null | undefined) => !!x && x.slice(0, 7) === m;
  return (
    d.gastos.filter(g => g.user_id === eu && doMes(g.day)).length +
    d.tarefas.filter(t => t.created_by === eu && doMes(t.created_at)).length +
    d.compras.filter(c => c.added_by === eu && doMes(c.created_at)).length
  );
}

export function detalheDoBanner(aba: AbaDoBanner, n: number) {
  const exemplo = EXEMPLO_DO_BANNER[aba];
  if (n < 2) return exemplo;
  return `${exemplo} Este mês você anotou ${n} coisas à mão.`;
}
