/* Homya Plus (a janela dos planos do PWA): sempre no escuro, com a paleta da pessoa. No alto, o que muda; o período (Mensal ·
   Anual, com quanto economiza); os cartões do Plus e do Max; o que o Grátis tem; as perguntas. A assinatura pelo app chega com as
   lojas: por enquanto, "Testar 7 dias grátis" só anota o interesse. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Check, ChevronDown, Sparkles } from 'lucide-react-native';

import { Botao, Grupo, Icone, Janela, Segmentado, Texto, useAviso } from '@/components/ui';
import { usePerfil } from '@/dados/perfil';
import { economiaDoAnual, PLAN_FAQ, PLAN_LIMITS, PLAN_MONEY, PLAN_NAME, PLAN_PITCH, PLAN_TRIAL, type Nivel } from '@/dados/regras/planos';
import { brl } from '@/lib/datas';
import { cn } from '@/lib/cn';

type Periodo = 'mes' | 'ano';

export function JanelaPlanos({ aberta, motivo, aoFechar }: { aberta: boolean; motivo?: string; aoFechar: () => void }) {
  const { plano } = usePerfil();
  const aviso = useAviso();
  const [per, setPer] = useState<Periodo>('ano');
  const [faq, setFaq] = useState<number | null>(null);
  const testar = (t: Exclude<Nivel, 'free'>) => {
    aoFechar();
    aviso(`Anotamos que você quer o ${PLAN_NAME[t]}. Avisamos quando a assinatura abrir no app.`);
  };
  /* "1 hábito ativo (…)", "Sem outras listas", "10 tarefas ativas" */
  const um = (p: string) => p.replace(/^([^(]*)/, x => x.replace(/(\S+?)s\b/g, '$1'));
  const L = (t: Nivel) => PLAN_LIMITS.map(([, plural, , free, plus]) => (n => (n === 1 ? `1 ${um(plural)}` : `${n || 'Sem'} ${plural}`))(t === 'free' ? free : plus));
  return (
    <Janela aberta={aberta} titulo="Homya Plus" aoFechar={aoFechar} escuro>
      <View className="mb-6 items-center gap-2 pt-2">
        <Icone icone={Sparkles} tamanho={32} />
        <Texto estilo="tituloGrande" className="text-center font-leve">
          Mais espaço para a sua vida
        </Texto>
        <Texto tom="suave" className="text-center">
          {motivo || `Você está no ${PLAN_NAME[plano]}. Teste ${PLAN_TRIAL} dias grátis e cancele quando quiser.`}
        </Texto>
      </View>

      <Segmentado
        rotulo="Período"
        opcoes={[
          ['mes', 'Mensal'],
          ['ano', `Anual · −${economiaDoAnual()}%`],
        ]}
        valor={per}
        aoMudar={setPer}
      />

      <View className="mb-6 mt-4 gap-3">
        {(['plus', 'max'] as const).map(t => {
          const v = PLAN_MONEY[t][per],
            atual = plano === t;
          return (
            <View key={t} className={cn('rounded-lg border bg-card p-4', t === 'plus' ? 'border-primary' : 'border-border')}>
              <View className="flex-row items-baseline justify-between">
                <Texto estilo="titulo">{PLAN_NAME[t]}</Texto>
                <Texto estilo="botao">{`${brl(v)}/${per === 'ano' ? 'ano' : 'mês'}`}</Texto>
              </View>
              <Texto estilo="detalhe" tom="suave" className="mb-3">
                {per === 'ano' ? `${PLAN_PITCH[t]} · ${brl(v / 12)} por mês` : PLAN_PITCH[t]}
              </Texto>
              {(t === 'max' ? ['Sem limite em tudo', 'Vale para todo mundo da casa', 'Todos os gráficos'] : [...L('plus').slice(0, 4), 'Todos os gráficos']).map(x => (
                <View key={x} className="flex-row items-center gap-2 py-1">
                  <Icone icone={Check} tamanho={16} cor="success" />
                  <Texto estilo="detalhe" className="flex-1">
                    {x}
                  </Texto>
                </View>
              ))}
              {atual ? (
                <Texto estilo="detalhe" tom="feito" className="mt-3 text-center">
                  Seu plano
                </Texto>
              ) : (
                <Botao className="mt-3" titulo={`Testar ${PLAN_TRIAL} dias grátis`} tipo={t === 'plus' ? 'principal' : 'contorno'} onPress={() => testar(t)} />
              )}
            </View>
          );
        })}
      </View>

      <Grupo rotulo="No Grátis" nota="Nada some: no limite, você só não cria mais.">
        <View className="px-4 py-2">
          {L('free').map(x => (
            <Texto key={x} estilo="detalhe" tom="suave" className="py-1">
              {x}
            </Texto>
          ))}
        </View>
      </Grupo>

      <Grupo rotulo="Perguntas">
        {PLAN_FAQ.map(([q, r], i) => (
          <Pressable
            key={q}
            accessibilityRole="button"
            accessibilityState={{ expanded: faq === i }}
            onPress={() => setFaq(faq === i ? null : i)}
            className="min-h-toque px-4 py-3 active:bg-accent">
            <View className="flex-row items-center gap-2">
              <Texto className="flex-1">{q}</Texto>
              <View style={{ transform: [{ rotate: faq === i ? '180deg' : '0deg' }] }}>
                <Icone icone={ChevronDown} tamanho={18} cor="muted-foreground" />
              </View>
            </View>
            {faq === i ? (
              <Texto estilo="detalhe" tom="suave" className="mt-2">
                {r}
              </Texto>
            ) : null}
          </Pressable>
        ))}
      </Grupo>
    </Janela>
  );
}
