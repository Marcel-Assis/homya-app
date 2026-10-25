/* Eu › Minhas casas */
import { MinhasCasas } from '@/components/eu/Casas';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Minhas casas" voltar={['Eu', '/eu']} aba="eu">
      <MinhasCasas />
    </Tela>
  );
}
