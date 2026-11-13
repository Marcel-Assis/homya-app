/* o endereço antigo da Rotina (quando ela morava em Pessoal): leva para a aba Rotina */
import { Redirect } from 'expo-router';

export default function RotinaAntiga() {
  return <Redirect href="/rotina" />;
}
