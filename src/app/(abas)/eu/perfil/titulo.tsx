/* Eu › Perfil › Título: tocar já usa, com Desfazer */
import { PaginaTitulo } from '@/components/eu/Perfil';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Título" voltar={['Perfil', '/eu/perfil']} aba="eu">
      <PaginaTitulo />
    </Tela>
  );
}
