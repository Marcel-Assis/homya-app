/* Um pedido para você responder, com a resposta na própria linha quando ela cabe (votar, topar a dupla, abrir a surpresa),
   como o pedidoHtml do PWA: quem pediu (ou o ícone da área), o que é, o detalhe e os botões. O resto abre o lugar do pedido.
   Mora no sino e, quando vence hoje, no alto do Hoje. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Bike, Car, ChevronRight, Clapperboard, Flame, Gift, MessageCircle, NotebookPen, Trophy, Users, type LucideIcon } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { useSino } from '@/components/SinoCtx';
import { Botao, Campo, Icone, Texto, useAviso } from '@/components/ui';
import { useCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { useParados } from '@/dados/parado';
import { useResponderMissao } from '@/dados/pontos';
import { useRevisao } from '@/dados/revisao';
import { useAprovarPontos } from '@/dados/aprovar';
import type { Pedido } from '@/dados/regras/pedidos';

const ICONE: Partial<Record<Pedido['k'], LucideIcon>> = { liga: Trophy, parado: Users, revisao: MessageCircle, sequencia: Flame, nota: NotebookPen, carro: Car, surpresa: Gift, filme: Clapperboard };

export function LinhaPedido({ p }: { p: Pedido }) {
  const { dados } = useDados();
  const { votar } = useCasa();
  const responderMissao = useResponderMissao();
  const { irPara } = useSino();
  const aviso = useAviso();
  const [enviando, setEnviando] = useState<0 | 1 | null>(null);
  const revisar = useRevisao();
  const aprovar = useAprovarPontos();
  const { chamar, dispensar } = useParados();
  /* "Comentar" abre o campo ali mesmo, no lugar dos botões */
  const [comentario, setComentario] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const m = p.quem ? dados.membros.find(x => x.user_id === p.quem) : null;
  const moto = p.k === 'carro' && dados.carros.find(c => c.active !== false)?.kind === 'moto';

  /* os botões que respondem na linha: [rótulo, o que fazem] */
  const botoes: [string, () => Promise<void> | void][] =
    p.k === 'pontos' && p.ref
      ? [
          ['Aprovar', () => aviso(aprovar(p.ref!, true) ?? 'Já respondido')],
          ['Sem pontos', () => aviso(aprovar(p.ref!, false) ?? 'Já respondido')],
        ]
      : p.k === 'parado'
      ? [
          [m ? `Chamar ${m.display_name}` : 'Chamar', () => chamar(m?.display_name ?? null)],
          ['Agora não', () => (dispensar(), aviso('Tudo bem. Para chamar depois, abra a pessoa em Casa › Quem mora.'))],
        ]
      : p.k === 'voto' && p.v
      ? [
          [p.v.kind === 'goal' ? 'Concordo' : 'Tirar', async () => aviso(await votar(p.v!, true))],
          [p.v.kind === 'goal' ? 'Prefiro o desafio atual' : 'Manter', async () => aviso(await votar(p.v!, false))],
        ]
      : p.k === 'dupla' && p.m
        ? [
            ['Topar', () => (responderMissao(p.m!, true), aviso('Missão aceita: bom trabalho em dupla'))],
            ['Agora não', () => (responderMissao(p.m!, false), aviso('Convite recusado'))],
          ]
        : p.k === 'surpresa'
          ? [['Abrir', () => irPara(p)]]
          : p.k === 'revisao' && p.rev
            ? p.rev.responder
              ? [
                  ['Está certo', () => (revisar(p.rev!.t, p.rev!.id, 'ok'), aviso('Você confirmou que está certo'))],
                  ['Comentar', () => setComentario('')],
                ]
              : [['Ok', () => revisar(p.rev!.t, p.rev!.id, 'seen')]]
            : [];
  const comentar = () => {
    const n = (comentario || '').trim();
    if (!n) return setErro('Escreva o comentário, como “foi o remédio do mês?”.');
    revisar(p.rev!.t, p.rev!.id, 'note', { note: n });
    setComentario(null);
    aviso('Comentário enviado');
  };
  const tocar = async (i: 0 | 1) => {
    setEnviando(i);
    await botoes[i][1]();
    setEnviando(null);
  };

  const cabeca = m ? (
    <Avatar nome={m.display_name} tamanho={32} foto={m.photo} emoji={m.avatar} />
  ) : (
    <View className="w-8 items-center">
      <Icone icone={moto ? Bike : (ICONE[p.k] ?? Gift)} tamanho={20} />
    </View>
  );
  const corpo = (
    <>
      <Texto numberOfLines={3}>{p.texto}</Texto>
      {p.sub ? (
        <Texto estilo="detalhe" tom={p.tom ?? 'suave'} numberOfLines={1}>
          {p.sub}
        </Texto>
      ) : null}
    </>
  );
  if (!botoes.length)
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Abre o lugar do pedido"
        onPress={() => irPara(p)}
        className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:opacity-70">
        {cabeca}
        <View className="flex-1">{corpo}</View>
        <Icone icone={ChevronRight} tamanho={18} cor="muted-foreground" />
      </Pressable>
    );
  return (
    <View className="flex-row gap-3 px-4 py-3">
      {cabeca}
      <View className="flex-1">
        {corpo}
        {comentario != null ? (
          <View className="mt-2">
            <Campo rotulo="O que você viu" value={comentario} onChangeText={t => (setComentario(t), setErro(null))} maxLength={200} placeholder="Foi a farmácia do mês todo?" erro={erro} autoFocus />
            <View className="flex-row gap-2">
              <Botao titulo="Enviar comentário" pequeno onPress={comentar} />
              <Botao titulo="Cancelar" pequeno tipo="contorno" onPress={() => (setComentario(null), setErro(null))} />
            </View>
          </View>
        ) : (
        <View className="mt-2 flex-row gap-2">
          {botoes.map(([t], i) => (
            <Botao key={t} titulo={t} pequeno tipo={i ? 'contorno' : 'principal'} enviando={enviando === i} disabled={enviando != null} onPress={() => tocar(i as 0 | 1)} />
          ))}
        </View>
        )}
      </View>
    </View>
  );
}
