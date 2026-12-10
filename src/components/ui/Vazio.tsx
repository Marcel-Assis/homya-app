/* Lista vazia que ensina (Gus 10/12/2026, redesenho etapa 2, print 21): diz para que a tela serve, dá exemplos em pílulas, o toque
   que resolve e a frase para pedir à Mya. Nunca só "Nada aqui". Com `pedido` (e a IA liberada) a figura é a Mya; sem ele, o ícone.
   O erro "não existe mais" usa a mesma peça, com o botão de voltar. */
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useRouter } from 'expo-router';

import { useIALiberada } from '@/dados/homya2';
import { Botao } from './Botao';
import { Icone } from './Icone';
import { MarcaIA } from './MarcaIA';
import { Texto } from './Texto';

/* desenho: um ícone próprio no lugar do Lucide (o H do Hoje, por exemplo)
   exemplos: pílulas que mostram o que cabe aqui (tocar uma chama aoExemplo; sem ele, são só exemplo)
   pedido: a frase de exemplo para a Mya; tocar abre o pedido já escrito */
export function Vazio({
  icone,
  desenho,
  titulo,
  texto,
  botao,
  exemplos,
  aoExemplo,
  pedido,
  pedidoDe,
  mya,
}: {
  icone?: LucideIcon;
  desenho?: ReactNode;
  titulo: string;
  texto: string;
  botao?: { titulo: string; aoTocar: () => void };
  exemplos?: string[];
  aoExemplo?: (e: string) => void;
  pedido?: string;
  /* 'eu': aberta no Pessoal, o que a Mya criar nasce só da pessoa (como no Criar) */
  pedidoDe?: 'eu';
  /* a Mya no lugar do ícone mesmo sem frase (o erro "não existe mais", no mesmo padrão do vazio) */
  mya?: boolean;
}) {
  const router = useRouter();
  const liberada = useIALiberada();
  const comIA = liberada && !!pedido;
  return (
    <View className="items-center px-6 py-10">
      {liberada && (pedido || mya) ? (
        <View className="mb-4 h-16 w-16 items-center justify-center">
          <MarcaIA tamanho={44} />
        </View>
      ) : (
        <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-secondary">
          {desenho ?? (icone ? <Icone icone={icone} tamanho={28} cor="destaque" /> : null)}
        </View>
      )}
      <Texto estilo="titulo" className="mb-1 text-center font-regular">
        {titulo}
      </Texto>
      <Texto estilo="detalhe" tom="suave" className="mb-4 text-center">
        {texto}
      </Texto>
      {exemplos?.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4 self-stretch" contentContainerClassName="gap-2 px-1">
          {exemplos.map(e => (
            <Pressable
              key={e}
              disabled={!aoExemplo}
              accessibilityRole={aoExemplo ? 'button' : 'text'}
              onPress={() => aoExemplo?.(e)}
              className="min-h-toque justify-center rounded-full border border-border px-4">
              <Texto estilo="detalhe">{e}</Texto>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      {botao ? <Botao titulo={botao.titulo} onPress={botao.aoTocar} /> : null}
      {comIA ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Pedir à Mya: ${pedido}`}
          onPress={() => router.push({ pathname: '/pedir', params: { pedido, vez: String(Date.now()), ...(pedidoDe ? { de: pedidoDe } : {}) } })}
          className="mt-2 min-h-toque justify-center px-2">
          <Texto estilo="detalhe" className="text-center">{`Ou peça à Mya: “${pedido}”`}</Texto>
        </Pressable>
      ) : null}
    </View>
  );
}
