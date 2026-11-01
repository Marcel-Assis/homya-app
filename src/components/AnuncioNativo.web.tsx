/* na web não há AdMob: a linha fica com o reserva (o Homya Plus), que de todo jeito não aparece (mostraAnuncio barra a web) */
import type { ReactElement } from 'react';

import type { LugarDoAnuncio } from '@/dados/regras/anuncios';

export function AnuncioNativo({ reserva }: { lugar: LugarDoAnuncio; reserva: ReactElement; fechar: ReactElement }) {
  return reserva;
}
