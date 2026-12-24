/* Montar os limites com a divisão da renda (50/30/20) saiu (Gus 24/12/2026, DEC-M-231): a divisão era do dinheiro de cada um e foi
   para o Nivo (DEC-M-228). Os limites da casa ficam na própria Finanças, em "Quanto dá em cada gasto". O endereço antigo leva para lá. */
import { Redirect } from 'expo-router';

export default function PaginaLimites() {
  return <Redirect href="/financas" />;
}
