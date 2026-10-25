/* Eu › Ajustes › Agenda no celular */
import { Agenda } from '@/components/eu/Ajustes';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Agenda no celular" voltar={['Ajustes', '/eu/ajustes']} aba="eu">
      <Agenda />
    </Tela>
  );
}
