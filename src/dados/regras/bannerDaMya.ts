/* O banner da Mya no Grátis (Gus 21/12/2026, thread "Revisar o produto e a experiência mobile"): o campo do alto passou a ser só da
   Mya (anotar rápido é pelo +); no Grátis, no lugar dele, um banner no mesmo formato oferece a Mya e chama para o Plus, mostrando o
   que a pessoa perde (PLUS MOSTRA A PERDA, Gus 06/12/2026): um exemplo do que a Mya faria e quantas coisas ela anotou à mão no mês. */
import type { Gasto } from './dinheiro';
import type { Tarefa } from './hoje';
import type { ItemLista } from './compras';

export type AbaDoBanner = 'hoje' | 'casa' | 'compras' | 'financas' | 'pessoal';

/* a dor de cada aba, a frase que a pessoa escreveria e o que a Mya entrega (a conversa desenhada no banner). Marcel, 31/12/2026
   (DEC-M-267): o exemplo resolve uma dor, com algo que o Grátis não faz; nunca o que já se faz com um toque (marcar uma conta como paga,
   pôr um item na lista). Só promete o que a Mya sabe fazer (blocos do homya-mcp). Quem mora só não vê "entre nós". */
export type ExemploDoBanner = { dor: string; frase: string; feito: string };
const EM_CASA: Record<AbaDoBanner, ExemploDoBanner> = {
  hoje: { dor: 'Tudo atrasou\nde uma vez?', frase: 'reorganiza o que atrasou', feito: 'Espalhado pelos próximos dias' },
  casa: { dor: 'Sobra tudo\npara uma pessoa só?', frase: 'divide a faxina entre nós', feito: 'Cada um com a sua parte, revezando' },
  compras: { dor: 'O que vai ter\nde janta hoje?', frase: 'monta o cardápio da semana', feito: 'Jantares e lista do que falta' },
  financas: { dor: 'O dinheiro acaba\nantes do mês?', frase: 'põe limite em cada gasto', feito: 'Quanto dá no mercado, no lazer…' },
  pessoal: { dor: 'Tudo atrasou\nde uma vez?', frase: 'reorganiza o que atrasou', feito: 'Espalhado pelos próximos dias' },
};
const SOZINHO: Partial<Record<AbaDoBanner, ExemploDoBanner>> = {
  casa: { dor: 'A faxina\nacumulou?', frase: 'monta a faxina da semana', feito: 'Um pouco por dia, já na agenda' },
};
export const exemploDoBanner = (aba: AbaDoBanner, moradores: number): ExemploDoBanner => (moradores > 1 ? EM_CASA[aba] : (SOZINHO[aba] ?? EM_CASA[aba]));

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
