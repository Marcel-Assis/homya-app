/* Homya 2: a área nova, com tema e menu próprios (Gus, 03/12: o visual "moderno, clean, futurista, simples, premium", só escuro).
   Mora dentro das abas do app (os mesmos dados, a mesma fila e as mesmas regras, ADR 0005) e esconde o menu do app enquanto está
   aberta. Só abre com a flag homya_2; sem ela, diz que ainda não está liberada (o link pode chegar a qualquer um). */
import { useCallback, useState } from 'react';
import { Tabs, useFocusEffect, useRouter } from 'expo-router';
import { View } from 'react-native';
import { Blocks } from 'lucide-react-native';

import { MenuH2, TelaH2 } from '@/components/h2/Tela';
import { Botao, Icone, Texto, useMenosMovimento } from '@/components/ui';
import { useHomya2Liberado } from '@/dados/homya2';
import { TemaH2 } from '@/tema/TemaProvider';
import { coresH2 } from '@/tema/h2';

function NaoLiberado() {
  const router = useRouter();
  return (
    <TelaH2 direita={<View />}>
      <View className="items-center gap-3 pt-16">
        <Icone icone={Blocks} cor="muted-foreground" tamanho={32} fino />
        <Texto estilo="titulo" className="text-center">Ainda não liberado</Texto>
        <Texto tom="suave" className="text-center">O Homya 2 está em testes com poucas contas. Quando abrir para você, ele aparece no seu perfil.</Texto>
        <Botao titulo="Voltar ao Homya" tipo="contorno" onPress={() => router.replace('/')} className="mt-4" />
      </View>
    </TelaH2>
  );
}

export default function AreaH2() {
  const liberado = useHomya2Liberado();
  const menos = useMenosMovimento();
  /* a barra do sistema fica escura só com a área à vista (as abas guardam a área montada quando a pessoa sai) */
  const [foco, setFoco] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFoco(true);
      return () => setFoco(false);
    }, []),
  );
  return (
    <TemaH2 ativo={foco}>
      {liberado ? (
        <Tabs
          backBehavior="history"
          tabBar={p => <MenuH2 {...p} />}
          screenOptions={{ headerShown: false, animation: menos ? 'none' : 'fade', sceneStyle: { backgroundColor: coresH2().background } }}>
          <Tabs.Screen name="index" options={{ title: 'Hoje' }} />
          <Tabs.Screen name="vida" options={{ title: 'Minha vida' }} />
          <Tabs.Screen name="planejar" options={{ title: 'Planejar' }} />
          <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
          <Tabs.Screen name="conversa" options={{ title: 'Conversa' }} /* fora do menu: o MenuH2 só desenha as quatro abas */ />
        </Tabs>
      ) : (
        <NaoLiberado />
      )}
    </TemaH2>
  );
}
