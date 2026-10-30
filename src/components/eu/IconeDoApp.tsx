/* Seu perfil › Aparência › Ícone do app: a grade com a prévia de cada ícone, como nos apps do iPhone que têm ícone alternativo (o que decide
   é ver o desenho, por isso a grade e não linhas). O escolhido ganha o contorno na cor da paleta. Os coloridos, no Grátis com os
   planos ligados, levam o selo do Plus e abrem o convite. Some onde o celular não troca o ícone (web, Expo Go). */
import { useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { Gem } from 'lucide-react-native';

import { Apertavel, Grupo, Icone, Texto, useAviso } from '@/components/ui';
import { iconeDisponivel, iconeNoCelular, trocarIcone } from '@/dados/icone';
import { FRASE_ICONE, ICONES_APP, iconeDe, podeUsarIcone, type IconeApp } from '@/dados/regras/icone';
import { cn } from '@/lib/cn';
import { useJanelaPlanos, useTravas } from './Plus';

const PREVIA: Record<string, number> = {
  Preto: require('../../../assets/images/icones/preto-previa.png'),
  Branco: require('../../../assets/images/icones/branco-previa.png'),
  Sol: require('../../../assets/images/icones/sol-previa.png'),
  Noite: require('../../../assets/images/icones/noite-previa.png'),
  Indigo: require('../../../assets/images/icones/indigo-previa.png'),
  Magenta: require('../../../assets/images/icones/magenta-previa.png'),
  Ameixa: require('../../../assets/images/icones/ameixa-previa.png'),
  Laranja: require('../../../assets/images/icones/laranja-previa.png'),
};

export function IconeDoApp() {
  const { gratis } = useTravas();
  const planos = useJanelaPlanos();
  const aviso = useAviso();
  const [atual, setAtual] = useState(() => iconeDe(iconeNoCelular()).id);
  if (!iconeDisponivel()) return null;

  const escolher = async (i: IconeApp) => {
    if (i.id === atual) return;
    if (!podeUsarIcone(i, gratis)) return planos.abrir(FRASE_ICONE);
    const antes = atual;
    setAtual(i.id);
    if (!(await trocarIcone(i.id))) {
      setAtual(antes);
      aviso('O celular não trocou o ícone agora. Tente de novo daqui a pouco.');
    }
  };

  return (
    <>
      <Grupo rotulo="Ícone do app" nota="O ícone muda na tela inicial deste celular. O celular avisa da troca.">
        <View className="flex-row flex-wrap px-2 py-3">
          {ICONES_APP.map(i => {
            const on = i.id === atual;
            const trava = !podeUsarIcone(i, gratis);
            return (
              <Apertavel
                key={i.nome}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={trava ? `${i.nome}, do Homya Plus` : i.nome}
                onPress={() => escolher(i)}
                className="w-1/4 items-center gap-1.5 py-2">
                <View className={cn('rounded-xl border-2 p-0.5', on ? 'border-destaque' : 'border-transparent')}>
                  <Image source={PREVIA[i.id ?? 'Preto']} style={{ width: 56, height: 56, borderRadius: 13 }} accessibilityIgnoresInvertColors />
                  {trava ? (
                    <View className="absolute -right-1 -top-1 h-6 w-6 items-center justify-center rounded-full border border-border bg-card">
                      <Icone icone={Gem} tamanho={13} cor="destaque" />
                    </View>
                  ) : null}
                </View>
                <Texto estilo="detalhe" tom={on ? 'normal' : 'suave'} className={on ? 'font-media' : undefined} numberOfLines={1}>
                  {i.nome}
                </Texto>
              </Apertavel>
            );
          })}
        </View>
      </Grupo>
      {planos.janela}
    </>
  );
}
