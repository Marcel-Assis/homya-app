/* Seu perfil › Aparência › Ícone do app: a grade com a prévia de cada ícone, como nos apps do iPhone que têm ícone alternativo (o que decide
   é ver o desenho, por isso a grade e não linhas). O escolhido ganha o contorno na cor da paleta. O primeiro é "Sua Mya" (o Seixo na cor da Mya da pessoa, regras/icone.ts iconeDaMya). Os coloridos, no Grátis com os
   planos ligados, levam o selo do Plus e abrem o convite. A grade mostra o H (o padrão, Gus 07/12/2026) e o "homya." escrito com o ponto nas
   cores da casa (ICONES_A_ESCOLHER). Some onde o celular não troca o ícone (web, Expo Go). */
import { useState } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { Gem } from 'lucide-react-native';

import { Apertavel, Grupo, Icone, Texto, useAviso } from '@/components/ui';
import { iconeDisponivel, iconeNoCelular, trocarIcone } from '@/dados/icone';
import { FRASE_ICONE, ICONES_A_ESCOLHER, ehIconeDaMya, iconeDaMya, iconeDe, podeUsarIcone, type IconeApp } from '@/dados/regras/icone';
import { useAparenciaMya } from '@/components/ui/mya';
import { useTema } from '@/tema/TemaProvider';
import { cn } from '@/lib/cn';
import { useJanelaPlanos, useTravas } from './Plus';

/* o require precisa do caminho escrito (o Metro não lê caminho montado) */
const PREVIA: Record<string, number> = {
  Preto: require('../../../assets/images/icones/preto-previa.png'),
  HomyaVerde: require('../../../assets/images/icones/homyaverde-previa.png'),
  HomyaAzul: require('../../../assets/images/icones/homyaazul-previa.png'),
  HomyaAmbar: require('../../../assets/images/icones/homyaambar-previa.png'),
  HomyaAmetista: require('../../../assets/images/icones/homyaametista-previa.png'),
  HomyaBranco: require('../../../assets/images/icones/homyabranco-previa.png'),
  HPreto: require('../../../assets/images/icones/hpreto-previa.png'),
  Branco: require('../../../assets/images/icones/branco-previa.png'),
  SuaveIndigo: require('../../../assets/images/icones/suaveindigo-previa.png'),
  SuaveVerde: require('../../../assets/images/icones/suaveverde-previa.png'),
  SuaveRosa: require('../../../assets/images/icones/suaverosa-previa.png'),
  SuaveAzul: require('../../../assets/images/icones/suaveazul-previa.png'),
  SuaveVioleta: require('../../../assets/images/icones/suavevioleta-previa.png'),
  SuaveGrafite: require('../../../assets/images/icones/suavegrafite-previa.png'),
  Indigo: require('../../../assets/images/icones/indigo-previa.png'),
  Verde: require('../../../assets/images/icones/verde-previa.png'),
  Rosa: require('../../../assets/images/icones/rosa-previa.png'),
  Azul: require('../../../assets/images/icones/azul-previa.png'),
  Violeta: require('../../../assets/images/icones/violeta-previa.png'),
  Grafite: require('../../../assets/images/icones/grafite-previa.png'),
  Noite: require('../../../assets/images/icones/noite-previa.png'),
  NoiteAzul: require('../../../assets/images/icones/noiteazul-previa.png'),
  NoiteVioleta: require('../../../assets/images/icones/noitevioleta-previa.png'),
  MyaVerde: require('../../../assets/images/icones/myaverde-previa.png'),
  MyaAzul: require('../../../assets/images/icones/myaazul-previa.png'),
  MyaAmbar: require('../../../assets/images/icones/myaambar-previa.png'),
  MyaAmetista: require('../../../assets/images/icones/myaametista-previa.png'),
};

export function IconeDoApp() {
  const { gratis } = useTravas();
  const planos = useJanelaPlanos();
  const aviso = useAviso();
  const [atual, setAtual] = useState(() => iconeDe(iconeNoCelular()).id);
  const { corDaCasa } = useTema();
  const mya = iconeDaMya(useAparenciaMya().cor, corDaCasa);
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
          {/* primeiro, "Sua Mya": o Seixo na cor da Mya da pessoa (Gus 10/12/2026) */}
          {[{ ...mya, nome: 'Sua Mya' }, ...ICONES_A_ESCOLHER].map(i => {
            const on = i.id === atual || (i.nome === 'Sua Mya' && ehIconeDaMya(atual));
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
