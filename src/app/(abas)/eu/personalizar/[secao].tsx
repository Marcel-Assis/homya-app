/* Personalizar uma seção (projeto de UX, Gus 12/11): a página que o "Personalizar esta tela" do fim da seção abre, e a linha dela em
   Ajustes › Personalizar. As chaves gravam na hora (useTela), então não há botão de salvar. */
import { Redirect, useLocalSearchParams } from 'expo-router';

import { EscolherCasa } from '@/components/casa/Mais';
import { EscolherCompras, SECOES_PERSONALIZAR, ehSecaoPersonalizar, type SecaoPersonalizar } from '@/components/comum/Personalizar';
import { EscolherRotina } from '@/components/rotina/PersonalizarRotina';
import { Texto } from '@/components/ui';
import { Tela, type AbaDoMenu } from '@/components/ui/Tela';
import { porItem } from '@/lib/porItem';

const ONDE: Record<SecaoPersonalizar, [AbaDoMenu, string]> = {
  rotina: ['index', '/rotina'],
  casa: ['casa', '/casa'],
  compras: ['compras', '/compras'],
};

function Conteudo({ secao }: { secao: SecaoPersonalizar }) {
  if (secao === 'casa') return <EscolherCasa />;
  if (secao === 'rotina') return <EscolherRotina />;
  return <EscolherCompras />;
}

function Pagina() {
  const { secao } = useLocalSearchParams<{ secao: string }>();
  if (!ehSecaoPersonalizar(secao)) return <Redirect href="/eu/personalizar" />;
  const s = SECOES_PERSONALIZAR.find(x => x.k === secao)!;
  const [aba, de] = ONDE[secao];
  return (
    <Tela titulo={`Personalizar ${s.titulo}`} voltar={[s.titulo, de as never]} aba={aba}>
      <Texto tom="suave" className="mb-4 px-1">
        {s.frase}
      </Texto>
      <Conteudo secao={secao} />
    </Tela>
  );
}

export default porItem(Pagina, 'secao');
