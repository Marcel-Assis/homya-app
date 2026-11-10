/* A Constância do Pessoal (Gus 02/11), numa linha dentro da capa dos anéis: a sequência de dias seguidos e a semana em 7 bolinhas,
   com o ✓ no dia em que você fez algo seu (registrou um hábito ou concluiu uma tarefa, como no Hoje; Gus 10/11: o dia em que ele
   concluiu o Hoje não contava), como nos apps de hábito e de idioma que a pessoa já conhece. Tocar troca a semana pelas últimas
   5 semanas ali mesmo, com uma linha só de dias da semana no alto (Gus 10/11: a semana e o calendário juntos davam duas). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check } from 'lucide-react-native';

import { Icone, Texto } from '@/components/ui';
import type { Ctx, Habito } from '@/dados/regras/habitos';
import { dadosDaConstancia as dadosDe, type Dados } from '@/dados/regras/habitos/constancia';
import { deYmd, somarDias } from '@/lib/datas';
import { cn } from '@/lib/cn';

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

/* a bolinha de um dia, a mesma na semana e nas 5 semanas: cheia quando você fez algo, com o anel na cor de destaque hoje,
   só o contorno nos dias que ainda vêm; dentro, a letra do dia (na semana) ou o número (nas 5 semanas) */
function Bolinha({ d, D, letra }: { d: string; D: Dados; letra?: string }) {
  const feito = d <= D.hoje && D.feitos(d) > 0;
  const hoje = d === D.hoje;
  return (
    <View
      className={cn(
        'h-8 w-8 items-center justify-center rounded-full',
        feito ? 'bg-grafico-1' : hoje ? 'border-2 border-primary' : d > D.hoje ? 'border border-border' : 'bg-muted',
        feito && hoje && 'border-2 border-primary',
      )}>
      {feito && letra ? (
        <Icone icone={Check} tamanho={16} cor="primary-foreground" />
      ) : (
        <Texto
          estilo="detalhe"
          tom={feito ? undefined : hoje ? 'destaque' : 'suave'}
          className={cn('text-micro font-semi', feito && 'text-primary-foreground', hoje && 'font-forte')}>
          {letra ?? deYmd(d).getDate()}
        </Texto>
      )}
    </View>
  );
}

/* as últimas 5 semanas, no lugar da semana: uma linha só com as letras dos dias no alto e as bolinhas com o número do dia */
function Semanas({ D }: { D: Dados }) {
  const seg = segundaDe(D.hoje);
  const semanas = [-28, -21, -14, -7, 0].map(o => Array.from({ length: 7 }, (_, i) => somarDias(seg, o + i)));
  const n = semanas.flat().filter(d => d <= D.hoje && D.feitos(d) > 0).length;
  return (
    <View className="gap-2" importantForAccessibility="no-hide-descendants">
      <View className="flex-row justify-between">
        {INICIAIS.map((l, i) => (
          <Texto key={i} estilo="rotulo" tom="suave" className="w-8 text-center">
            {l}
          </Texto>
        ))}
      </View>
      {semanas.map(s => (
        <View key={s[0]} className="flex-row justify-between">
          {s.map(d => (
            <Bolinha key={d} d={d} D={D} />
          ))}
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
        {mais ? null : (
          <View className="flex-row justify-between" importantForAccessibility="no-hide-descendants">
            {dias.map((d, i) => (
              <Bolinha key={d} d={d} D={D} letra={INICIAIS[i]} />
            ))}
          </View>
        )}
      </Pressable>
      {mais ? (
        <Pressable onPress={() => setMais(false)} accessibilityRole="button" accessibilityLabel="Fechar as 5 semanas" className="mt-1">
          <Semanas D={D} />
        </Pressable>
      ) : null}
    </View>
  );
}
