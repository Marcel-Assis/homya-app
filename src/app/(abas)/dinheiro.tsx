/* o endereço antigo de Finanças (a aba se chamava Dinheiro até 06/12/2026, Gus): avisos, atalhos e links guardados levam para /financas,
   com os mesmos parâmetros */
import { Redirect, useLocalSearchParams } from 'expo-router';

export default function DinheiroAntigo() {
  const params = useLocalSearchParams<Record<string, string>>();
  return <Redirect href={{ pathname: '/financas', params }} />;
}
