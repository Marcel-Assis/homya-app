/* O ícone de cada tipo de conta ou gasto (o PWA usa emoji; o app novo, o traço do Lucide) e o nome sem o emoji do começo */
import { Bus, Car, CreditCard, Droplet, GraduationCap, Home, House, Package, PartyPopper, PiggyBank, Receipt, ShoppingBag, ShoppingCart, Smartphone, Stethoscope, Tv, Utensils, Wifi, Zap, type LucideIcon } from 'lucide-react-native';

import { semEmoji } from '@/lib/datas';

const ICONES: Record<string, LucideIcon> = {
  Moradia: Home, Energia: Zap, Água: Droplet, Internet: Wifi, Celular: Smartphone, Cartão: CreditCard, Streaming: Tv, Transporte: Bus,
  Saúde: Stethoscope, Educação: GraduationCap, Impostos: Receipt, Guardar: PiggyBank, Outros: Package, Mercado: ShoppingCart, Carro: Car,
  'Sua parte da casa': House, 'Comer fora': Utensils, Lazer: PartyPopper, Compras: ShoppingBag,
};
export const iconeDoTipo = (t: string) => ICONES[semEmoji(t)] ?? Package;
export const nomeDoTipo = (t: string) => semEmoji(t) || 'Outros';
