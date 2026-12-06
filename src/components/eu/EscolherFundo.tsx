/* O desenho do fundo (Homya Seda, Gus 06/12/2026): a Luz de sempre ou um dos papéis de parede "dobras", Curva e Dobra, bem escuros e na
   cor da casa. Cada opção mostra a prévia do fundo inteiro num retângulo de celular, com o nome embaixo; a escolhida ganha o anel e o nome
   em negrito (a cor nunca é a única pista). Curva e Dobra valem no tema escuro; no claro fica a Luz (a nota do grupo diz isso). */
import { Image, Pressable, View } from 'react-native';

import { FundoLuz } from '@/components/ui/FundoLuz';
import { Texto } from '@/components/ui/Texto';
import { cn } from '@/lib/cn';
import { PAPEIS } from '@/tema/papeis';
import { useTema } from '@/tema/TemaProvider';
import { coresSeda, FUNDOS_SEDA } from '@/tema/seda';

export function EscolherFundo() {
  const { fundo, setFundo, corDaCasa, modo } = useTema();
  const borda = coresSeda(modo, corDaCasa).borda;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Fundo" className="flex-row px-2 py-3">
      {FUNDOS_SEDA.map(f => {
        const sel = f.id === fundo;
        return (
          <Pressable
            key={f.id}
            accessibilityRole="radio"
            accessibilityState={{ selected: sel }}
            accessibilityLabel={f.nome}
            onPress={() => setFundo(f.id)}
            className="w-1/3 items-center gap-1.5 py-1">
            <View className={cn('rounded-[20px] border-2 p-[3px]', sel ? 'border-foreground' : 'border-transparent')}>
              <View className="h-[136px] w-[63px] overflow-hidden rounded-2xl border" style={{ borderColor: borda }}>
                {f.id === 'luz' ? (
                  <FundoLuz modo={modo} cor={corDaCasa} desenho="luz" />
                ) : (
                  <Image source={PAPEIS[f.id][corDaCasa]} style={{ width: '100%', height: '100%', borderRadius: 14 }} resizeMode="cover" accessibilityIgnoresInvertColors />
                )}
              </View>
            </View>
            <Texto estilo="detalhe" tom={sel ? 'normal' : 'suave'} className={cn('text-center', sel && 'font-semi')} numberOfLines={1}>
              {f.nome}
            </Texto>
          </Pressable>
        );
      })}
    </View>
  );
}
