/* Instruções de instalação reutilizadas pelo aviso de instalação e de notificações. */
import { View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import type { Plataforma } from '@/dados/regras/instalar';
import { Botao, CaixaDoIcone, Grupo, Janela, Texto, useAviso } from '@/components/ui';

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
