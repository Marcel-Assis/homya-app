/* O ícone de traço de um cômodo (no lugar do emoji do PWA): pelo id dos cômodos de sempre ou pelo nome (Quarto da Ana → cama) */
import { Bath, BedDouble, CookingPot, Flower2, House, Sofa, WashingMachine, type LucideIcon } from 'lucide-react-native';

import { Icone } from '@/components/ui';
import type { Cor } from '@/tema/tokens';

const POR_ID: Record<string, LucideIcon> = { cozinha: CookingPot, sala: Sofa, banheiro: Bath, quartos: BedDouble, servico: WashingMachine, varanda: Flower2 };
const POR_NOME: [RegExp, LucideIcon][] = [
  [/cozinh/i, CookingPot],
  [/sala|estar/i, Sofa],
  [/banh|lavabo/i, Bath],
  [/quart|suíte|suite/i, BedDouble],
  [/servi|lavand/i, WashingMachine],
  [/varand|jardim|quintal|sacada/i, Flower2],
];
export const iconeDoComodo = (id: string, nome: string) => POR_ID[id] ?? POR_NOME.find(([r]) => r.test(nome))?.[1] ?? House;

export function IconeComodo({ id, nome, tamanho = 18, cor }: { id: string; nome: string; tamanho?: number; cor?: Cor }) {
  return <Icone icone={iconeDoComodo(id, nome)} tamanho={tamanho} cor={cor} />;
}
