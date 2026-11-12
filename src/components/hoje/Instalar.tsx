/* O aviso de instalar, no alto do Hoje, só na web do celular (as regras em src/dados/regras/instalar.ts):
   - quem abriu pelo ícone do Homya antigo no iPhone: "Troque pelo ícone novo", com os passos para pôr o novo e apagar o antigo;
   - quem abriu no navegador e não instalou: "Instale o Homya", que no Android abre o "Instalar app" do Chrome num toque e,
     no iPhone (ou no Android sem ele), os passos.
   Uma pílula do Suave com o ícone, o nome, uma linha de detalhe, o › e o X ("Agora não"). Os passos numa janela, numerados. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { ChevronRight, Download, RefreshCw, X } from 'lucide-react-native';

import { useInstalar } from '@/dados/instalar';
import type { Plataforma } from '@/dados/regras/instalar';
import { AvisoLigarNotificacoes, usePedidoDeAvisos } from './LigarAvisos';
import { Botao, CaixaDoIcone, Grupo, Icone, IconeTile, Janela, Texto, useAviso } from '@/components/ui';

type Passo = { t: string; d?: string };

const PASSOS_IPHONE: Passo[] = [
  { t: 'Toque em Compartilhar', d: 'O quadrado com a seta para cima, na barra do Safari. Se não aparecer, ele fica no ⋯.' },
  { t: 'Toque em Adicionar à Tela de Início', d: 'Role a lista para baixo se não aparecer logo.' },
  { t: 'Toque em Adicionar', d: 'Abra o Homya pelo ícone novo e entre com a sua conta.' },
];
const PASSOS_ANDROID: Passo[] = [
  { t: 'Toque no ⋮ do Chrome', d: 'No alto, à direita.' },
  { t: 'Toque em Instalar app', d: 'Em alguns celulares, Adicionar à tela inicial.' },
  { t: 'Toque em Instalar', d: 'O Homya aparece na tela inicial, com os outros apps.' },
];
const PASSOS_TROCAR: Passo[] = [
  { t: 'Abra homya.app no Safari', d: 'Copie o endereço abaixo e cole na barra do Safari.' },
  { t: 'Toque em Compartilhar e em Adicionar à Tela de Início', d: 'O Compartilhar é o quadrado com a seta para cima (ou fica no ⋯).' },
  { t: 'Abra pelo ícone novo e entre com a sua conta', d: 'Suas tarefas, contas e listas estão lá.' },
  { t: 'Apague o ícone antigo', d: 'Toque e segure nele e toque em Remover App.' },
];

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

export function JanelaInstalar({ aberta, aoFechar, antigo, plataforma }: { aberta: boolean; aoFechar: () => void; antigo: boolean; plataforma: Plataforma }) {
  const aviso = useAviso();
  const passos = antigo ? PASSOS_TROCAR : plataforma === 'iphone' ? PASSOS_IPHONE : PASSOS_ANDROID;
  return (
    <Janela aberta={aberta} titulo={antigo ? 'Trocar o ícone' : 'Instalar o Homya'} aoFechar={aoFechar}>
      <Texto tom="suave" className="mb-6">
        {antigo
          ? 'O iPhone não troca sozinho o ícone de um app da web. Em um minuto você põe o novo e apaga o antigo.'
          : plataforma === 'iphone'
            ? 'No Safari, em três toques. O Homya abre em tela cheia, como os outros apps.'
            : 'No Chrome, em três toques. O Homya abre em tela cheia, como os outros apps.'}
      </Texto>
      <Grupo junto>
        {passos.map((p, i) => (
          <View key={p.t} className="min-h-toque flex-row items-center gap-3 px-4 py-3">
            <CaixaDoIcone>
              <View className="h-8 w-8 items-center justify-center rounded-full bg-secondary">
                <Texto estilo="botao" tom="destaque">
                  {i + 1}
                </Texto>
              </View>
            </CaixaDoIcone>
            <View className="flex-1">
              <Texto>{p.t}</Texto>
              {p.d ? (
                <Texto estilo="detalhe" tom="suave">
                  {p.d}
                </Texto>
              ) : null}
            </View>
          </View>
        ))}
      </Grupo>
      {antigo ? (
        <Botao
          titulo="Copiar homya.app"
          onPress={async () => {
            await Clipboard.setStringAsync('https://homya.app');
            aviso('Endereço copiado. Cole no Safari');
          }}
        />
      ) : (
        <Botao titulo="Entendi" onPress={aoFechar} />
      )}
    </Janela>
  );
}
