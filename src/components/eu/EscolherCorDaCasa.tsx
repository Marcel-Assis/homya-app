/* A cor da casa (Homya Seda, Gus 04/12/2026): Verde, Azul, Âmbar ou Ametista, no lugar da cor de destaque do Suave. Cada uma mostra
   a prévia da luz do fundo dela (FundoLuz) num quadrado, com o nome embaixo; a escolhida ganha o anel e o nome em negrito (a cor
   nunca é a única pista). Pinta a luz do fundo e o ponto do "homya."; as telas que ainda estão no Suave seguem a cor de destaque vizinha. */
import { Pressable, View } from 'react-native';

import { FundoLuz } from '@/components/ui/FundoLuz';
import { Texto } from '@/components/ui/Texto';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';
import { CORES_DA_CASA, coresSeda, luzDoFundo } from '@/tema/seda';

const PREVIA = { position: 'absolute', width: 195, height: 422, left: -118, top: -200 } as const;

export function EscolherCorDaCasa() {
  const { corDaCasa, setCorDaCasa, modo } = useTema();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Cor da casa" className="flex-row flex-wrap px-2 py-3">
      {CORES_DA_CASA.map(c => {
        const sel = c.id === corDaCasa;
        const cores = coresSeda(modo, c.id);
        return (
          <Pressable
            key={c.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={c.nome}
            onPress={() => setCorDaCasa(c.id)}
            className="w-1/4 items-center gap-1.5 py-1">
            <View className={cn('rounded-[20px] border-2 p-[3px]', sel ? 'border-foreground' : 'border-transparent')}>
              <View
                className="h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border"
                style={{ backgroundColor: luzDoFundo(modo, c.id).fundo, borderColor: cores.borda }}>
                {/* a luz inteira na metade do tamanho, deslocada para o trecho que brilha cair no meio do quadrado */}
                <View style={PREVIA}>
                  <FundoLuz modo={modo} cor={c.id} desenho="luz" />
                </View>
                <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.acento[modo] }} />
              </View>
            </View>
            <Texto estilo="detalhe" tom={sel ? 'normal' : 'suave'} className={cn('text-center', sel && 'font-semi')} numberOfLines={1}>
              {c.nome}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
