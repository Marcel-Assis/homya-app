/* Um pedido para você responder (a votação da casa em que é a sua vez), com a resposta na própria linha, como no PWA:
   quem pediu, o que muda, quando fecha e os dois botões. Mora no sino e, quando fecha hoje, no alto do Hoje. */
import { useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Botao, Texto, useAviso } from '@/components/ui';
import { useCasa } from '@/dados/casa';
import type { Pedido } from '@/dados/regras/casa';

export function LinhaPedido({ p }: { p: Pedido }) {
  const { ctx, votar } = useCasa();
  const aviso = useAviso();
  const [enviando, setEnviando] = useState<'sim' | 'nao' | null>(null);
  const m = ctx?.membros.find(x => x.user_id === p.quem);
  const responder = async (sim: boolean) => {
    setEnviando(sim ? 'sim' : 'nao');
    const msg = await votar(p.v, sim);
    setEnviando(null);
    aviso(msg);
  };
  return (
    <View className="flex-row gap-3 px-4 py-3">
      <Avatar nome={m?.display_name ?? 'Alguém'} tamanho={32} foto={m?.photo} />
      <View className="flex-1">
        <Texto numberOfLines={3}>{p.texto}</Texto>
        <Texto estilo="detalhe" tom={p.hoje ? 'atencao' : 'suave'} numberOfLines={1}>
          {p.fecha}
        </Texto>
        <View className="mt-2 flex-row gap-2">
          <Botao titulo={p.sim} pequeno enviando={enviando === 'sim'} disabled={!!enviando} onPress={() => responder(true)} />
          <Botao titulo={p.nao} pequeno tipo="contorno" enviando={enviando === 'nao'} disabled={!!enviando} onPress={() => responder(false)} />
        </View>
      </View>
    </View>
  );
}
