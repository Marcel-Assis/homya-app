/* Os papéis de parede "dobras" da Homya Seda (Gus, 06/12/2026): Curva e Dobra, bem escuros, um por cor da casa. Imagens prontas, feitas
   por um gerador (project-files/papeis-de-parede-dobras/gerador/gerar2.js, DIM=0.17, 1170 × 2532): a luz mora dentro de cada folha,
   então a borda fica nítida em qualquer tela. Só no tema escuro (no claro, o FundoLuz desenha a Luz). */
import type { ImageSourcePropType } from 'react-native';

import type { CorDaCasa, FundoSeda } from './seda';

export const PAPEIS: Record<Exclude<FundoSeda, 'luz'>, Record<CorDaCasa, ImageSourcePropType>> = {
  curva: {
    verde: require('../../assets/images/fundos/curva-verde.jpg'),
    azul: require('../../assets/images/fundos/curva-azul.jpg'),
    ambar: require('../../assets/images/fundos/curva-ambar.jpg'),
    ametista: require('../../assets/images/fundos/curva-ametista.jpg'),
  },
  dobra: {
    verde: require('../../assets/images/fundos/dobra-verde.jpg'),
    azul: require('../../assets/images/fundos/dobra-azul.jpg'),
    ambar: require('../../assets/images/fundos/dobra-ambar.jpg'),
    ametista: require('../../assets/images/fundos/dobra-ametista.jpg'),
  },
};

/* o papel que vale para o desenho, o tema e a cor; null quando é a Luz (ou o tema claro) */
export function papelDoFundo(desenho: FundoSeda, modo: 'escuro' | 'claro', cor: CorDaCasa): ImageSourcePropType | null {
  if (desenho === 'luz' || modo !== 'escuro') return null;
  return PAPEIS[desenho][cor] ?? null;
}
