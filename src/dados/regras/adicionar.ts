/* Adicionar a um toque (Gus 21/12/2026, DEC-M-217, prints em project-files/adicionar-um-clique): o + abre direto a janela rápida
   no tipo da aba (Finanças: Gasto; Compras: Compra; o resto: Tarefa), com Tarefa · Gasto · Compra no alto, um campo, pílulas
   prontas e Salvar. O formulário completo de antes fica em "Mais detalhes" e os outros tipos (hábito, conta, remédio…) no "Mais".
   Aqui ficam as regras sem tela (testadas em __tests__/adicionar-rapido.test.ts). */
import { lerValor } from './compras';
import { GASTO_TIPOS, tipoDoGasto } from './dinheiro';
import { semEmoji } from '@/lib/datas';

export type TipoRapido = 'tarefa' | 'gasto' | 'compra';
export const TIPOS_RAPIDOS: TipoRapido[] = ['tarefa', 'gasto', 'compra'];
export const TITULO_DO_TIPO: Record<TipoRapido, string> = { tarefa: 'Tarefa', gasto: 'Gasto', compra: 'Compra' };

/* o tipo em que a janela abre, pela aba (ou página) onde a pessoa está */
export function tipoDaAba(aba?: string | null): TipoRapido {
  if (aba === 'financas' || aba === 'dinheiro') return 'gasto';
  if (aba === 'compras' || aba === 'mercado') return 'compra';
  return 'tarefa';
}

/* o tipo pelo endereço dos widgets (homya:///adicionar?tipo=gasto): o que não for um dos três abre em Tarefa */
export const tipoDoEndereco = (t?: string | string[] | null): TipoRapido => {
  const v = Array.isArray(t) ? t[0] : t;
  return (TIPOS_RAPIDOS as string[]).includes(v ?? '') ? (v as TipoRapido) : 'tarefa';
};

/* os tipos de gasto mais comuns, de um toque (o resto o nome escolhe sozinho, como no Novo gasto) */
export const TIPOS_DE_GASTO_RAPIDOS = ['Mercado', '🍽️ Comer fora', 'Transporte', 'Saúde', '🏠 Casa'].filter(t => GASTO_TIPOS.some(([k]) => k === t));

/* o gasto da janela rápida: o valor é obrigatório; sem nome, o nome é o tipo escolhido ("Mercado"); sem tipo escolhido, o nome escolhe */
export type LeituraGasto = { ok: true; titulo: string; valor: number; tipo: string } | { ok: false; erro: string };
export function lerGastoRapido(valorTxt: string, nome: string, tipo: string | null, max: number): LeituraGasto {
  const v = lerValor(valorTxt);
  if (v == null || Number.isNaN(v) || !(v > 0)) return { ok: false, erro: 'Escreva quanto foi, como 12,50.' };
  if (v >= max) return { ok: false, erro: 'O valor passa do limite. Confira os centavos.' };
  const n = nome.replace(/\s+/g, ' ').trim().slice(0, 80);
  const t = tipo ?? (n ? tipoDoGasto(n) : null);
  const titulo = n || (t ? semEmoji(t) : '');
  if (!titulo) return { ok: false, erro: 'Escreva em quê, como Padaria, ou toque num tipo.' };
  return { ok: true, titulo, valor: Math.round(v * 100) / 100, tipo: t ?? 'Outros' };
}

/* o que o botão de salvar diz em cada tipo */
export const SALVAR_DO_TIPO: Record<TipoRapido, string> = { tarefa: 'Salvar tarefa', gasto: 'Salvar gasto', compra: 'Pôr na lista' };
