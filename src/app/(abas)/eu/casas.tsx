/* Ajustes › Minhas casas */
import { MinhasCasas } from '@/components/eu/Casas';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Minhas casas" voltar={['Ajustes', '/voce']}>
      <MinhasCasas />
    </Tela>
  );
}
