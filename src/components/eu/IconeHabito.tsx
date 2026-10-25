/* O ícone de cada tipo de hábito (no lugar do emoji, Gus 21/10): traço do Lucide, na cor do texto. O emoji que a pessoa escolheu
   no PWA continua guardado no banco; o app novo mostra o ícone do tipo. As carinhas do humor também viram ícones. */
import {
  Angry,
  Ban,
  BookOpen,
  CircleCheckBig,
  Dumbbell,
  Flower2,
  Footprints,
  Frown,
  Hourglass,
  Gauge,
  GraduationCap,
  Hash,
  Laugh,
  ListChecks,
  Meh,
  Moon,
  Droplet,
  Smile,
  Swords,
  Target,
  Utensils,
  Wind,
  type LucideIcon,
} from 'lucide-react-native';

import { Icone } from '@/components/ui';
import type { Cor } from '@/tema/tokens';

export const ICONE_DO_TIPO: Record<string, LucideIcon> = {
  habit: CircleCheckBig,
  count: Hash,
  number: Gauge,
  tasks: ListChecks,
  water: Droplet,
  quit: Ban,
  calm: Wind,
  cycle: Flower2,
  run: Footprints,
  diet: Utensils,
  study: GraduationCap,
  mood: Smile,
  read: BookOpen,
  fight: Swords,
  sleep: Moon,
  gym: Dumbbell,
  fast: Hourglass,
};
export const iconeDo = (kind: string) => ICONE_DO_TIPO[kind] || Target;
/* 1 Muito mal … 5 Muito bem */
export const ICONE_HUMOR: Record<number, LucideIcon> = { 1: Angry, 2: Frown, 3: Meh, 4: Smile, 5: Laugh };

export function IconeHabito({ kind, tamanho = 18, cor }: { kind: string; tamanho?: number; cor?: Cor }) {
  return <Icone icone={iconeDo(kind)} tamanho={tamanho} cor={cor} />;
}
