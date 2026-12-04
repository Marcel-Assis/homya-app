/* Seu perfil › Avisos (Homya Seda, lote 2): ligar os avisos neste aparelho e, logo abaixo, o que avisar (vale para a conta) */
import { Notificacoes, OQueAvisar } from '@/components/eu/Ajustes';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Avisos" voltar={['Seu perfil', '/voce']}>
      <Notificacoes />
      <OQueAvisar />
    </Tela>
  );
}
