/* Casa: como está a casa? As Compras moram aqui. Os cômodos, a meta e o ranking chegam na fase 5. */
import { useRouter } from 'expo-router';
import { House, ShoppingCart, Users } from 'lucide-react-native';

import { Grupo, Linha, Tela, Vazio } from '@/components/ui';
import { useSessao } from '@/dados/sessao';

export default function Casa() {
  const { casa } = useSessao();
  const router = useRouter();
  if (!casa) return null;
  return (
    <Tela titulo="Casa" contexto={casa.name}>
      <Grupo>
        <Linha icone={ShoppingCart} titulo="Compras" aoTocar={() => router.navigate('/compras')} />
      </Grupo>
      <Grupo rotulo="A casa">
        <Linha icone={House} titulo={casa.name} />
        <Linha icone={Users} titulo="Quem mora" valor={casa.member_count === 1 ? '1 pessoa' : `${casa.member_count} pessoas`} />
      </Grupo>
      <Vazio icone={House} titulo="Os cômodos chegam na fase 5" texto="Cômodos, Dia da faxina, meta, prêmio e ranking. Por enquanto, use o homya.app." />
    </Tela>
  );
}
