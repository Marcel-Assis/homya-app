/* Seu perfil › Aparência (Homya Seda, redesenho etapa 2): Sua Mya, o tema, a cor da casa, o fundo e o ícone do app */
import { AparenciaSeda } from '@/components/eu/AparenciaSeda';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Aparência" voltar={['Seu perfil', '/voce']}>
      <AparenciaSeda />
    </Tela>
  );
}
