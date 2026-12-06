/* Escolher qualquer dia (Gus, 06/12/2026: "deveria aparecer qualquer data pro usuário escolher"). CalendarioDia: o mês em grade,
   ‹ › troca o mês, hoje em negrito e o dia escolhido cheio. Sem roda do iPhone, que não existe na web. Cada toque tem 44 px.
   A hora é um campo 00:00 (a grade de horas não ficou boa, Gus 06/12). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { gradeDoMes } from '@/dados/regras/tarefas';
import { cn } from '@/lib/cn';
import { diaFalado, nomeMes, somarMeses } from '@/lib/datas';
import { Icone } from './Icone';
import { Texto } from './Texto';

const INICIAIS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']; // a grade começa na segunda (gradeDoMes)

export function CalendarioDia({ valor, hoje, aoEscolher }: { valor: string; hoje: string; aoEscolher: (d: string) => void }) {
  const [mes, setMes] = useState(`${(valor || hoje).slice(0, 7)}-01`);
  const grade = gradeDoMes(mes);
  const seta = (n: -1 | 1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={n < 0 ? 'Mês anterior' : 'Próximo mês'}
      onPress={() => setMes(m => somarMeses(m, n))}
      className="min-h-toque min-w-toque items-center justify-center active:opacity-60">
      <Icone icone={n < 0 ? ChevronLeft : ChevronRight} tamanho={20} />
    </Pressable>
  );
  return (
    <View>
      <View className="flex-row items-center justify-between">
        {seta(-1)}
        <Texto className="font-forte">{`${nomeMes(mes)} ${mes.slice(0, 4)}`}</Texto>
        {seta(1)}
      </View>
      <View className="flex-row">
        {INICIAIS.map((l, i) => (
          <Texto key={i} estilo="rotulo" tom="suave" className="flex-1 text-center" importantForAccessibility="no">
            {l}
          </Texto>
        ))}
      </View>
      {Array.from({ length: grade.length / 7 }, (_, s) => (
        <View key={s} className="flex-row">
          {grade.slice(s * 7, s * 7 + 7).map((d, i) =>
            d ? (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityState={{ selected: d === valor }}
                accessibilityLabel={diaFalado(d, hoje)}
                onPress={() => aoEscolher(d)}
                className="min-h-toque flex-1 items-center justify-center">
                <View className={cn('h-10 w-10 items-center justify-center rounded-full', d === valor && 'bg-primary')}>
                  <Texto className={cn(d === valor ? 'font-forte text-primary-foreground' : d === hoje ? 'font-forte' : d < hoje ? 'text-muted-foreground' : '')}>
                    {String(Number(d.slice(8)))}
                  </Texto>
                </View>
              </Pressable>
            ) : (
              <View key={`v${i}`} className="flex-1" />
            ),
          )}
        </View>
      ))}
    </View>
  );
}
