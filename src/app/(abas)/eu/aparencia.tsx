/* Eu › Aparência: o tema (Automático, Claro ou Escuro) */
import { Aparencia } from '@/components/eu/Ajustes';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Aparência" voltar={['Eu', '/eu']} aba="eu">
      <Aparencia />
    </Tela>
  );
}
