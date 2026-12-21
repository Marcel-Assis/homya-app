/* O banner da Mya no Grátis (Gus 21/12/2026, thread "Revisar o produto e a experiência mobile"): o campo do alto passou a ser só da
   Mya (anotar rápido é pelo +); no Grátis, no lugar dele, um banner no mesmo formato oferece a Mya e chama para o Plus, mostrando o
   que a pessoa perde (PLUS MOSTRA A PERDA, Gus 06/12/2026): um exemplo do que a Mya faria e quantas coisas ela anotou à mão no mês. */
import type { Gasto } from './dinheiro';
import type { Tarefa } from './hoje';
import type { ItemLista } from './compras';

export type AbaDoBanner = 'hoje' | 'casa' | 'compras' | 'financas' | 'pessoal';

/* o exemplo de cada aba: a frase que a pessoa escreveria e o que a Mya faria com ela (a conversa desenhada no banner) */
export const EXEMPLO_DO_BANNER: Record<AbaDoBanner, { frase: string; feito: string }> = {
  hoje: { frase: 'dentista quarta 15h', feito: 'Na agenda · quarta, 15h' },
  casa: { frase: 'banheiro todo sábado, revezando', feito: 'Tarefa da casa · revezando' },
  compras: { frase: 'acabou o arroz e o café', feito: '2 itens na lista' },
  financas: { frase: 'paguei a luz 180', feito: 'Luz paga · R$ 180,00' },
  pessoal: { frase: 'bebi 2 copos de água', feito: 'Água · +500 ml' },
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

/* a perda à vista, embaixo da conversa: só com 2 ou mais (1 não convence) */
export function perdaDoBanner(n: number) {
  return n < 2 ? 'Uma frase e está feito.' : `Este mês você anotou ${n} coisas à mão.`;
}
