/* "Mover para Hoje · Amanhã": as atrasadas que você pode mudar, de uma vez, com um Desfazer só (lateMoveHtml do PWA).
   A mesma linha em Tarefas (no grupo Atrasadas) e no Hoje (no alto de Para hoje) */
import { Pressable, View } from 'react-native';

import { Texto, useAviso } from '@/components/ui';
import type { Tarefa } from '@/dados/regras/hoje';
import { hojeStr, somarDias } from '@/lib/datas';

export function LinhaAtrasadas({ ts, mover }: { ts: Tarefa[]; mover: (ts: Tarefa[], dia: string) => () => void }) {
  const aviso = useAviso();
  const ir = (n: 0 | 1) => aviso(`${ts.length === 1 ? ts[0].title : `${ts.length} atrasadas`} ${n ? 'para amanhã' : 'para hoje'}`, { desfazer: mover(ts, somarDias(hojeStr(), n)) });
  /* uma frase só, com as duas datas em pílulas (Gus 01/11: os dois links soltos confundiam): "Mover para [Hoje] [Amanhã]", logo abaixo da atrasada.
     Letra de detalhe para caber no iPhone SE (375 px) com "as 12 atrasadas" */
  const data = (n: 0 | 1, rot: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={`${frase} ${rot.toLowerCase()}`} onPress={() => ir(n)} className="min-h-toque justify-center">
      <View className="rounded-full bg-secondary px-3.5 py-1.5">
        <Texto estilo="detalhe" tom="destaque" className="font-semi">
          {rot}
        </Texto>
      </View>
    </Pressable>
  );
  const frase = ts.length === 1 ? 'Mover para' : `Mover as ${ts.length} atrasadas para`;
  return (
    <View className="min-h-toque flex-row items-center gap-2 px-4">
      <Texto estilo="detalhe" tom="suave" className="flex-1" numberOfLines={2}>
        {frase}
      </Texto>
      {data(0, 'Hoje')}
      {data(1, 'Amanhã')}
    </View>
  );
}
