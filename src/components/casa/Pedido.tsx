/* Um pedido para você responder, com a resposta na própria linha quando ela cabe (votar, topar a dupla, abrir a surpresa),
   como o pedidoHtml do PWA: quem pediu (ou o ícone da área), o que é, o detalhe e os botões. O resto abre o lugar do pedido.
   Mora no sino, no "Na casa" da Casa e, quando vence hoje, no alto do Hoje. Na Homya Seda (Gus, 04/12/2026): letra e cores da Seda,
   os botões invertido e de contorno dividindo a largura, e a votação com "Votar sim" e "Não" (mockup v19). */
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Bike, Car, ChevronRight, Clapperboard, Flame, Gift, MessageCircle, NotebookPen, Trophy, Users, type LucideIcon } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { useSino } from '@/components/SinoCtx';
import { BotaoSeda, Campo, useAviso } from '@/components/ui';
import { useCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { useParados } from '@/dados/parado';
import { useResponderMissao } from '@/dados/pontos';
import { useRevisao } from '@/dados/revisao';
import { useAprovarPontos } from '@/dados/aprovar';
import type { Pedido } from '@/dados/regras/pedidos';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const ICONE: Partial<Record<Pedido['k'], LucideIcon>> = { liga: Trophy, parado: Users, revisao: MessageCircle, sequencia: Flame, nota: NotebookPen, carro: Car, surpresa: Gift, filme: Clapperboard };

export function LinhaPedido({ p }: { p: Pedido }) {
  const { dados } = useDados();
  const { votar } = useCasa();
  const responderMissao = useResponderMissao();
  const { irPara } = useSino();
  const aviso = useAviso();
  const { cores } = useSeda();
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
          ['Votar sim', async () => aviso(await votar(p.v!, true))],
          ['Não', async () => aviso(await votar(p.v!, false))],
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
    <View style={e.icone}>
      {(() => {
        const I = moto ? Bike : (ICONE[p.k] ?? Gift);
        return <I color={cores['texto-suave']} size={tam(20)} strokeWidth={2} />;
      })()}
    </View>
  );
  const corpo = (
    <>
      <Text style={[e.texto, { color: cores.texto }]} numberOfLines={3}>
        {p.texto}
      </Text>
      {p.sub ? (
        <Text style={[e.sub, { color: p.tom === 'atrasado' ? cores.erro : p.tom === 'atencao' ? cores.alerta : cores['texto-suave'] }]} numberOfLines={1}>
          {p.sub}
        </Text>
      ) : null}
    </>
  );
  if (!botoes.length)
    return (
      <Pressable accessibilityRole="button" accessibilityHint="Abre o lugar do pedido" onPress={() => irPara(p)} style={({ pressed }) => [e.linha, e.centro, pressed && { opacity: 0.6 }]}>
        {cabeca}
        <View style={e.corpo}>{corpo}</View>
        <ChevronRight color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
      </Pressable>
    );
  return (
    <View style={e.linha}>
      {cabeca}
      <View style={e.corpo}>
        {corpo}
        {comentario != null ? (
          <View style={e.comentario}>
            <Campo rotulo="O que você viu" value={comentario} onChangeText={t => (setComentario(t), setErro(null))} maxLength={200} placeholder="Foi a farmácia do mês todo?" erro={erro} autoFocus />
            <View style={e.botoes}>
              <View style={e.botao}>
                <BotaoSeda titulo="Enviar" onPress={comentar} />
              </View>
              <View style={e.botao}>
                <BotaoSeda titulo="Cancelar" contorno onPress={() => (setComentario(null), setErro(null))} />
              </View>
            </View>
          </View>
        ) : (
          <View style={e.botoes}>
            {botoes.map(([t], i) => (
              <View key={t} style={e.botao}>
                <BotaoSeda titulo={t} contorno={!!i} enviando={enviando === i} disabled={enviando != null} onPress={() => tocar(i as 0 | 1)} />
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const e = StyleSheet.create({
  linha: { flexDirection: 'row', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[2] },
  centro: { alignItems: 'center', minHeight: ESPACO_SEDA.toque },
  icone: { width: tam(32), alignItems: 'center' },
  corpo: { flex: 1, gap: tam(2) },
  texto: { fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular },
  sub: { fontSize: tam(13), fontFamily: FONTE.regular },
  comentario: { marginTop: ESPACO_SEDA[2] },
  botoes: { flexDirection: 'row', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[3] },
  botao: { flex: 1 },
});
