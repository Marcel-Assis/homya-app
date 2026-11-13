/* o endereço antigo de Metas (a seção saiu em 13/11, Gus): leva para a Rotina, que ficou no lugar dela no menu */
import { Redirect } from 'expo-router';

export default function MetasAntigo() {
  return <Redirect href="/rotina" />;
}
