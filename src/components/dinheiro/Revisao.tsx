/* A linha "Pedir para … ver" na janela do gasto e da conta, ou o estado do pedido (revRowHtml do PWA). Só no que é da casa e
   morando com alguém; a resposta (Está certo · Comentar) chega no sino de quem recebeu. */
import { View } from 'react-native';
import { Check, MessageCircle } from 'lucide-react-native';

import { Botao, Escolha, Grupo, Icone, Texto, useAberta, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import type { Revisao } from '@/dados/regras/dinheiro';
import { estadoRev, type TipoRev } from '@/dados/regras/revisao';
import { useRevisao } from '@/dados/revisao';

export function LinhaRevisao({ t, item, m }: { t: TipoRev; item: { id: string; private?: boolean | null; review?: Revisao | null }; m?: string | null }) {
  const { dados, eu } = useDados();
  const enviar = useRevisao();
  const aviso = useAviso();
  const lin = useAberta();
  const outros = dados.membros.filter(x => x.user_id !== eu);
  if (!eu || item.private || !outros.length) return null;
  const nome = (id: string) => dados.membros.find(x => x.user_id === id)?.display_name ?? 'Alguém';
  const r = item.review && (!item.review.m || !m || item.review.m.slice(0, 10) === m) ? item.review : null;
  const e = estadoRev(r, eu, nome);
  const pedir = (to: string) => {
    enviar(t, item.id, 'ask', { to, m });
    aviso(`Pedido enviado para ${nome(to)}`, { desfazer: () => enviar(t, item.id, 'cancel') });
  };
  if (e)
    return (
      <Grupo>
        <View className="min-h-toque flex-row items-center gap-3 px-4 py-2">
          <Icone icone={e.feito ? Check : MessageCircle} tamanho={20} cor={e.feito ? 'success' : 'destaque'} />
          <Texto className="flex-1" numberOfLines={3}>
            {e.texto}
          </Texto>
          {e.meu ? <Botao titulo={r?.st === 'ask' ? 'Desistir' : 'Ok'} tipo="texto" pequeno onPress={() => enviar(t, item.id, r?.st === 'ask' ? 'cancel' : 'seen')} /> : null}
        </View>
      </Grupo>
    );
  if (outros.length === 1) return <Botao titulo={`Pedir para ${outros[0].display_name} ver`} tipo="texto" icone={MessageCircle} className="mb-4" onPress={() => pedir(outros[0].user_id)} />;
  return (
    <Grupo nota="A pessoa responde no sino: “Está certo” ou um comentário.">
      <Escolha
        titulo="Pedir para alguém ver"
        icone={MessageCircle}
        opcoes={outros.map(x => [x.user_id, x.display_name] as [string, string])}
        valor={null}
        mostra="Escolher"
        aoEscolher={to => (lin.fechar(), pedir(to))}
        aberta={lin.aberta === 'rev'}
        aoAbrir={() => lin.abrir('rev')}
      />
    </Grupo>
  );
}
