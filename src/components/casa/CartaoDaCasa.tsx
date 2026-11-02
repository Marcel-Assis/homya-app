/* O cartão da casa no alto da Casa (Gus, 01/11: "assim como eu consigo editar o perfil clicando na foto do perfil"): o emoji com a
   borda, o nome e a liga (posição e pts da semana), no mesmo jeito do CartaoPerfil do Seu perfil. Tocar abre o Editar casa, para
   quem pode mudar a casa (dependente sem "house" vê o cartão sem o ›). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { AvatarCasa } from '@/components/casa/AvatarCasa';
import { JanelaEditarCasa } from '@/components/casa/EditarCasa';
import { Icone, Texto } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useJogo, usePode, useRanking } from '@/dados/pontos';
import type { Membro } from '@/dados/regras/hoje';
import { nomeDoTitulo } from '@/dados/regras/editarCasa';
import { resumoDaCasa } from '@/dados/regras/ligas';

/* `naCapa`: dentro da capa do desafio (Casa com pontos), sem o fundo próprio e sem a liga, que tem o bloco dela logo abaixo */
export function CartaoDaCasa({ nome, naCapa }: { nome: string; naCapa?: boolean }) {
  const { dados } = useDados();
  const { liga } = useJogo();
  const { D } = useRanking(liga);
  const { pode } = usePode();
  const [editar, setEditar] = useState(false);
  const c = dados.casa;
  const detalhe = resumoDaCasa(D, { liga: liga && !naCapa, titulo: nomeDoTitulo(c.titulo), pessoas: dados.membros.length || 1 });
  const podeEditar = pode('house');
  /* com mais gente, quem mora vai no cartão, com os nomes (Gus 02/11) */
  const mostraQuem = dados.membros.length > 1;
  const conteudo = (
    <>
      <AvatarCasa avatar={c.avatar} moldura={c.moldura} tamanho={naCapa ? 52 : 60} />
      <View className="flex-1">
        {/* o nome inteiro, em até 2 linhas (Gus 01/11: com "…" não dava para ler) */}
        <Texto estilo="titulo" numberOfLines={2} className={naCapa ? 'text-capa-texto' : undefined}>
          {nome}
        </Texto>
        {/* com os nomes de quem mora logo abaixo, o "3 pessoas" repetia a mesma coisa */}
        {mostraQuem && /pessoas?$/.test(detalhe) ? null : (
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {detalhe}
          </Texto>
        )}
        {mostraQuem ? <QuemMora membros={dados.membros} naCapa={naCapa} /> : null}
      </View>
      {podeEditar ? <Icone icone={ChevronRight} tamanho={18} cor="muted-foreground" /> : null}
    </>
  );
  /* num grupo, como o cartão do perfil e o do Apple ID nos Ajustes do iPhone */
  const cls = naCapa ? 'flex-row items-center gap-4' : 'mb-6 flex-row items-center gap-4 rounded-[20px] bg-card p-4';
  if (!podeEditar) return <View className={cls} accessible accessibilityLabel={`${nome}, ${detalhe}`}>{conteudo}</View>;
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${nome}, ${detalhe}. Editar casa`} onPress={() => setEditar(true)} className={`${cls} ${naCapa ? 'active:opacity-80' : 'active:bg-accent'}`}>
        {conteudo}
      </Pressable>
      <JanelaEditarCasa aberta={editar} aoFechar={() => setEditar(false)} />
    </>
  );
}

/* quem mora, no cartão da casa (Gus 02/11: os avatares soltos no alto, sob a sua foto, pareciam outras contas): os rostos, um por
   cima do outro (até 4), com os nomes ao lado, para dizer o que são */
function QuemMora({ membros, naCapa }: { membros: Membro[]; naCapa?: boolean }) {
  const ms = membros.slice(0, 4);
  const nomes = membros.map(m => m.display_name);
  const texto = nomes.length <= 3 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : `${nomes.slice(0, 2).join(', ')} e mais ${nomes.length - 2}`;
  return (
    <View className="mt-1 flex-row items-center gap-2">
      <View className="flex-row">
        {ms.map((m, i) => (
          <View key={m.user_id} className={i ? '-ml-2' : ''}>
            <Avatar nome={m.display_name} tamanho={22} foto={m.photo} emoji={m.avatar} />
          </View>
        ))}
      </View>
      <Texto estilo="detalhe" tom="suave" numberOfLines={1} className={`flex-1 ${naCapa ? 'text-capa-texto opacity-80' : ''}`}>
        {texto}
      </Texto>
    </View>
  );
}
