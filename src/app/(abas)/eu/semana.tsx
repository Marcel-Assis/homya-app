/* Sua semana e Seu mês viraram a parte Pessoal do Resumo só (DEC-M-190, src/app/(abas)/resumo.tsx). O endereço antigo continua
   funcionando (o pedido "Como foi sua semana?", links guardados): leva ao Resumo, na parte Pessoal, no mesmo período. */
import { Redirect, useLocalSearchParams } from 'expo-router';

export default function PaginaSemana() {
  const { periodo } = useLocalSearchParams<{ periodo?: string }>();
  return <Redirect href={{ pathname: '/resumo', params: { parte: 'pessoal', tipo: periodo === 'mes' ? 'mes' : 'semana' } }} />;
}
