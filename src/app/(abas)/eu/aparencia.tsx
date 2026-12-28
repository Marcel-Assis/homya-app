/* Ajustes › Aparência: só o tema (DEC-M-249) */
import { AparenciaSeda } from '@/components/eu/AparenciaSeda';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Aparência" voltar={['Ajustes', '/voce']}>
      <AparenciaSeda />
    </Tela>
  );
}
