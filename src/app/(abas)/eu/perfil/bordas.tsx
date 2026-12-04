/* Seu perfil › Perfil › Bordas: o anel de luz, o tom de agora e os próximos (Homya Seda, Gus 04/12/2026) */
import { PaginaBordas } from '@/components/eu/Perfil';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Bordas e títulos" voltar={['Perfil', '/eu/perfil']}>
      <PaginaBordas />
    </Tela>
  );
}
