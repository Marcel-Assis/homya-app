/* Seu perfil › Aparência: o tema (Automático, Claro ou Escuro), as cores e o ícone do app */
import { Aparencia } from '@/components/eu/Ajustes';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Aparência" voltar={['Ajustes', '/eu/ajustes']}>
      <Aparencia />
    </Tela>
  );
}
