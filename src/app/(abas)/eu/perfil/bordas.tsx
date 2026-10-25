/* Eu › Perfil › Bordas: a surpresa do dia, as suas e as próximas */
import { PaginaBordas } from '@/components/eu/Perfil';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Bordas" voltar={['Perfil', '/eu/perfil']} aba="eu">
      <PaginaBordas />
    </Tela>
  );
}
