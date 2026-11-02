/* A Constância do Pessoal (Gus 02/11), numa linha dentro da capa dos anéis: a sequência de dias seguidos e a semana em 7 bolinhas,
   com o ✓ no dia em que você registrou algum hábito, como nos apps de hábito e de idioma que a pessoa já conhece. Tocar abre ali
   as últimas 5 semanas em anéis, um por dia, que fecham quando você faz todos os hábitos (como o Fitness do iPhone). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Check } from 'lucide-react-native';

import { Icone, Texto } from '@/components/ui';
import type { Ctx, Habito } from '@/dados/regras/habitos';
import { deYmd, somarDias } from '@/lib/datas';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';

type Dados = { feitos: (d: string) => number; total: number; seq: number; melhor: number; hoje: string };

/* quantos hábitos (sem os de parar) você registrou em cada dia, a sequência de agora e a melhor */
function dadosDe(ativos: Habito[], c: Ctx): Dados {
  const ids = new Set(ativos.filter(g => g.kind !== 'quit').map(g => g.id));
  const porDia = new Map<string, Set<string>>();
  for (const e of c.entradas) {
    if (e.user_id !== c.eu || !ids.has(e.goal_id)) continue;
    if (!porDia.has(e.on_day)) porDia.set(e.on_day, new Set());
    porDia.get(e.on_day)!.add(e.goal_id);
  }
  const feitos = (d: string) => porDia.get(d)?.size ?? 0;
  let seq = 0;
  for (let d = feitos(c.hoje) ? c.hoje : somarDias(c.hoje, -1); feitos(d); d = somarDias(d, -1)) seq++;
  let melhor = 0,
    corre = 0;
  const dias = [...porDia.keys()].sort();
  for (let i = 0; i < dias.length; i++) {
    corre = i && somarDias(dias[i - 1], 1) === dias[i] ? corre + 1 : 1;
    melhor = Math.max(melhor, corre);
  }
  return { feitos, total: Math.max(1, ids.size), seq, melhor, hoje: c.hoje };
}

const segundaDe = (d: string) => somarDias(d, -((deYmd(d).getDay() + 6) % 7));
const INICIAIS = 'STQQSSD'.split('');
const diasSeguidos = (n: number) => (n === 1 ? 'dia seguido' : 'dias seguidos');

/* a linha do pé: o que o desenho mostra à esquerda e o toque que troca a vista à direita */
function Pe({ texto, troca }: { texto: string; troca: string }) {
  return (
    <View className="flex-row items-center justify-between gap-2">
      <Texto estilo="detalhe" tom="suave" className="flex-1" numberOfLines={2}>
        {texto}
      </Texto>
      <Texto estilo="detalhe" tom="destaque" className="font-semi">
        {troca}
      </Texto>
    </View>
  );
}

/* as últimas 5 semanas em anéis: cada anel enche com a parte dos seus hábitos registrada no dia */
const R = 13,
  VOLTA = 2 * Math.PI * R;
function Semanas({ D }: { D: Dados }) {
  const { cores } = useTema();
  const seg = segundaDe(D.hoje);
  const semanas = [-28, -21, -14, -7, 0].map(o => Array.from({ length: 7 }, (_, i) => somarDias(seg, o + i)));
  const n = semanas.flat().filter(d => d <= D.hoje && D.feitos(d) > 0).length;
  return (
    <View className="gap-1.5" importantForAccessibility="no-hide-descendants">
      <View className="flex-row">
        {INICIAIS.map((l, i) => (
          <Texto key={i} estilo="rotulo" tom="suave" className="flex-1 text-center">
            {l}
          </Texto>
        ))}
      </View>
      {semanas.map(s => (
        <View key={s[0]} className="flex-row">
          {s.map(d => {
            const p = d <= D.hoje ? Math.min(1, D.feitos(d) / D.total) : 0;
            return (
              <View key={d} className="flex-1 items-center">
                <View className="h-9 w-9 items-center justify-center">
                  <Svg width={34} height={34} viewBox="0 0 34 34" style={{ position: 'absolute' }}>
                    <Circle cx={17} cy={17} r={R} stroke={cores[d > D.hoje ? 'border' : 'muted']} strokeWidth={4} fill="none" />
                    {p ? (
                      <Circle cx={17} cy={17} r={R} stroke={cores['grafico-1']} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={`${p * VOLTA} ${VOLTA}`} transform="rotate(-90 17 17)" />
                    ) : null}
                  </Svg>
                  <Texto estilo="detalhe" tom={d === D.hoje ? 'destaque' : 'suave'} className={cn('text-micro', d === D.hoje && 'font-forte')}>
                    {deYmd(d).getDate()}
                  </Texto>
                </View>
              </View>
            );
          })}
        </View>
      ))}
      <View className="mt-1">
        <Pe texto={`${n} ${n === 1 ? 'dia' : 'dias'} em 5 semanas`} troca="Fechar" />
      </View>
    </View>
  );
}

/* a linha da Constância dentro da capa dos anéis: a sequência à esquerda e a semana em 7 bolinhas (a letra do dia dentro;
   cheia com o ✓ quando teve registro; hoje com o anel na cor de destaque). Tocar abre as 5 semanas ali mesmo. */
export function ConstanciaNaCapa({ ativos, c }: { ativos: Habito[]; c: Ctx }) {
  const [mais, setMais] = useState(false);
  if (!ativos.length) return null;
  const D = dadosDe(ativos, c);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(segundaDe(D.hoje), i));
  const n = dias.filter(d => D.feitos(d)).length;
  return (
    <View className="mt-4 border-t border-border pt-3">
      <Pressable
        onPress={() => setMais(m => !m)}
        accessibilityRole="button"
        accessibilityLabel={`Constância: ${D.seq ? `${D.seq} ${diasSeguidos(D.seq)}` : 'nenhum dia seguido ainda'}, ${n} de 7 dias nesta semana. Toque para ${mais ? 'fechar as' : 'ver as'} últimas 5 semanas.`}
        className="min-h-toque gap-2.5 active:opacity-70">
        <View className="flex-row items-center justify-between gap-3">
          <Texto estilo="rotulo" tom="suave">
            Constância
          </Texto>
          <Texto estilo="detalhe" className="font-semi text-capa-texto" numberOfLines={1}>
            {D.seq ? `${D.seq} ${diasSeguidos(D.seq)}` : 'Comece hoje'}
          </Texto>
        </View>
        <View className="flex-row justify-between" importantForAccessibility="no-hide-descendants">
          {dias.map((d, i) => {
            const feito = D.feitos(d) > 0;
            return (
              <View
                key={d}
                className={cn(
                  'h-8 w-8 items-center justify-center rounded-full',
                  feito ? 'bg-grafico-1' : d === D.hoje ? 'border-2 border-primary' : d > D.hoje ? 'border border-border' : 'bg-muted',
                )}>
                {feito ? (
                  <Icone icone={Check} tamanho={16} cor="primary-foreground" />
                ) : (
                  <Texto estilo="detalhe" tom={d === D.hoje ? 'destaque' : 'suave'} className="text-micro font-semi">
                    {INICIAIS[i]}
                  </Texto>
                )}
              </View>
            );
          })}
        </View>
      </Pressable>
      {mais ? (
        <Pressable onPress={() => setMais(false)} accessibilityRole="button" accessibilityLabel="Fechar as 5 semanas" className="mt-3">
          <Semanas D={D} />
        </Pressable>
      ) : null}
    </View>
  );
}
