/* Seu perfil › Ajuda: a busca "Como faço…" e as perguntas por assunto */
import { Ajuda } from '@/components/eu/Ajuda';
import { Tela } from '@/components/ui/Tela';

export default function Pagina() {
  return (
    <Tela titulo="Ajuda" voltar={['Seu perfil', '/voce']}>
      <Ajuda />
    </Tela>
  );
}
