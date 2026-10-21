/* O cronômetro da luta (js/luta.js do PWA): prepare-se 10 s, cada round e o descanso entre eles, com o tempo grande no meio.
   O relógio conta pela hora (não por tique), então não atrasa com a tela em segundo plano. Vibra na troca de fase e 10 s antes
   do fim do round. O áudio com a tela bloqueada vem com o app instalado (fase 6). Terminar o treino soma 1 no dia. */
import { useEffect, useRef, useState } from 'react';
import { Vibration, View } from 'react-native';

import { Barra, Botao, Janela, Texto, useAviso } from '@/components/ui';
import { useHabitos } from '@/dados/habitos';
import type { Habito } from '@/dados/regras/habitos';
import { cfgLuta, fasesDaLuta, lutaHoje, minSeg, textoDaFase } from '@/dados/regras/habitos/luta';

export function Luta({ g, aoFechar }: { g: Habito | null; aoFechar: () => void }) {
  return (
    <Janela aberta={!!g} titulo={g ? g.title : ''} aoFechar={aoFechar}>
      {g ? <Relogio key={g.id} g={g} aoFim={aoFechar} /> : null}
    </Janela>
  );
}

function Relogio({ g, aoFim }: { g: Habito; aoFim: () => void }) {
  const { definirDia, ctx } = useHabitos();
  const aviso = useAviso();
  const x = cfgLuta(g),
    { ph, total } = fasesDaLuta(x);
  const [seg, setSeg] = useState(0);
  const [rodando, setRodando] = useState(true);
  const t0 = useRef(Date.now());
  const ultima = useRef(-1);
  const avisou = useRef(-1);

  useEffect(() => {
    if (!rodando) return;
    t0.current = Date.now() - seg * 1000;
    const id = setInterval(() => setSeg(Math.min(total, (Date.now() - t0.current) / 1000)), 200);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rodando, total]);

  const i = Math.max(
      0,
      ph.findIndex(p => seg < p.a + p.s),
    ),
    fim = seg >= total,
    p = fim ? ph[ph.length - 1] : ph[i],
    resta = fim ? 0 : Math.ceil(p.a + p.s - seg);
  /* vibra ao trocar de fase e 10 s antes do fim do round (o aviso que a pessoa escolheu) */
  useEffect(() => {
    if (fim || i === ultima.current) return;
    if (ultima.current >= 0) Vibration.vibrate(p.k === 'work' ? [0, 300, 120, 300] : 400);
    ultima.current = i;
  }, [i, fim, p.k]);
  useEffect(() => {
    if (x.warn && p.k === 'work' && resta === 10 && avisou.current !== i) {
      avisou.current = i;
      Vibration.vibrate(150);
    }
  }, [x.warn, p.k, resta, i]);

  const terminar = () => {
    if (ctx && seg >= Math.min(total, 60)) {
      const n = lutaHoje(g, ctx);
      aviso(`🥊 Treino anotado`, { desfazer: definirDia(g, n + 1) });
    }
    aoFim();
  };

  return (
    <View className="items-center">
      <Texto estilo="titulo" className="mt-4 text-center" tom={p.k === 'rest' ? 'suave' : 'normal'} accessibilityLiveRegion="polite">
        {fim ? 'Treino completo' : textoDaFase(p, x)}
      </Texto>
      <Texto className="my-8 font-leve text-relogio" accessibilityLabel={`${minSeg(resta)} restantes`}>
        {minSeg(resta)}
      </Texto>
      <View className="mb-2 w-full">
        <Barra pct={seg / total} rotulo={`${Math.round((seg / total) * 100)}% do treino`} />
      </View>
      <Texto estilo="detalhe" tom="suave" className="mb-8">{`${minSeg(seg)} de ${minSeg(total)}`}</Texto>
      <View className="w-full gap-3">
        {fim ? (
          <Botao titulo="Terminar" onPress={terminar} />
        ) : (
          <>
            <Botao titulo={rodando ? 'Pausar' : 'Continuar'} onPress={() => setRodando(!rodando)} />
            <Botao titulo="Terminar agora" tipo="contorno" onPress={terminar} />
          </>
        )}
      </View>
    </View>
  );
}
