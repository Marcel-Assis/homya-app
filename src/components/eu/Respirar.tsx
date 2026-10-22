/* Respirar agora (js/calma.js do PWA): a respiração guiada (inspire 4 s, segure 2 s, solte 6 s), com o círculo que cresce e
   diminui, e o aterramento 5-4-3-2-1, um passo por vez. Abre na hora e não grava nada; aberta pelo hábito Respirar, a sessão
   terminada (o tempo do hábito) soma 1 no dia. Meditar é o mesmo relógio, sem o círculo mandar. */
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { ChevronLeft, ChevronRight, Coffee, Ear, Eye, Flower, Hand } from 'lucide-react-native';

import { Botao, Icone, Janela, Segmentado, Texto, useAviso } from '@/components/ui';
import { useHabitos } from '@/dados/habitos';
import { num, type Habito } from '@/dados/regras/habitos';
import { ATERRAR, cfgCalma, fase, PASSOS, relogio, sessoesHoje } from '@/dados/regras/habitos/respirar';
import { useTema } from '@/tema/TemaProvider';
import { degradeDe } from '@/tema/tokens';

export function Respirar({ aberta, g, aoFechar }: { aberta: boolean; g?: Habito | null; aoFechar: () => void }) {
  const [modo, setModo] = useState<'respirar' | 'aterrar'>('respirar');
  return (
    <Janela aberta={aberta} titulo={g && cfgCalma(g).mode === 'meditate' ? 'Meditar' : 'Respirar agora'} aoFechar={aoFechar}>
      {g ? null : (
        <View className="mb-6">
          <Segmentado
            rotulo="Como"
            opcoes={[
              ['respirar', 'Respirar'],
              ['aterrar', '5-4-3-2-1'],
            ]}
            valor={modo}
            aoMudar={setModo}
          />
        </View>
      )}
      {aberta ? modo === 'aterrar' && !g ? <Aterrar aoFim={aoFechar} /> : <Guiada g={g ?? null} aoFim={aoFechar} /> : null}
    </Janela>
  );
}

function Guiada({ g, aoFim }: { g: Habito | null; aoFim: () => void }) {
  const { cores } = useTema();
  const { definirDia, ctx } = useHabitos();
  const aviso = useAviso();
  const cf = g ? cfgCalma(g) : { mode: 'breathe', min: 0 },
    meditar = cf.mode === 'meditate',
    alvo = g ? Math.max(1, num(cf.min) || 5) * 60 : 0;
  const [seg, setSeg] = useState(0);
  const [rodando, setRodando] = useState(true);
  const escala = useRef(new Animated.Value(0.6)).current;
  const t0 = useRef(Date.now() - seg * 1000);

  useEffect(() => {
    if (!rodando) return;
    t0.current = Date.now() - seg * 1000;
    const id = setInterval(() => setSeg(Math.floor((Date.now() - t0.current) / 1000)), 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rodando]);

  const { i, t } = fase(seg);
  /* o círculo acompanha o passo: cresce ao inspirar, para ao segurar, diminui ao soltar */
  useEffect(() => {
    if (meditar || !rodando || t !== 0) return;
    const [k, , s] = PASSOS[i];
    if (k === 'hold') return;
    Animated.timing(escala, { toValue: k === 'in' ? 1 : 0.6, duration: s * 1000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }).start();
  }, [i, t, meditar, rodando, escala]);

  const pronto = g && seg >= alvo;
  const terminar = () => {
    if (g && ctx && seg >= Math.min(alvo, 60)) {
      const n = sessoesHoje(g, ctx);
      aviso(`${g.title}: ${n + 1} hoje`, { desfazer: definirDia(g, n + 1) });
    }
    aoFim();
  };

  return (
    <View className="items-center">
      <View className="my-6 h-64 w-64 items-center justify-center">
        {/* o círculo no degradê da marca, como todo progresso do app */}
        <Animated.View
          /* o Animated do React Native não lê className: a posição vai no style, para o texto ficar dentro do círculo */
          style={{ position: 'absolute', width: 256, height: 256, opacity: 0.3, transform: [{ scale: meditar ? 0.85 : escala }] }}>
          <Svg width={256} height={256}>
            <Defs>
              <LinearGradient id="respirar" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={degradeDe(cores)[0]} />
                <Stop offset="1" stopColor={degradeDe(cores)[1]} />
              </LinearGradient>
            </Defs>
            <Circle cx={128} cy={128} r={128} fill="url(#respirar)" />
          </Svg>
        </Animated.View>
        <View className="items-center">
          <Texto estilo="titulo" className="text-center" accessibilityLiveRegion="polite">
            {meditar ? 'Respire no seu ritmo' : PASSOS[i][1]}
          </Texto>
          {meditar ? null : (
            <Texto estilo="numero" className="mt-2">
              {String(PASSOS[i][2] - t)}
            </Texto>
          )}
        </View>
      </View>
      <Texto estilo="detalhe" tom="suave" className="mb-6 mt-4">
        {g ? (pronto ? `${relogio(seg)} · pronto, termine quando quiser` : `${relogio(seg)} de ${relogio(alvo)}`) : relogio(seg)}
      </Texto>
      <View className="w-full gap-3">
        <Botao titulo={g ? (pronto ? 'Terminar' : 'Terminar agora') : 'Terminar'} tipo={g && !pronto ? 'contorno' : 'principal'} onPress={terminar} />
        <Botao titulo={rodando ? 'Pausar' : 'Continuar'} tipo="texto" onPress={() => setRodando(!rodando)} />
      </View>
    </View>
  );
}

/* 5-4-3-2-1: um passo por vez, anterior e próximo à vista */
function Aterrar({ aoFim }: { aoFim: () => void }) {
  const [i, setI] = useState(0);
  const [, t, d] = ATERRAR[i];
  return (
    <View>
      <View className="mb-6 items-center rounded-lg border border-border bg-card p-6">
        <Icone icone={[Eye, Hand, Ear, Flower, Coffee][i]} tamanho={32} />
        <Texto estilo="titulo" className="mt-3 text-center" accessibilityLiveRegion="polite">
          {t}
        </Texto>
        <Texto estilo="detalhe" tom="suave" className="mt-2 text-center">
          {d}
        </Texto>
        <Texto estilo="detalhe" tom="suave" className="mt-4">{`${i + 1} de ${ATERRAR.length}`}</Texto>
      </View>
      <View className="flex-row gap-3">
        <Botao titulo="Anterior" tipo="contorno" icone={ChevronLeft} className="flex-1" disabled={!i} onPress={() => setI(i - 1)} />
        {i < ATERRAR.length - 1 ? (
          <Botao titulo="Próximo" icone={ChevronRight} className="flex-1" onPress={() => setI(i + 1)} />
        ) : (
          <Botao titulo="Terminei" className="flex-1" onPress={aoFim} />
        )}
      </View>
    </View>
  );
}
