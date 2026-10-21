/* Compras: o que comprar? Mora dentro da Casa (volta para ela). No alto, o campo "Anotar item"; embaixo, a lista por
   corredor, com o carrinho acima do menu. A lista e o Modo mercado chegam na fase 2. */
import { Pressable } from 'react-native';
import { Plus, ShoppingCart } from 'lucide-react-native';

import { Icone, Tela, Texto, Vazio, useAviso } from '@/components/ui';

export default function Compras() {
  const aviso = useAviso();
  return (
    <Tela titulo="Compras" voltar={['Casa', '/casa']}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Anotar item"
        onPress={() => aviso('Anotar item chega na fase 2.')}
        className="mb-2 min-h-[52px] flex-row items-center gap-3 rounded-full border border-border bg-card px-5">
        <Icone icone={Plus} cor="muted-foreground" tamanho={20} />
        <Texto tom="suave">Anotar item</Texto>
      </Pressable>
      <Vazio icone={ShoppingCart} titulo="A lista chega na fase 2" texto="Lista por corredor, Modo mercado, carrinho com o total e preços. Por enquanto, use o homya.app." />
    </Tela>
  );
}
