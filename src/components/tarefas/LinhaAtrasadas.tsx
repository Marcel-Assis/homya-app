/* "Passar para hoje · Para amanhã": as atrasadas que você pode mudar, de uma vez, com um Desfazer só (lateMoveHtml do PWA).
   A mesma linha em Tarefas (no grupo Atrasadas) e no Hoje (no alto de Para hoje) */
import { Pressable, View } from 'react-native';

import { Texto, useAviso } from '@/components/ui';
import type { Tarefa } from '@/dados/regras/hoje';
import { hojeStr, somarDias } from '@/lib/datas';

export function LinhaAtrasadas({ ts, mover }: { ts: Tarefa[]; mover: (ts: Tarefa[], dia: string) => () => void }) {
  const aviso = useAviso();
  const ir = (n: 0 | 1) => aviso(`${ts.length === 1 ? ts[0].title : `${ts.length} atrasadas`} ${n ? 'para amanhã' : 'para hoje'}`, { desfazer: mover(ts, somarDias(hojeStr(), n)) });
  /* o número vai no botão ("Passar as 3 para hoje"): com o rótulo à parte, a linha não cabia no iPhone SE (375 px) */
  return (
    <View className="min-h-toque flex-row flex-wrap items-center gap-x-4 px-4">
      <Pressable accessibilityRole="button" onPress={() => ir(0)} className="min-h-toque justify-center">
        <Texto estilo="botao" tom="destaque">{ts.length === 1 ? 'Passar para hoje' : `Passar as ${ts.length} para hoje`}</Texto>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => ir(1)} className="min-h-toque justify-center">
        <Texto estilo="botao" tom="destaque">
          Para amanhã
        </Texto>
      </Pressable>
    </View>
  );
}
