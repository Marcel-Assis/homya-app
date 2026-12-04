/* Peça ao Homya (Gus, 04/12/2026, prints v15 em homya-casa-visual/v15-pedido): o pedido por frase, na Homya Seda. Abre pelo campo da IA
   do alto das abas. A pessoa escreve; a IA do Homya (Haiku, rota /chat do homya-mcp, os mesmos blocos do conector) responde e traz cada
   mudança num cartão com Aplicar e Agora não; o que foi aplicado ganha Desfazer. Nada muda sem o toque em Aplicar. A conversa fica só
   neste aparelho (chatH2.ts). Só para as contas com a flag homya_2 enquanto a IA está em testes; o servidor confere de novo. */
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowUp, ChevronLeft, Sparkles, Trash2 } from 'lucide-react-native';

import { BotaoSeda, CartaoVidro, FundoLuz, Pilula, useAviso } from '@/components/ui';
import {
  MAX_LETRAS,
  aplicarNoServidor,
  apagarConversaLocal,
  casaDaProposta,
  guardarConversaLocal,
  lerConversaLocal,
  mensagemDaPessoa,
  perguntar,
  type MensagemChat,
  type PropostaNaConversa,
} from '@/dados/chatH2';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import { useHomya2Liberado } from '@/dados/homya2';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, MENU_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { LETRA_DO_CAMPO, tam } from '@/tema/escala';

/* o que dá para pedir hoje (os blocos que já existem: compras, tarefas, compromissos, anotações e o dia) */
const SUGESTOES = ['O que falta hoje?', 'Põe leite e café na lista', 'Me lembra de pagar a luz dia 10', 'O que tenho amanhã?'];
const SEM_VOLTA = new Set(['concluir_tarefa']);

function CartaoProposta({ p, desfazendo, aoAplicar, aoDispensar, aoDesfazer }: { p: PropostaNaConversa; desfazendo: boolean; aoAplicar: () => void; aoDispensar: () => void; aoDesfazer: () => void }) {
  const { cores } = useSeda();
  const aberta = p.estado === 'aberta' || p.estado === 'aplicando' || p.estado === 'falhou';
  const pilula =
    p.estado === 'aplicada' ? { tom: 'ok' as const, t: 'aplicada' } : p.estado === 'falhou' ? { tom: 'erro' as const, t: 'não deu' } : p.estado === 'desfeita' ? { tom: 'alerta' as const, t: 'desfeita' } : p.estado === 'incerta' ? { tom: 'alerta' as const, t: 'conferir' } : null;
  return (
    <CartaoVidro estilo={s.proposta}>
      <View style={s.propostaTopo}>
        <Text style={[s.propostaTitulo, { color: cores.texto }]}>{p.resumo}</Text>
        {pilula ? <Pilula tom={pilula.tom}>{pilula.t}</Pilula> : null}
      </View>
      {p.nota && p.estado !== 'aberta' ? <Text style={[s.nota, { color: p.estado === 'falhou' ? cores.erro : cores['texto-suave'] }]}>{p.nota}</Text> : null}
      {aberta ? (
        <>
          {SEM_VOLTA.has(p.bloco) ? <Text style={[s.nota, { color: cores['texto-suave'] }]}>Isto não tem desfazer por aqui.</Text> : null}
          <View style={s.duas}>
            <BotaoSeda titulo="Agora não" contorno disabled={p.estado === 'aplicando'} onPress={aoDispensar} />
            <BotaoSeda titulo="Aplicar" enviando={p.estado === 'aplicando'} onPress={aoAplicar} rotulo={`Aplicar: ${p.resumo}`} />
          </View>
        </>
      ) : p.estado === 'aplicada' && p.desfazer ? (
        <View style={s.duas}>
          <BotaoSeda titulo="Desfazer" contorno enviando={desfazendo} disabled={desfazendo} onPress={aoDesfazer} rotulo={`Desfazer: ${p.resumo}`} />
          <View style={s.vazio} />
        </View>
      ) : p.estado === 'dispensada' ? (
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>Deixado de lado.</Text>
      ) : null}
    </CartaoVidro>
  );
}

