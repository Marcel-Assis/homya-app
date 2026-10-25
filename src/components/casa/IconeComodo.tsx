/* O ícone de traço de um cômodo (no lugar do emoji do PWA): o escolhido pela pessoa (Comodo.i, Gus 25/10) ou, sem ele, pelo id
   dos cômodos de sempre ou pelo nome (Quarto da Ana → cama). EscolhaDoIcone é a grade para escolher ao criar ou editar. */
import { Pressable, View } from 'react-native';
import {
  Baby,
  Bath,
  BedDouble,
  BookOpen,
  Car,
  CookingPot,
  Dumbbell,
  Flower2,
  House,
  Laptop,
  PawPrint,
  Shirt,
  Sofa,
  WashingMachine,
  type LucideIcon,
} from 'lucide-react-native';

import { Icone, Texto } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { Cor } from '@/tema/tokens';

/* [chave, ícone, nome para o leitor de tela] */
export const ICONES_COMODO: [string, LucideIcon, string][] = [
  ['cozinha', CookingPot, 'Cozinha'],
  ['sala', Sofa, 'Sala'],
  ['banheiro', Bath, 'Banheiro'],
  ['quarto', BedDouble, 'Quarto'],
  ['bebe', Baby, 'Quarto do bebê'],
  ['servico', WashingMachine, 'Área de serviço'],
  ['varanda', Flower2, 'Varanda ou jardim'],
  ['escritorio', Laptop, 'Escritório'],
  ['estudo', BookOpen, 'Estudo'],
  ['closet', Shirt, 'Closet'],
  ['academia', Dumbbell, 'Academia'],
  ['garagem', Car, 'Garagem'],
  ['pet', PawPrint, 'Cantinho do pet'],
  ['casa', House, 'Outro'],
];
const POR_CHAVE = Object.fromEntries(ICONES_COMODO.map(([k, i]) => [k, i])) as Record<string, LucideIcon>;
const POR_ID: Record<string, LucideIcon> = { cozinha: CookingPot, sala: Sofa, banheiro: Bath, quartos: BedDouble, servico: WashingMachine, varanda: Flower2 };
const POR_NOME: [RegExp, LucideIcon][] = [
  [/cozinh/i, CookingPot],
  [/sala|estar/i, Sofa],
  [/banh|lavabo/i, Bath],
  [/beb[eê]/i, Baby],
  [/quart|suíte|suite/i, BedDouble],
  [/servi|lavand/i, WashingMachine],
  [/varand|jardim|quintal|sacada/i, Flower2],
  [/escrit|home office/i, Laptop],
  [/garag/i, Car],
];
export const iconeDoComodo = (id: string, nome: string, i?: string | null) => (i && POR_CHAVE[i]) || POR_ID[id] || POR_NOME.find(([r]) => r.test(nome))?.[1] || House;
/* a chave que o cômodo mostra hoje (para a grade marcar a certa quando a pessoa ainda não escolheu) */
export const chaveDoIcone = (id: string, nome: string, i?: string | null) => {
  const ic = iconeDoComodo(id, nome, i);
  return ICONES_COMODO.find(([, x]) => x === ic)?.[0] ?? 'casa';
};

export function IconeComodo({ id, nome, icone, tamanho = 18, cor }: { id: string; nome: string; icone?: string | null; tamanho?: number; cor?: Cor }) {
  return <Icone icone={iconeDoComodo(id, nome, icone)} tamanho={tamanho} cor={cor} />;
}

/* a grade dos ícones: o escolhido em tom suave com a borda na cor da paleta, como as fichas escolhidas */
export function EscolhaDoIcone({ valor, aoEscolher }: { valor: string; aoEscolher: (k: string) => void }) {
  return (
    <View className="mb-4">
      <Texto estilo="rotulo" tom="suave" className="mb-2 ml-2 normal-case tracking-normal">
        Ícone
      </Texto>
      <View className="flex-row flex-wrap gap-2 px-1">
        {ICONES_COMODO.map(([k, ic, nome]) => (
          <Pressable
            key={k}
            accessibilityRole="radio"
            accessibilityState={{ selected: k === valor }}
            accessibilityLabel={nome}
            onPress={() => aoEscolher(k)}
            className={cn('h-12 w-12 items-center justify-center rounded-full border', k === valor ? 'border-primary bg-secondary' : 'border-border bg-card')}>
            <Icone icone={ic} tamanho={22} cor={k === valor ? 'primary' : 'foreground'} />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
