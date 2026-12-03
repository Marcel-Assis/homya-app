/* Homya 2 › Perfil: a sua IA (Gus, 03/12). A forma que representa a IA, o que cada estado dela quer dizer, o caminho para conectar
   e desconectar a IA que você já usa (a página do conector, eu/homya2) e a volta ao Homya de sempre. */
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { ArrowUpRight, LogOut, Plug, type LucideIcon } from 'lucide-react-native';

import { NOME_DO_ESTADO, Orbe, type EstadoOrbe } from '@/components/h2/Orbe';
import { CartaoH2, TelaH2 } from '@/components/h2/Tela';
import { Icone, Texto } from '@/components/ui';
import { lerAcessos } from '@/dados/homya2';

const ESTADOS: [EstadoOrbe, string][] = [
  ['disponivel', 'Movimento suave e constante.'],
  ['escutando', 'Reage quando você fala com ela.'],
  ['processando', 'Movimento de dentro mais intenso.'],
  ['respondendo', 'Pulsa no ritmo da resposta.'],
];

export default function PerfilH2() {
  const router = useRouter();
  /* as IAs que você conectou (o login OAuth); null enquanto lê */
  const [nomes, setNomes] = useState<string[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      let vivo = true;
      void lerAcessos().then(l => vivo && setNomes(l ? l.map(a => a.nome) : null));
      return () => {
        vivo = false;
      };
    }, []),
  );
  const conectada = !!nomes?.length;
  const linha = (titulo: string, detalhe: string, icone: LucideIcon, href: Href) => (
    <Pressable key={titulo} accessibilityRole="button" accessibilityLabel={titulo} onPress={() => router.navigate(href)} className="min-h-toque flex-row items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 active:opacity-70">
      <Icone icone={icone} cor="muted-foreground" tamanho={20} fino />
      <View className="flex-1">
        <Texto className="font-semi">{titulo}</Texto>
        <Texto estilo="detalhe" tom="suave">{detalhe}</Texto>
      </View>
      <Icone icone={ArrowUpRight} cor="muted-foreground" tamanho={16} fino />
    </Pressable>
  );
  return (
    <TelaH2 direita={<View />}>
      <View className="items-center">
        <Orbe tamanho={220} />
        <Texto estilo="chamada" className="mt-2 text-center font-media" accessibilityRole="header">Sua IA</Texto>
        {conectada ? (
          <View className="mt-1 flex-row items-center gap-1.5">
            <View className="h-1.5 w-1.5 rounded-full bg-success" />
            <Texto tom="suave">Conectada: {nomes!.join(', ')}</Texto>
          </View>
        ) : (
          <Texto tom="suave" className="mt-1 text-center">Conecte a IA que você já usa. Ela conversa com você e organiza o seu Homya.</Texto>
        )}
      </View>
      <View className="mt-6 gap-3">
        {linha(conectada ? 'Gerenciar a conexão' : 'Conectar e gerenciar', conectada ? 'IAs conectadas, desconectar e o que elas fizeram' : 'Endereço do conector, IAs conectadas e o que elas fizeram', Plug, '/eu/homya2')}
      </View>

      <Texto estilo="rotulo" tom="suave" className="mb-3 mt-8">Como a sua IA aparece</Texto>
      <View className="flex-row flex-wrap gap-3">
        {ESTADOS.map(([e, texto]) => (
          <CartaoH2 key={e} className="grow basis-[45%] items-center">
            <Orbe estado={e} tamanho={112} />
            <Texto className="mt-1 font-semi">{NOME_DO_ESTADO[e]}</Texto>
            <Texto estilo="detalhe" tom="suave" className="text-center">{texto}</Texto>
          </CartaoH2>
        ))}
      </View>

      <View className="mt-8 gap-3">{linha('Voltar ao Homya de sempre', 'O app com todas as seções', LogOut, '/')}</View>
    </TelaH2>
  );
}
