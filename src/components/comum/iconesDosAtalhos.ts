/* os ícones das fichas dos atalhos editáveis (Pessoal e Finanças): ficam aqui para a tela e a página Personalizar usarem os mesmos */
import { Calendar, Car, ChartColumn, FilePlus, FileText, Layers, Lightbulb, ListChecks, NotebookPen, PieChart, Plus, Receipt, ShoppingBag, ShoppingCart, Trophy, Wallet, Wind, type LucideIcon } from 'lucide-react-native';

import type { AtalhoDoDinheiro, AtalhoDoPessoal } from '@/dados/regras/atalhos';

/* os ícones das fichas do alto (Seus atalhos) */
export const ICONES_DO_PESSOAL: Record<AtalhoDoPessoal, LucideIcon> = {
  semana: Calendar,
  mes: ChartColumn,
  listas: ShoppingBag,
  ideias: Lightbulb,
  respirar: Wind,
  passados: Trophy,
  notas: NotebookPen,
  tarefas: ListChecks,
  novohabito: Plus,
};

/* os ícones das fichas do alto (Atalhos de Finanças) */
export const ICONES_DO_DINHEIRO: Record<AtalhoDoDinheiro, LucideIcon> = {
  analises: ChartColumn,
  extrato: FileText,
  plano: PieChart,
  bolsos: Layers,
  mercado: ShoppingCart,
  gastos: Receipt,
  carro: Car,
  renda: Wallet,
  novogasto: Plus,
  novaconta: FilePlus,
  compras: ShoppingBag,
};
