/* Seu perfil › Ajustes: o que você usa, pausar, notificações, agenda e compras; cada linha com › empurra uma página */
import { Ajustes } from '@/components/eu/Ajustes';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Ajustes" voltar={['Seu perfil', '/voce']}>
      <Ajustes />
    </Tela>
  );
}
