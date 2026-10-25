/* O menu de baixo (MenuBrilho): Hoje, Eu, o + no meio, Casa e Dinheiro, com os ícones próprios. Compras abre pela Casa.
   As outras rotas são páginas dedicadas: o menu guarda o histórico, e o voltar delas recua pelo caminho que a pessoa fez.
   Trocar de aba é um fade curto (sem nada, com "reduzir movimento" ligado).
   Os dados da casa aberta, o Anotar (o +), a janela do sino e os avisos tocados valem para todas as abas. */
import { useEffect } from 'react';
import { Tabs, usePathname } from 'expo-router';

import { AnotarProvider } from '@/components/Anotar';
import { JanelaConvidarAgora } from '@/components/casa/ConvidarAgora';
import { MenuBrilho } from '@/components/MenuBrilho';
import { useMenosMovimento } from '@/components/ui';
import { SinoProvider } from '@/components/Sino';
import { useOuvirAvisos } from '@/dados/avisos';
import { DadosProvider } from '@/dados/dados';
import { useSessao } from '@/dados/sessao';
import { marcarCaminho } from '@/lib/caminho';
import { useTema } from '@/tema/TemaProvider';

export default function Abas() {
  const { cores } = useTema();
  const { escolherCasa } = useSessao();
  const menos = useMenosMovimento();
  useOuvirAvisos(escolherCasa); // avisos no celular: renova o código e abre a aba do aviso tocado
  /* o endereço de agora: a página que abrir em seguida guarda de onde veio (o efeito daqui roda depois do dela) */
  const caminho = usePathname();
  useEffect(() => marcarCaminho(caminho), [caminho]);
  return (
    <DadosProvider>
      <AnotarProvider>
        <SinoProvider>
          <Tabs backBehavior="history" tabBar={p => <MenuBrilho {...p} />} screenOptions={{ headerShown: false, animation: menos ? 'none' : 'fade', sceneStyle: { backgroundColor: cores.background } }}>
            <Tabs.Screen name="index" options={{ title: 'Hoje' }} />
            <Tabs.Screen name="eu" options={{ title: 'Eu' }} />
            <Tabs.Screen name="casa" options={{ title: 'Casa' }} />
            <Tabs.Screen name="dinheiro" options={{ title: 'Dinheiro' }} />
            <Tabs.Screen name="compras" options={{ title: 'Compras' }} />
            <Tabs.Screen name="tarefas" options={{ title: 'Tarefas' }} />
            <Tabs.Screen name="mercado" options={{ title: 'Mercado' }} />
            <Tabs.Screen name="historico" options={{ title: 'Histórico' }} />
            <Tabs.Screen name="analises" options={{ title: 'Análises' }} />
            <Tabs.Screen name="plano" options={{ title: 'Plano do mês' }} />
            <Tabs.Screen name="carro" options={{ title: 'Carro' }} />
          </Tabs>
          <JanelaConvidarAgora />
        </SinoProvider>
      </AnotarProvider>
    </DadosProvider>
  );
}
