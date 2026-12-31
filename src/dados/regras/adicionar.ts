/* Adicionar a um toque (Gus 21/12/2026, DEC-M-217, prints em project-files/adicionar-um-clique): o + abre direto a janela rápida
   no tipo da aba (Compras: Compra; o resto: Tarefa), com Tarefa · Gasto · Conta · Compra no alto, um campo, pílulas prontas e
   Salvar. Desde 31/12/2026 (Marcel, DEC-M-256) o Gasto e a Conta abrem direto a página deles (Conta do mês | Gasto), e em Finanças o
   + já abre nela, na Conta. O formulário completo da tarefa fica em "Mais detalhes" e os outros tipos (agenda, anotação…) no "Mais".
   Aqui ficam as regras sem tela (testadas em __tests__/adicionar-rapido.test.ts). */
import { semEmoji } from '@/lib/datas';

export type TipoRapido = 'tarefa' | 'gasto' | 'conta' | 'compra';
export const TIPOS_RAPIDOS: TipoRapido[] = ['tarefa', 'gasto', 'conta', 'compra'];
/* os que têm página própria: o + abre direto nela, sem passar pela janela rápida */
export const temPagina = (t: TipoRapido): t is 'gasto' | 'conta' => t === 'gasto' || t === 'conta';
export const TITULO_DO_TIPO: Record<TipoRapido, string> = { tarefa: 'Tarefa', gasto: 'Gasto', conta: 'Conta', compra: 'Compra' };

/* o tipo em que a janela abre, pela aba (ou página) onde a pessoa está */
export function tipoDaAba(aba?: string | null): TipoRapido {
  if (aba === 'financas' || aba === 'dinheiro') return 'conta';
  if (aba === 'compras' || aba === 'mercado') return 'compra';
  return 'tarefa';
}

/* o tipo pelo endereço dos widgets (homya:///adicionar?tipo=gasto): o que não for um dos tipos abre em Tarefa */
export const tipoDoEndereco = (t?: string | string[] | null): TipoRapido => {
  const v = Array.isArray(t) ? t[0] : t;
  return (TIPOS_RAPIDOS as string[]).includes(v ?? '') ? (v as TipoRapido) : 'tarefa';
};

/* o que o botão de salvar diz em cada tipo */
export const SALVAR_DO_TIPO: Record<'tarefa' | 'compra', string> = { tarefa: 'Salvar tarefa', compra: 'Pôr na lista' };

/* "paguei a luz" no Gasto (revisão do produto, ok do Gus 22/12/2026, DEC-M-225): quando o nome é o de uma conta do mês que ainda não foi
   paga, o Homya marca a conta como paga com esse valor, em vez de anotar um gasto que somaria com ela. O nome compara sem acento, sem
   "paguei/pago/paga/pagar" e sem "a conta de"; a conta só sua de outra pessoa não entra. */
const SEM_PAGUEI = /^\s*(?:paguei|pagamos|pago|paga|pagar)\s+(?:[ao]\s+)?(?:conta\s+(?:de|da|do)\s+)?(?:[ao]\s+)?/i;
const chaveNome = (s: string) =>
  dobrarNome(semEmoji(s).replace(SEM_PAGUEI, '').replace(/^\s*(?:[ao]\s+)?conta\s+(?:de|da|do)\s+(?:[ao]\s+)?/i, ''))
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
export const tirarPaguei = (s: string) => s.replace(SEM_PAGUEI, '').trim();
export function contaDoGasto<C extends { id: string; title: string; private?: boolean | null; created_by?: string | null }>(nome: string, abertas: C[], eu: string): C | null {
  const n = chaveNome(nome);
  if (n.length < 2) return null;
  const xs = abertas.filter(c => (!c.private || !c.created_by || c.created_by === eu) && chaveNome(c.title) === n);
  return xs.length === 1 ? xs[0] : null;
}
const dobrarNome = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
