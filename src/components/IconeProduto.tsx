/* O ícone de um item de compra (no lugar do emoji, Gus 21/10): o do produto quando o nome bate (leite, pão, ovo…), senão o da
   seção do mercado. Traço do Lucide, na cor do mercado (COR_DO_ASSUNTO, identidade Suave, Gus 01/11). */
import {
  Apple,
  Banana,
  Bath,
  Bean,
  Beef,
  Beer,
  Cake,
  Candy,
  Carrot,
  Cherry,
  Citrus,
  Coffee,
  Cookie,
  Croissant,
  CupSoda,
  Droplet,
  Drumstick,
  Egg,
  Fish,
  Grape,
  Ham,
  IceCreamCone,
  Milk,
  Package,
  PawPrint,
  Pizza,
  Popcorn,
  Salad,
  Sandwich,
  Scroll,
  ShoppingBasket,
  Snowflake,
  SprayCan,
  Wheat,
  Wine,
  type LucideIcon,
} from 'lucide-react-native';

import { Icone } from '@/components/ui';
import { chaveProduto } from '@/dados/regras/anotar';
import { SECOES, secaoDe } from '@/dados/regras/compras';
import { COR_DO_ASSUNTO } from '@/tema/tokens';

const DA_SECAO: Record<string, LucideIcon> = {
  horti: Salad,
  padaria: Croissant,
  carnes: Beef,
  frios: Milk,
  mercearia: ShoppingBasket,
  bebidas: CupSoda,
  congelados: Snowflake,
  limpeza: SprayCan,
  higiene: Bath,
  pet: PawPrint,
  outros: Package,
};
const DO_PRODUTO: [LucideIcon, string][] = [
  [Banana, 'banana'],
  [Apple, 'maçã'],
  [Citrus, 'laranja, tangerina, mexerica, limão'],
  [Grape, 'uva'],
  [Cherry, 'morango, cereja'],
  [Carrot, 'cenoura'],
  [Croissant, 'croissant, pão, pão francês'],
  [Sandwich, 'pão de forma, bisnaguinha'],
  [Cake, 'bolo'],
  [Drumstick, 'frango, peito de frango, coxa, sobrecoxa, asa'],
  [Fish, 'peixe, tilápia, salmão, atum, sardinha, camarão'],
  [Ham, 'presunto, bacon, salsicha, linguiça, calabresa, peito de peru'],
  [Milk, 'leite, leite em pó, iogurte'],
  [Egg, 'ovo, ovos, ovo de codorna'],
  [Wheat, 'arroz, farinha, farinha de trigo, macarrão, massa, aveia'],
  [Bean, 'feijão, lentilha, grão de bico'],
  [Coffee, 'café, chá'],
  [Cookie, 'biscoito, bolacha, cream cracker'],
  [Candy, 'chocolate, achocolatado, bala'],
  [Popcorn, 'pipoca'],
  [Droplet, 'água'],
  [CupSoda, 'refrigerante, coca-cola, guaraná, suco'],
  [Beer, 'cerveja'],
  [Wine, 'vinho, espumante'],
  [IceCreamCone, 'sorvete'],
  [Pizza, 'pizza'],
  [Scroll, 'papel higiênico, papel toalha, guardanapo'],
];
const TERMOS: [LucideIcon, string][] = DO_PRODUTO.flatMap(([I, t]) => t.split(', ').map(x => [I, chaveProduto(x)] as [LucideIcon, string]));

export function iconeDoProduto(titulo: string, escolhas: Record<string, string> = {}): LucideIcon {
  const k = chaveProduto(titulo);
  let melhor: LucideIcon | null = null,
    ml = 0;
  TERMOS.forEach(([I, t]) => {
    if ((k === t || k.startsWith(t + ' ')) && t.length > ml) [melhor, ml] = [I, t.length];
  });
  return melhor || DA_SECAO[SECOES[secaoDe(titulo, escolhas)].id] || Package;
}
export const iconeDaSecao = (id: string) => DA_SECAO[id] || Package;

export function IconeProduto({ titulo, escolhas, tamanho = 22 }: { titulo: string; escolhas?: Record<string, string>; tamanho?: number }) {
  return <Icone icone={iconeDoProduto(titulo, escolhas)} tamanho={tamanho} cor={COR_DO_ASSUNTO.mercado} />;
}
