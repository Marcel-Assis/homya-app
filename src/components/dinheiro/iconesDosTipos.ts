/* O ícone de cada tipo de gasto e de conta (Gus 25/10: achar de olho na lista do Tipo). Ícone de traço do Lucide; o tipo que a
   casa criou já leva o emoji dela no nome, e fica sem ícone. */
import {
  Bus,
  Car,
  CircleEllipsis,
  CreditCard,
  Droplet,
  Gift,
  GraduationCap,
  HeartPulse,
  House,
  Landmark,
  PartyPopper,
  PawPrint,
  PiggyBank,
  Plane,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  Tv,
  Utensils,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';

import { semEmoji } from '@/lib/datas';

const ICONES: Record<string, LucideIcon> = {
  'Comer fora': Utensils,
  Mercado: ShoppingCart,
  Viagem: Plane,
  Transporte: Bus,
  Carro: Car,
  Saúde: HeartPulse,
  Casa: House,
  Moradia: House,
  Pet: PawPrint,
  Beleza: Sparkles,
  Educação: GraduationCap,
  Presentes: Gift,
  Lazer: PartyPopper,
  Compras: ShoppingBag,
  Energia: Zap,
  Água: Droplet,
  Internet: Wifi,
  Celular: Smartphone,
  Cartão: CreditCard,
  Streaming: Tv,
  Impostos: Landmark,
  Guardar: PiggyBank,
  Outros: CircleEllipsis,
};
/* prontos: os do app (com ou sem o emoji guardado no nome, como "🍽️ Comer fora") */
export const iconeDoTipo = (t: string | null | undefined): LucideIcon | null => (t === '+novo' ? Plus : t ? (ICONES[semEmoji(t).trim()] ?? null) : null);
/* a linha Tipo mostra o ícone do tipo escolhido; sem ícone (o criado pela casa), a etiqueta */
export const iconeDaLinha = (t: string | null | undefined) => iconeDoTipo(t) ?? Tag;
