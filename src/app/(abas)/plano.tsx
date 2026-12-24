/* O Plano do mês (e o Orçamento da casa que o substituiu) virou a própria Finanças (Gus 24/12/2026, DEC-M-231, print
   4-financas-inicio): o cartão principal é o orçamento da casa e os limites ficam em "Quanto dá em cada gasto". O 50/30/20, a aba
   Pessoal e o plano dos bolsos eram da vida de cada um e foram para o Nivo (DEC-M-228). O endereço antigo leva à Finanças. */
import { Redirect } from 'expo-router';

export default function Plano() {
  return <Redirect href="/financas" />;
}
