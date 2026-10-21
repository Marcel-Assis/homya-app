/* O lugar da casa na liga desta semana, para a capa da Casa ("Liga Ouro · 3º lugar"). Vem do ranking de casas (house_ranking, em
   src/dados/pontos.ts); sem ele, ou antes de a casa pontuar na semana, null e a capa mostra só o nome da liga. */
import { lugarNaLiga, useJogo, useRanking } from './pontos';

export function useLugarNaLiga(): number | null {
  const { liga } = useJogo();
  return lugarNaLiga(useRanking(liga).D);
}
