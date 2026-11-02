/* Quando uma tela quebra (o ErrorBoundary das abas, src/app/(abas)/_layout.tsx), no lugar da tela inteira em branco, sem menu
   e sem voltar (Gus 02/11): o pedaço que não veio por causa de uma versão nova recarrega sozinho, já na nova (dados/versaoNova);
   qualquer outro erro mostra o que houve e duas saídas, tentar de novo e ir para o Hoje. O erro vai para o painel (client_errors) e para o Sentry. */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { RefreshCw, TriangleAlert } from 'lucide-react-native';

import { Botao, Vazio } from '@/components/ui';
import { mandarErro } from '@/dados/erros';
import { registrarErro } from '@/dados/uso';
import { enderecoAgora, faltouPedaco, recarregarNaVersaoNova } from '@/dados/versaoNova';

export function ErroDaTela({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  const insets = useSafeAreaInsets();
  const versao = faltouPedaco(error);
  /* recarregando sozinho: só a frase, sem botões, para ninguém tocar no meio */
  const [recarregando, setRecarregando] = useState(versao);
  const [alvo] = useState(enderecoAgora); // antes de o roteador trocar o endereço
  useEffect(() => {
    registrarErro(error?.message ?? error, `tela ${String(error?.stack || '').split('\n').slice(0, 2).join(' < ')}`);
    if (!versao) mandarErro(error); // o pedaço da versão nova não é erro: recarrega sozinho
    if (versao) recarregarNaVersaoNova(alvo).then(foi => foi || setRecarregando(false));
  }, [error, versao, alvo]);
  const irParaHoje = () => {
    router.replace('/');
    retry();
  };
  return (
    <View className="flex-1 justify-center bg-background" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      {versao ? (
        <Vazio
          icone={RefreshCw}
          titulo={recarregando ? 'Atualizando o Homya' : 'Tem uma versão nova'}
          texto={recarregando ? 'Saiu uma versão nova. Já volta nesta mesma tela.' : 'Toque em Atualizar para abrir esta tela na versão nova.'}
          botao={recarregando ? undefined : { titulo: 'Atualizar', aoTocar: () => void recarregarNaVersaoNova(alvo, false) }}
        />
      ) : (
        <>
          <Vazio icone={TriangleAlert} titulo="Esta tela não abriu" texto="Tente de novo. Se continuar, volte para o Hoje: o que você fez está guardado." botao={{ titulo: 'Tentar de novo', aoTocar: () => void retry() }} />
          <View className="items-center">
            <Botao tipo="texto" titulo="Ir para o Hoje" onPress={irParaHoje} />
          </View>
        </>
      )}
    </View>
  );
}
