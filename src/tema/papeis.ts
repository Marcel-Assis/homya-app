/* Os papéis de parede "Vidro" da Homya Seda (Gus, 13/12/2026, DEC-M-176): planos de vidro escuro com a luz embaixo, um por cor da casa
   (ametista: arcos de vidro fumê; verde: curvas com reflexo esmeralda; âmbar: planos grafite e âmbar; azul: planos azuis no escuro).
   Substituem a Curva e a Dobra (DEC-M-044). Imagens que o Gus mandou, em 887 × 1774 (JPEG 90, sem subamostrar a cor, para o degradê
   escuro não fazer faixas), mais escuras a pedido do Gus (13/12 23:02Z, "deixa mais escuro": 45% do brilho e a luz forte com teto suave em 0,018,
   o desenho igual): o texto suave (#A8A8A8) das linhas soltas fica 6,5:1 até em cima da luz de baixo.
   No claro, os mesmos planos em vidro perolado com a luz na cor da casa (Gus 14/12/2026, DEC-M-195): as áreas mais escuras clareadas com um
   piso suave de luminância (o inverso do teto do escuro), para o texto suave do claro (#5D5D5D) ficar em 4,5:1 até sobre a luz de baixo. */
import type { ImageSourcePropType } from 'react-native';

import type { CorDaCasa, FundoSeda } from './seda';

export const PAPEIS: Record<'escuro' | 'claro', Record<CorDaCasa, ImageSourcePropType>> = {
  escuro: {
    verde: require('../../assets/images/fundos/vidro-verde.jpg'),
    azul: require('../../assets/images/fundos/vidro-azul.jpg'),
    ambar: require('../../assets/images/fundos/vidro-ambar.jpg'),
    ametista: require('../../assets/images/fundos/vidro-ametista.jpg'),
  },
  claro: {
    verde: require('../../assets/images/fundos/vidro-claro-verde.jpg'),
    azul: require('../../assets/images/fundos/vidro-claro-azul.jpg'),
    ambar: require('../../assets/images/fundos/vidro-claro-ambar.jpg'),
    ametista: require('../../assets/images/fundos/vidro-claro-ametista.jpg'),
  },
};

/* a proporção das imagens (largura ÷ altura): o FundoLuz cobre a tela sem distorcer e, quando corta, corta o alto, nunca a luz de baixo */
export const PROPORCAO_DO_PAPEL = 887 / 1774;

/* o papel que vale para o desenho, o tema e a cor; null quando é a Luz */
export function papelDoFundo(desenho: FundoSeda, modo: 'escuro' | 'claro', cor: CorDaCasa): ImageSourcePropType | null {
  if (desenho === 'luz') return null;
  return PAPEIS[modo]?.[cor] ?? null;
}

/* onde a imagem fica numa tela de largura l e altura a: cobre tudo sem distorcer. Tela mais alta que a imagem corta os lados por igual;
   tela mais larga (computador, celular deitado) corta o alto e deixa a luz de baixo à vista */
export function encaixeDoPapel(l: number, a: number): { width: number; height: number; left: number; top: number } {
  if (l <= 0 || a <= 0) return { width: l, height: a, left: 0, top: 0 };
  if (l / a <= PROPORCAO_DO_PAPEL) {
    const w = a * PROPORCAO_DO_PAPEL;
    return { width: w, height: a, left: (l - w) / 2, top: 0 };
  }
  const h = l / PROPORCAO_DO_PAPEL;
  return { width: l, height: h, left: 0, top: a - h };
}
