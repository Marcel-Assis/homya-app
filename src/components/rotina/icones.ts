/* os ícones dos tipos de dia e dos blocos da Rotina (Lucide, traço 2) */
import { BedDouble, BookOpen, Briefcase, Dumbbell, House, Moon, Plane, Sun, Sunrise, Coffee, type LucideIcon } from 'lucide-react-native';

import type { Bloco } from '@/dados/regras/rotina';

export const ICONE_DO_DIA: Record<string, LucideIcon> = {
  trabalho: Briefcase,
  folga: Sun,
  livre: BedDouble,
  estudo: BookOpen,
  viagem: Plane,
  casa: House,
  treino: Dumbbell,
  noite: Moon,
};
export const NOME_DO_ICONE: Record<string, string> = {
  trabalho: 'Trabalho',
  folga: 'Folga',
  livre: 'Descanso',
  estudo: 'Estudo',
  viagem: 'Viagem',
  casa: 'Casa',
  treino: 'Treino',
  noite: 'Noite',
};
export const iconeDoDia = (k: string | null | undefined) => ICONE_DO_DIA[k ?? ''] ?? Sun;
export const iconeDoBloco = (b: Bloco, tipo?: string): LucideIcon =>
  b.papel === 'acordar' ? Sunrise : b.papel === 'dormir' || b.papel === 'antes' ? Moon : b.papel === 'turno' ? iconeDoDia(tipo === 'folga' ? 'trabalho' : tipo) : b.liga?.k === 'habito' ? Dumbbell : Coffee;
