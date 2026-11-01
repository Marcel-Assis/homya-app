/* O cartão da casa no alto da Casa (Gus, 01/11: "assim como eu consigo editar o perfil clicando na foto do perfil"): o emoji com a
   borda, o nome e a liga (posição e pts da semana), no mesmo jeito do CartaoPerfil do Seu perfil. Tocar abre o Editar casa, para
   quem pode mudar a casa (dependente sem "house" vê o cartão sem o ›). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { AvatarCasa } from '@/components/casa/AvatarCasa';
import { JanelaEditarCasa } from '@/components/casa/EditarCasa';
import { Icone, Texto } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useJogo, usePode, useRanking } from '@/dados/pontos';
import { nomeDoTitulo } from '@/dados/regras/editarCasa';
import { resumoDaCasa } from '@/dados/regras/ligas';

export function CartaoDaCasa({ nome }: { nome: string }) {
  const { dados } = useDados();
  const { liga } = useJogo();
  const { D } = useRanking(liga);
  const { pode } = usePode();
  const [editar, setEditar] = useState(false);
  const c = dados.casa;
  const detalhe = resumoDaCasa(D, { liga, titulo: nomeDoTitulo(c.titulo), pessoas: dados.membros.length || 1 });
  const podeEditar = pode('house');
  const conteudo = (
    <>
      <AvatarCasa avatar={c.avatar} moldura={c.moldura} tamanho={60} />
      <View className="flex-1">
        {/* o nome inteiro, em até 2 linhas (Gus 01/11: com "…" não dava para ler) */}
        <Texto estilo="titulo" numberOfLines={2}>
          {nome}
        </Texto>
        <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
          {detalhe}
        </Texto>
      </View>
      {podeEditar ? <Icone icone={ChevronRight} tamanho={18} cor="muted-foreground" /> : null}
    </>
  );
  /* num grupo, como o cartão do perfil e o do Apple ID nos Ajustes do iPhone */
  const cls = 'mb-6 flex-row items-center gap-4 rounded-[20px] bg-card p-4';
  if (!podeEditar) return <View className={cls} accessible accessibilityLabel={`${nome}, ${detalhe}`}>{conteudo}</View>;
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${nome}, ${detalhe}. Editar casa`} onPress={() => setEditar(true)} className={`${cls} active:bg-accent`}>
        {conteudo}
      </Pressable>
      <JanelaEditarCasa aberta={editar} aoFechar={() => setEditar(false)} />
    </>
  );
}
