/* Homya 2 › Planejar: os próximos sete dias de longe (Gus, 03/12), para ver onde a semana aperta antes de chegar lá. Cada dia
   diz quantas tarefas tem e os compromissos com hora; o dia vazio fica claro como livre. A Rotina e as Tarefas abrem no Homya
   de sempre. */
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowUpRight, CalendarClock, ListChecks } from 'lucide-react-native';

import { CartaoH2, TelaH2 } from '@/components/h2/Tela';
import { Icone, Texto } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { proximosDias } from '@/dados/regras/h2';
import { deYmd, diaPorExtenso, hojeStr } from '@/lib/datas';

export default function Planejar() {
  const router = useRouter();
  const { dados, eu } = useDados();
  const dias = eu ? proximosDias(dados.tarefas, dados.compromissos, eu, dados.membros, hojeStr()) : [];
  return (
    <TelaH2>
      <Texto estilo="tituloGrande" className="font-media" accessibilityRole="header">Planejar</Texto>
      <Texto tom="suave" className="mt-1">Os próximos sete dias, de longe.</Texto>
      <CartaoH2 className="mt-6 p-0">
        {dias.map((d, k) => {
          const nT = d.tarefas.length;
          const vazio = !nT && !d.compromissos.length;
          return (
            <View key={d.dia} className={k ? 'border-t border-border px-4 py-3' : 'px-4 py-3'}>
              <View className="flex-row items-baseline justify-between gap-3">
                <Texto className="font-semi">{k === 0 ? 'Amanhã' : diaPorExtenso(deYmd(d.dia)).replace(/^./, c => c.toUpperCase())}</Texto>
                <Texto estilo="detalhe" tom="suave">{vazio ? 'Livre' : nT ? `${nT} ${nT === 1 ? 'tarefa' : 'tarefas'}` : ''}</Texto>
              </View>
              {d.compromissos.map(c => (
                <Texto key={`${c.hora}-${c.titulo}`} estilo="detalhe" tom="suave" numberOfLines={1}>
                  {c.hora ? `${c.hora} · ` : ''}{c.titulo}
                </Texto>
              ))}
            </View>
          );
        })}
      </CartaoH2>
      <View className="mt-3 gap-3">
        {(
          [
            ['Rotina', 'O seu dia do acordar ao dormir', CalendarClock, '/rotina'],
            ['Tarefas', 'Tudo o que vem pela frente', ListChecks, '/tarefas'],
          ] as const
        ).map(([titulo, detalhe, icone, href]) => (
          <Pressable key={titulo} accessibilityRole="button" accessibilityLabel={`Abrir ${titulo}`} onPress={() => router.navigate(href)} className="min-h-toque flex-row items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 active:opacity-70">
            <Icone icone={icone} cor="muted-foreground" tamanho={20} fino />
            <View className="flex-1">
              <Texto className="font-semi">{titulo}</Texto>
              <Texto estilo="detalhe" tom="suave">{detalhe}</Texto>
            </View>
            <Icone icone={ArrowUpRight} cor="muted-foreground" tamanho={16} fino />
          </Pressable>
        ))}
      </View>
    </TelaH2>
  );
}
