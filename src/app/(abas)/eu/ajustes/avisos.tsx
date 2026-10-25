/* Eu › Ajustes › O que avisar */
import { OQueAvisar } from '@/components/eu/Ajustes';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="O que avisar" voltar={['Ajustes', '/eu/ajustes']} aba="eu">
      <OQueAvisar />
    </Tela>
  );
}
