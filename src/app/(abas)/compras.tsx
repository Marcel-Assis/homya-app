/* Compras: o que comprar? Mora dentro da Casa (volta para ela). A lista e o Modo mercado chegam na fase 2. */
import { ShoppingCart } from 'lucide-react-native';
import { Tela, Vazio } from '@/components/ui';

export default function Compras() {
  return (
    <Tela titulo="Compras" voltar={['Casa', '/casa']}>
      <Vazio icone={ShoppingCart} titulo="A lista chega na fase 2" texto="Lista em grade, Modo mercado, preços e histórico. Por enquanto, use o homya.app." />
    </Tela>
  );
}
