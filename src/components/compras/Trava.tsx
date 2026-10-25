/* O Plus em Compras (Gus, 25/10): tudo o que se faz é livre (listas, outras listas, carrinho, finalizar); as análises, os gráficos,
   as comparações e o histórico ficam no Plus, e o Grátis vê só o mês atual, com a linha do Plus no lugar, nunca escondidos.
   A análise trancada aparece borrada, com o convite por cima (PreviaPlus, Gus 25/10).
   Cópia de useTravas, LinhaPlus, PreviaPlus e FRASE_HISTORICO da frente Eu (src/components/eu/Plus.tsx e dados/regras/planos.ts), com os
   mesmos nomes e a mesma regra: quando ela chegar na main, este arquivo sai e os imports passam a vir de lá. */
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { Gem } from 'lucide-react-native';

import { JanelaPlanos } from '@/components/eu/Planos';
import { Botao, Grupo, Icone, Linha, Texto } from '@/components/ui';
import { useTema } from '@/tema/TemaProvider';
import { usePerfil } from '@/dados/perfil';
import { mesChave } from '@/lib/datas';

export const FRASE_HISTORICO = 'Os meses anteriores ficam no Homya Plus. Nada é apagado.';

/* gratis: no Grátis com os planos ligados; graficos: os gráficos e as análises estão trancados;
   histDesde: o primeiro mês que o Grátis vê ("AAAA-MM-01", o mês atual), ou null */
export function useTravas() {
  const { ligados, plano } = usePerfil();
  const gratis = ligados && plano === 'free';
  return { gratis, graficos: gratis, histDesde: gratis ? mesChave() : null };
}

/* no lugar de um gráfico ou de meses antigos: uma linha com o que o Plus mostra */
export function LinhaPlus({ titulo, motivo }: { titulo: string; motivo: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Grupo>
        <Linha icone={Gem} titulo={titulo} aoTocar={() => setAberta(true)} />
      </Grupo>
      <JanelaPlanos aberta={aberta} motivo={motivo} aoFechar={() => setAberta(false)} />
    </>
  );
}

/* a análise de verdade, borrada, com o convite por cima: no Grátis, ponha o gráfico ou a seção dentro dela em vez de trocá-la por
   uma linha. Fora do Grátis (ou com os planos desligados), mostra o conteúdo como está. O conteúdo não recebe toque nem é lido
   pelo leitor de tela; quem lê ouve só o convite. */
export function PreviaPlus({ titulo, motivo, children, altura }: { titulo: string; motivo: string; children: ReactNode; altura?: number }) {
  const { graficos } = useTravas();
  const { modo } = useTema();
  const [aberta, setAberta] = useState(false);
  if (!graficos) return <>{children}</>;
  return (
    <View className="overflow-hidden rounded-lg" style={altura ? { maxHeight: altura } : undefined}>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
        {children}
      </View>
      <BlurView intensity={28} tint={modo === 'escuro' ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      <View className="absolute inset-0 items-center justify-center gap-3 px-6">
        <Icone icone={Gem} tamanho={28} cor="primary" />
        <Texto estilo="corpo" className="text-center font-forte">
          {titulo}
        </Texto>
        <Botao titulo="Ver com o Homya Plus" pequeno onPress={() => setAberta(true)} />
      </View>
      <JanelaPlanos aberta={aberta} motivo={motivo} aoFechar={() => setAberta(false)} />
    </View>
  );
}
