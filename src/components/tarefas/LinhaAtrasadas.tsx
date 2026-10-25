/* "Passar para hoje · Para amanhã": as atrasadas que você pode mudar, de uma vez, com um Desfazer só (lateMoveHtml do PWA).
   A mesma linha em Tarefas (no grupo Atrasadas) e no Hoje (no alto de Para hoje) */
import { Pressable, View } from 'react-native';

import { Texto, useAviso } from '@/components/ui';
import type { Tarefa } from '@/dados/regras/hoje';
import { hojeStr, somarDias } from '@/lib/datas';

export function LinhaAtrasadas({ ts, mover }: { ts: Tarefa[]; mover: (ts: Tarefa[], dia: string) => () => void }) {
  const aviso = useAviso();
  const ir = (n: 0 | 1) => aviso(`${ts.length} atrasadas ${n ? 'para amanhã' : 'para hoje'}`, { desfazer: mover(ts, somarDias(hojeStr(), n)) });
  return (
    <View className="min-h-toque flex-row items-center gap-2 px-4">
      <Texto estilo="detalhe" tom="suave" className="flex-1">{`${ts.length} atrasadas`}</Texto>
      <Pressable accessibilityRole="button" onPress={() => ir(0)} className="min-h-toque justify-center px-2">
        <Texto estilo="botao" tom="destaque">
          Passar para hoje
        </Texto>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => ir(1)} className="min-h-toque justify-center px-2">
        <Texto estilo="botao" tom="destaque">
          Para amanhã
        </Texto>
      </Pressable>
    </View>
  );
}
