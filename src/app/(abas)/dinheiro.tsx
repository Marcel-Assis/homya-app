/* Dinheiro: quanto posso gastar? O "livre para gastar", as contas e os gastos chegam na fase 3. */
import { Wallet } from 'lucide-react-native';
import { Tela, Vazio } from '@/components/ui';

export default function Dinheiro() {
  return (
    <Tela titulo="Dinheiro">
      <Vazio icone={Wallet} titulo="O dinheiro chega na fase 3" texto="Livre para gastar, contas, gastos e o plano. Por enquanto, use o homya.app." />
    </Tela>
  );
}