export default function Pedir() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { cores, modo, cor } = useSeda();
  const aviso = useAviso();
  const liberado = useHomya2Liberado();
  const { eu, casaId, recarregar } = useDados();
  const { criar } = useHabitos();
  const [ms, setMs] = useState<MensagemChat[]>([]);
  const [texto, setTexto] = useState('');
  const [pensando, setPensando] = useState(false);
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  /* o desfazer do hábito é uma função da fila: fica só na memória desta tela */
  const desfazerHabito = useRef(new Map<string, () => void>());
  /* o desfazer em andamento: um toque só por proposta (dois toques restaurariam o item duas vezes) */
  const [desfazendo, setDesfazendo] = useState<Set<string>>(new Set());
  const travaDesfazer = useRef(new Set<string>());

  useEffect(() => {
    if (eu) lerConversaLocal(eu).then(setMs);
  }, [eu]);
  const mudar = (f: (x: MensagemChat[]) => MensagemChat[]) =>
    setMs(atual => {
      const nova = f(atual);
      if (eu) guardarConversaLocal(eu, nova);
      return nova;
    });

  const responder = async (conversa: MensagemChat[]) => {
    setPensando(true);
    const resposta = await perguntar(conversa, casaId ?? null);
    setPensando(false);
    mudar(x => [...x, resposta]);
  };
  const enviar = async (t = texto) => {
    const limpo = t.trim();
    if (!limpo || pensando || limpo.length > MAX_LETRAS) return;
    const conversa = [...ms.filter(m => !m.falha), mensagemDaPessoa(limpo)];
    mudar(() => conversa);
    setTexto('');
    await responder(conversa);
  };
  /* a resposta que falhou sai da conversa e o mesmo pedido vai de novo */
  const tentarDeNovo = async () => {
    if (pensando) return;
    const conversa = ms.filter(m => !m.falha);
    mudar(() => conversa);
    await responder(conversa);
  };
  /* os botões de baixo: os próximos pedidos que a última resposta trouxe; sem eles, as sugestões fixas que ainda não foram pedidas */
  const ultima = [...ms].reverse().find(m => m.papel === 'homya' && !m.falha);
  const pedidos = new Set(ms.filter(m => m.papel === 'pessoa').map(m => m.texto.toLowerCase()));
  const botoes = (ultima?.acoes?.length ? ultima.acoes : SUGESTOES).filter(t => !pedidos.has(t.toLowerCase()));

  const mudarProposta = (mid: string, pid: string, f: (p: PropostaNaConversa) => PropostaNaConversa) =>
    mudar(x => x.map(m => (m.id !== mid ? m : { ...m, propostas: m.propostas?.map(p => (p.id === pid ? f(p) : p)) })));

  const aplicar = async (m: MensagemChat, p: PropostaNaConversa) => {
    if (p.estado === 'aplicando') return;
    const origem = casaDaProposta(m, casaId ?? null);
    if (origem.outra) return aviso('Este pedido foi feito em outra casa. Troque para ela para aplicar.');
    if (p.bloco === 'criar_habito') {
      const a = p.args as { titulo: string; vezes: number; periodo: 'day' | 'week'; hora: string | null };
      const r = criar({ kind: 'habit', title: a.titulo, target: a.vezes, period: a.periodo, private: true }, { nome: a.titulo, hora: a.hora });
      if (!r.g) return mudarProposta(m.id, p.id, x => ({ ...x, estado: 'falhou', nota: 'Não deu para criar o hábito agora.' }));
      desfazerHabito.current.set(p.id, r.desfazer);
      return mudarProposta(m.id, p.id, x => ({ ...x, estado: 'aplicada', nota: 'Hábito criado.', desfazer: { bloco: 'criar_habito', args: {} } }));
    }
    mudarProposta(m.id, p.id, x => ({ ...x, estado: 'aplicando' }));
    const r = await aplicarNoServidor(p.bloco, p.args, origem.casa);
    mudarProposta(m.id, p.id, x => (r.ok ? { ...x, estado: 'aplicada', nota: r.texto, desfazer: r.desfazer } : { ...x, estado: 'falhou', nota: r.texto }));
    if (r.ok) recarregar();
  };

  const desfazer = async (m: MensagemChat, p: PropostaNaConversa) => {
    if (p.bloco === 'criar_habito') {
      const f = desfazerHabito.current.get(p.id);
      if (!f) return aviso('Para desfazer este hábito, apague-o em Hábitos.');
      f();
      return mudarProposta(m.id, p.id, x => ({ ...x, estado: 'desfeita', desfazer: null }));
    }
    if (!p.desfazer || travaDesfazer.current.has(p.id)) return;
    const origem = casaDaProposta(m, casaId ?? null);
    if (origem.outra) return aviso('Este pedido foi feito em outra casa. Troque para ela para desfazer.');
    travaDesfazer.current.add(p.id);
    setDesfazendo(new Set(travaDesfazer.current));
    const r = await aplicarNoServidor(p.desfazer.bloco, p.desfazer.args, origem.casa);
    travaDesfazer.current.delete(p.id);
    setDesfazendo(new Set(travaDesfazer.current));
    if (!r.ok) return aviso(r.texto || 'Não deu para desfazer agora.');
    mudarProposta(m.id, p.id, x => ({ ...x, estado: 'desfeita', desfazer: null }));
    recarregar();
  };

  const limpar = () => {
    if (eu) apagarConversaLocal(eu);
    setMs([]);
    desfazerHabito.current.clear();
  };

  const voltar = () => (router.canGoBack() ? router.back() : router.navigate('/'));
  const longo = texto.length > MAX_LETRAS;
  const pode = !!texto.trim() && !pensando && !longo;

  return (
    <KeyboardAvoidingView style={[s.tela, { backgroundColor: cores.fundo }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <FundoLuz modo={modo} cor={cor} />
      </View>
      <ScrollView
        ref={rolagem}
        style={s.tela}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => (ms.length ? rolagem.current?.scrollToEnd({ animated: true }) : undefined)}
        contentContainerStyle={{ paddingTop: insets.top + ESPACO_SEDA[2], paddingHorizontal: ESPACO_SEDA[6], paddingBottom: ESPACO_SEDA[6], gap: ESPACO_SEDA[5] }}>
        <View style={s.topo}>
          <Pressable accessibilityRole="button" accessibilityLabel="Voltar para Hoje" onPress={voltar} style={s.voltar}>
            <ChevronLeft color={cores.texto} size={tam(22)} strokeWidth={2.2} />
            <Text style={[s.voltarTexto, { color: cores.texto }]}>Hoje</Text>
          </Pressable>
          <View style={s.botoesTopo}>
            <Text style={[s.mini, { color: cores['texto-suave'] }]}>em testes</Text>
            {ms.length ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Apagar a conversa deste aparelho" onPress={limpar} style={s.icone}>
                <Trash2 color={cores['texto-suave']} size={tam(20)} strokeWidth={2.2} />
              </Pressable>
            ) : null}
          </View>
        </View>
        <View>
          <Text style={[s.contexto, { color: cores['texto-suave'] }]}>PEÇA AO HOMYA</Text>
          <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
            O que a casa precisa?
          </Text>
        </View>

        {!liberado ? (
          <CartaoVidro>
            <Text style={[s.p, { color: cores.texto }]}>A IA do Homya ainda está em testes e não foi liberada para a sua conta.</Text>
          </CartaoVidro>
        ) : !ms.length ? (
          <Text style={[s.p, { color: cores['texto-suave'] }]}>
            Escreva como falaria com alguém da casa. Eu preparo as mudanças e nada muda sem você tocar em Aplicar.
          </Text>
        ) : (
          ms.map(m =>
            m.papel === 'pessoa' ? (
              <View key={m.id} style={[s.bolha, { backgroundColor: cores['superficie-2'] }]}>
                <Text style={[s.p, { color: cores.texto }]}>{m.texto}</Text>
              </View>
            ) : (
              <View key={m.id} style={s.resposta}>
                <View style={s.quem}>
                  <Sparkles color={cores['texto-suave']} size={tam(16)} strokeWidth={2.4} />
                  <Text style={[s.quemTexto, { color: cores['texto-suave'] }]}>HOMYA</Text>
                </View>
                <Text style={[s.p, { color: m.falha ? cores['texto-suave'] : cores.texto }]}>{m.texto}</Text>
                {m.falha && m.id === ms[ms.length - 1]?.id ? (
                  <View style={s.duas}>
                    <BotaoSeda titulo="Tentar de novo" contorno enviando={pensando} onPress={tentarDeNovo} />
                    <View style={s.vazio} />
                  </View>
                ) : null}
                {m.propostas?.map(p => (
                  <CartaoProposta
                    key={p.id}
                    p={p}
                    desfazendo={desfazendo.has(p.id)}
                    aoAplicar={() => aplicar(m, p)}
                    aoDesfazer={() => desfazer(m, p)}
                    aoDispensar={() => mudarProposta(m.id, p.id, x => ({ ...x, estado: 'dispensada' }))}
                  />
                ))}
              </View>
            ),
          )
        )}
        {pensando ? (
          <Text style={[s.p, { color: cores['texto-suave'] }]} accessibilityLiveRegion="polite">
            Pensando…
          </Text>
        ) : null}
      </ScrollView>

      {liberado ? (
        <View style={{ paddingHorizontal: ESPACO_SEDA[6], paddingBottom: insets.bottom + MENU_SEDA.altura + ESPACO_SEDA[5], gap: ESPACO_SEDA[3] }}>
          {/* as sugestões: sempre numa linha só, com rolagem para o lado (Gus, 02/11) */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: ESPACO_SEDA[2] }}>
            {botoes.map(t => (
              <Pressable key={t} accessibilityRole="button" onPress={() => enviar(t)} style={[s.chip, { borderColor: cores.borda }]}>
                <Text style={[s.chipTexto, { color: cores.texto }]}>{t}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <CartaoVidro estilo={{ borderRadius: RAIO_SEDA.campo }}>
            <View style={s.campo}>
              <Sparkles color={cores['texto-suave']} size={tam(20)} strokeWidth={2.4} />
              <TextInput
                value={texto}
                onChangeText={setTexto}
                placeholder="Escreva um pedido"
                placeholderTextColor={cores['texto-suave']}
                accessibilityLabel="Pedido para o Homya"
                multiline
                maxLength={MAX_LETRAS + 50}
                onSubmitEditing={() => enviar()}
                style={[s.entrada, { color: cores.texto }]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Enviar"
                accessibilityState={{ disabled: !pode }}
                onPress={() => enviar()}
                style={[s.enviar, { backgroundColor: pode ? cores.acao : cores.barra }]}>
                <ArrowUp color={pode ? cores['acao-texto'] : cores['texto-suave']} size={tam(20)} strokeWidth={2.4} />
              </Pressable>
            </View>
          </CartaoVidro>
          {longo ? <Text style={[s.nota, { color: cores.erro }]}>Pedido longo: até {MAX_LETRAS} letras.</Text> : null}
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  tela: { flex: 1 },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, marginTop: ESPACO_SEDA[4] },
  voltar: { flexDirection: 'row', alignItems: 'center', minHeight: ESPACO_SEDA.toque, marginLeft: -tam(6) },
  voltarTexto: { fontSize: tam(17), fontFamily: FONTE.media },
  botoesTopo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  icone: { width: ESPACO_SEDA.toque, height: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  mini: { fontSize: tam(14), fontFamily: FONTE.regular },
  contexto: { fontSize: tam(12), letterSpacing: tam(1.8), fontFamily: FONTE.regular },
  titulo: { marginTop: ESPACO_SEDA[1], fontSize: tam(30), lineHeight: tam(36), letterSpacing: -tam(1), fontFamily: FONTE.leve },
  p: { fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.regular },
  bolha: { alignSelf: 'flex-end', maxWidth: '85%', borderRadius: RAIO_SEDA.campo, paddingHorizontal: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[3] },
  resposta: { gap: ESPACO_SEDA[3] },
  quem: { flexDirection: 'row', alignItems: 'center', gap: tam(6) },
  quemTexto: { fontSize: tam(12), letterSpacing: tam(1.8), fontFamily: FONTE.regular },
  proposta: { marginTop: 0 },
  propostaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[2] },
  propostaTitulo: { flex: 1, fontSize: tam(16), fontFamily: FONTE.media },
  nota: { marginTop: ESPACO_SEDA[2], fontSize: tam(14), fontFamily: FONTE.regular },
  duas: { flexDirection: 'row', gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[4] },
  vazio: { flex: 1 },
  chip: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center', borderRadius: RAIO_SEDA.pilula, borderWidth: 1, paddingHorizontal: ESPACO_SEDA[4] },
  chipTexto: { fontSize: tam(14), fontFamily: FONTE.media },
  campo: { flexDirection: 'row', alignItems: 'center', gap: tam(10), marginVertical: -tam(6) },
  entrada: { flex: 1, fontSize: LETRA_DO_CAMPO, fontFamily: FONTE.regular, maxHeight: 120, paddingVertical: tam(8) },
  enviar: { width: ESPACO_SEDA.toque, height: ESPACO_SEDA.toque, borderRadius: ESPACO_SEDA.toque / 2, alignItems: 'center', justifyContent: 'center' },
});
