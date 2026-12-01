/* O aviso de instalar, no alto do Hoje, só na web do celular (as regras em src/dados/regras/instalar.ts):
   - quem abriu pelo ícone do Homya antigo no iPhone: "Troque pelo ícone novo", com os passos para pôr o novo e apagar o antigo;
   - quem abriu no navegador e não instalou: "Instale o Homya", que no Android abre o "Instalar app" do Chrome num toque e,
     no iPhone (ou no Android sem ele), os passos.
   Uma pílula do Suave com o ícone, o nome, uma linha de detalhe, o › e o X ("Agora não"). Os passos numa janela, numerados. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight, Download, RefreshCw, X } from 'lucide-react-native';

import { useInstalar } from '@/dados/instalar';
import { AvisoLigarNotificacoes, usePedidoDeAvisos } from './LigarAvisos';
import { Icone, IconeTile, Texto } from '@/components/ui';
import { JanelaInstalar } from './JanelaInstalar';
export { JanelaInstalar } from './JanelaInstalar';

export function AvisoInstalar() {
  const { caso, plataforma, podeNoToque, instalarNoToque, agoraNao } = useInstalar();
  /* um aviso por vez no alto do Hoje: ligar as notificações vem antes de instalar (Gus, 12/11) */
  const avisos = usePedidoDeAvisos('hoje');
  const [aberta, setAberta] = useState(false);
  if (avisos.pedido) return <AvisoLigarNotificacoes lugar="hoje" p={avisos} />;
  if (!caso) return null;
  const antigo = caso === 'icone-antigo';
  const titulo = antigo ? 'Troque pelo ícone novo' : plataforma === 'iphone' ? 'Instale o Homya no iPhone' : 'Instale o Homya no celular';
  /* no iPhone, o Safari não avisa: instalar é o jeito de receber as notificações */
  const detalhe = antigo ? 'Você abriu pelo ícone antigo' : plataforma === 'iphone' ? 'Para receber as notificações' : 'Abre direto da tela inicial';
  const tocar = async () => {
    if (!antigo && podeNoToque && (await instalarNoToque())) return;
    setAberta(true);
  };
  return (
    <>
      <View className="mb-6 flex-row items-center overflow-hidden rounded-[20px] bg-card">
        <Pressable accessibilityRole="button" accessibilityLabel={`${titulo}. ${detalhe}`} onPress={tocar} className="min-h-toque flex-1 flex-row items-center gap-3 py-3 pl-4 active:bg-accent">
          <IconeTile icone={antigo ? RefreshCw : Download} />
          <View className="flex-1">
            <Texto numberOfLines={2}>{titulo}</Texto>
            <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
              {detalhe}
            </Texto>
          </View>
          <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Agora não" onPress={agoraNao} hitSlop={4} className="min-h-toque min-w-toque items-center justify-center pr-2">
          <Icone icone={X} cor="muted-foreground" tamanho={18} />
        </Pressable>
      </View>
      <JanelaInstalar aberta={aberta} aoFechar={() => setAberta(false)} antigo={antigo} plataforma={plataforma} />
    </>
  );
}

