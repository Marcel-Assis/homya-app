/* Editar Hoje: página empurrada, como os Ajustes do iPhone (o padrão das páginas, Gus 25/10). O voltar recua para o Hoje
   e a aba Hoje fica acesa. As chaves gravam na hora (useTela), então não há botão de salvar. */
import { Tela } from '@/components/ui/Tela';
import { Texto } from '@/components/ui';
import { ConteudoEditarHoje } from '@/components/hoje/Blocos';

export default function EditarHojePagina() {
  return (
    <Tela titulo="Editar Hoje" voltar={['Hoje', '/']} aba="index">
      <Texto tom="suave" className="mb-4 px-1">
        Escolha o que aparece no seu Hoje.
      </Texto>
      <ConteudoEditarHoje />
    </Tela>
  );
}
