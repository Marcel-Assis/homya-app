/* Casa: como está a casa? Os cômodos, a meta e o ranking chegam na fase 5; aqui já aparece a casa aberta. */
import { House, Users } from 'lucide-react-native';

import { Grupo, Linha, Tela, Vazio } from '@/components/ui';
import { useSessao } from '@/dados/sessao';

export default function Casa() {
  const { casa } = useSessao();
  if (!casa) return null;
  return (
    <Tela titulo="Casa">
      <Grupo>
        <Linha icone={House} titulo={casa.name} />
        <Linha icone={Users} titulo="Quem mora" valor={casa.member_count === 1 ? '1 pessoa' : `${casa.member_count} pessoas`} />
      </Grupo>
      <Vazio icone={House} titulo="Os cômodos chegam na fase 5" texto="Cômodos, Dia da faxina, meta, prêmio e ranking. Por enquanto, use o homya.app." />
    </Tela>
  );
}
