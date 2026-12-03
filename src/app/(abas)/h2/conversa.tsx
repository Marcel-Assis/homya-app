/* Homya 2 › Conversa (Gus, 03/12): o chat com a IA do Homya, dentro do app. A IA lê o seu contexto (rotina, hábitos, metas, o dia),
   tira dúvidas e propõe mudanças; nada muda sem você tocar em "Aplicar", e o que foi aplicado tem "Desfazer". Mensagens curtas,
   com limite por mês. A conversa fica só neste aparelho. Os blocos são os mesmos da IA conectada (homya-mcp, rota /chat). */
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowUp, Check, Trash2, Undo2 } from 'lucide-react-native';

import { Orbe } from '@/components/h2/Orbe';
import { CartaoH2 } from '@/components/h2/Tela';
import { Botao, Icone, Texto, useAviso } from '@/components/ui';
import {
  MAX_LETRAS, aplicarNoServidor, apagarConversaLocal, guardarConversaLocal, lerConversaLocal, mensagemDaPessoa, perguntar,
  type MensagemChat, type PropostaNaConversa,
} from '@/dados/chatH2';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import { useTema } from '@/tema/TemaProvider';

const SUGESTOES = ['Como eu crio o hábito de ler?', 'Organize o meu dia', 'Onde estou falhando?', 'Ponha leite na lista'];
const SEM_VOLTA = new Set(['concluir_tarefa']);

function CartaoProposta({ p, aoAplicar, aoDispensar, aoDesfazer }: { p: PropostaNaConversa; aoAplicar: () => void; aoDispensar: () => void; aoDesfazer: () => void }) {
  return (
    <CartaoH2 className="mt-2 gap-3">
      <Texto className="font-semi">{p.resumo}</Texto>
      {p.estado === 'aberta' || p.estado === 'aplicando' || p.estado === 'falhou' ? (
        <>
          {p.estado === 'falhou' && p.nota ? <Texto estilo="detalhe" tom="atrasado">{p.nota}</Texto> : null}
          {SEM_VOLTA.has(p.bloco) ? <Texto estilo="detalhe" tom="suave">Isto não tem desfazer por aqui.</Texto> : null}
          <View className="flex-row gap-2">
            <Botao titulo="Aplicar" pequeno enviando={p.estado === 'aplicando'} onPress={aoAplicar} className="flex-1" />
            <Botao titulo="Agora não" tipo="contorno" pequeno disabled={p.estado === 'aplicando'} onPress={aoDispensar} className="flex-1" />
          </View>
        </>
      ) : p.estado === 'aplicada' ? (
        <View className="flex-row items-center gap-2">
          <Icone icone={Check} cor="success" tamanho={16} />
          <Texto estilo="detalhe" tom="suave" className="flex-1">{p.nota || 'Feito.'}</Texto>
          {p.desfazer ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Desfazer: ${p.resumo}`} onPress={aoDesfazer} className="min-h-toque flex-row items-center gap-1.5 px-2">
              <Icone icone={Undo2} cor="destaque" tamanho={16} fino />
              <Texto estilo="detalhe" tom="destaque" className="font-semi">Desfazer</Texto>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <Texto estilo="detalhe" tom="suave">{p.estado === 'desfeita' ? 'Desfeito.' : 'Deixado de lado.'}</Texto>
      )}
    </CartaoH2>
  );
}

export default function ConversaH2() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { cores } = useTema();
  const aviso = useAviso();
  const { eu, casaId, recarregar } = useDados();
  const { criar } = useHabitos();
  const [ms, setMs] = useState<MensagemChat[]>([]);
  const [texto, setTexto] = useState('');
  const [pensando, setPensando] = useState(false);
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  /* o desfazer do hábito é uma função da fila: fica só na memória desta tela */
  const desfazerHabito = useRef(new Map<string, () => void>());

  useEffect(() => {
    if (eu) lerConversaLocal(eu).then(setMs);
  }, [eu]);
  const mudar = (f: (x: MensagemChat[]) => MensagemChat[]) =>
    setMs(atual => {
      const nova = f(atual);
      if (eu) guardarConversaLocal(eu, nova);
      return nova;
    });

  const enviar = async (t = texto) => {
    const limpo = t.trim();
    if (!limpo || pensando || limpo.length > MAX_LETRAS) return;
    const minha = mensagemDaPessoa(limpo);
    const conversa = [...ms, minha];
    mudar(() => conversa);
    setTexto('');
    setPensando(true);
    const resposta = await perguntar(conversa, casaId ?? null);
    setPensando(false);
    mudar(x => [...x, resposta]);
  };

  const mudarProposta = (mid: string, pid: string, f: (p: PropostaNaConversa) => PropostaNaConversa) =>
    mudar(x => x.map(m => (m.id !== mid ? m : { ...m, propostas: m.propostas?.map(p => (p.id === pid ? f(p) : p)) })));

  const aplicar = async (m: MensagemChat, p: PropostaNaConversa) => {
    if (p.bloco === 'criar_habito') {
      const a = p.args as { titulo: string; vezes: number; periodo: 'day' | 'week'; hora: string | null };
      const r = criar({ kind: 'habit', title: a.titulo, target: a.vezes, period: a.periodo, private: true }, { nome: a.titulo, hora: a.hora });
      if (!r.g) return mudarProposta(m.id, p.id, x => ({ ...x, estado: 'falhou', nota: 'Não deu para criar o hábito agora.' }));
      desfazerHabito.current.set(p.id, r.desfazer);
      return mudarProposta(m.id, p.id, x => ({ ...x, estado: 'aplicada', nota: 'Hábito criado.', desfazer: { bloco: 'criar_habito', args: {} } }));
    }
    mudarProposta(m.id, p.id, x => ({ ...x, estado: 'aplicando' }));
    const r = await aplicarNoServidor(p.bloco, p.args, casaId ?? null);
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
    if (!p.desfazer) return;
    const r = await aplicarNoServidor(p.desfazer.bloco, p.desfazer.args, casaId ?? null);
    if (!r.ok) return aviso(r.texto || 'Não deu para desfazer agora.');
    mudarProposta(m.id, p.id, x => ({ ...x, estado: 'desfeita', desfazer: null }));
    recarregar();
  };

  const limpar = () => {
    if (eu) apagarConversaLocal(eu);
    setMs([]);
    desfazerHabito.current.clear();
  };

  const longo = texto.length > MAX_LETRAS;
  return (
    <KeyboardAvoidingView className="flex-1 bg-background" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ paddingTop: insets.top + 8 }} className="border-b border-border">
        <View className="mx-auto w-full max-w-[640px] flex-row items-center gap-2 px-3 pb-2">
          <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => (router.canGoBack() ? router.back() : router.navigate('/h2'))} className="min-h-toque min-w-toque items-center justify-center">
            <Icone icone={ArrowLeft} cor="foreground" tamanho={22} fino />
          </Pressable>
          <Orbe tamanho={32} estado={pensando ? 'processando' : 'disponivel'} />
          <View className="flex-1">
            <Texto className="font-semi" accessibilityRole="header">Homya</Texto>
            <Texto estilo="detalhe" tom="suave">{pensando ? 'Pensando…' : 'Propõe; você decide'}</Texto>
          </View>
          {ms.length ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Apagar a conversa deste aparelho" onPress={limpar} className="min-h-toque min-w-toque items-center justify-center">
              <Icone icone={Trash2} cor="muted-foreground" tamanho={20} fino />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView ref={rolagem} className="flex-1" onContentSizeChange={() => rolagem.current?.scrollToEnd({ animated: true })} keyboardShouldPersistTaps="handled">
        <View className="mx-auto w-full max-w-[640px] gap-4 px-5 py-6">
          {!ms.length ? (
            <View className="items-center gap-3 pt-10">
              <Orbe tamanho={120} />
              <Texto estilo="titulo" className="mt-4 text-center">Pergunte ou peça</Texto>
              <Texto tom="suave" className="text-center">
                Eu conheço a sua rotina, os hábitos, as metas e o seu dia. Posso tirar dúvidas, sugerir ajustes e preparar mudanças. Nada muda sem você aplicar.
              </Texto>
            </View>
          ) : (
            ms.map(m =>
              m.papel === 'pessoa' ? (
                <View key={m.id} className="max-w-[85%] self-end rounded-lg rounded-br-sm bg-secondary px-4 py-3">
                  <Texto className="text-secondary-foreground">{m.texto}</Texto>
                </View>
              ) : (
                <View key={m.id} className="max-w-[92%] self-start">
                  <Texto>{m.texto}</Texto>
                  {m.propostas?.map(p => (
                    <CartaoProposta key={p.id} p={p} aoAplicar={() => aplicar(m, p)} aoDesfazer={() => desfazer(m, p)}
                      aoDispensar={() => mudarProposta(m.id, p.id, x => ({ ...x, estado: 'dispensada' }))} />
                  ))}
                </View>
              ),
            )
          )}
          {pensando ? <Texto tom="suave" accessibilityLiveRegion="polite">Pensando…</Texto> : null}
        </View>
      </ScrollView>

      <View style={{ paddingBottom: insets.bottom + 8 }} className="border-t border-border bg-background">
        {/* as sugestões: sempre numa linha só, com rolagem para o lado (Gus, 02/11) */}
        {!ms.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-5 pt-3" keyboardShouldPersistTaps="handled">
            {SUGESTOES.map(s => (
              <Pressable key={s} accessibilityRole="button" accessibilityLabel={s} onPress={() => enviar(s)} className="min-h-toque justify-center rounded-full border border-border bg-card px-4">
                <Texto estilo="detalhe">{s}</Texto>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        <View className="mx-auto w-full max-w-[640px] flex-row items-end gap-2 px-5 pt-3">
          <TextInput
            value={texto}
            onChangeText={setTexto}
            placeholder="Escreva para o Homya"
            placeholderTextColor={cores.exemplo}
            accessibilityLabel="Mensagem para o Homya"
            multiline
            maxLength={MAX_LETRAS + 50}
            onSubmitEditing={() => enviar()}
            className="max-h-32 min-h-toque flex-1 rounded-lg border border-border bg-card px-4 py-3 text-[17px] text-foreground"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar"
            accessibilityState={{ disabled: !texto.trim() || pensando || longo }}
            onPress={() => enviar()}
            className={texto.trim() && !pensando && !longo ? 'h-12 w-12 items-center justify-center rounded-full bg-primary' : 'h-12 w-12 items-center justify-center rounded-full bg-muted'}>
            <Icone icone={ArrowUp} cor={texto.trim() && !pensando && !longo ? 'primary-foreground' : 'muted-foreground'} tamanho={22} />
          </Pressable>
        </View>
        {longo ? <Texto estilo="detalhe" tom="atrasado" className="mx-auto mt-1 w-full max-w-[640px] px-6">Mensagem longa: até {MAX_LETRAS} letras.</Texto> : null}
      </View>
    </KeyboardAvoidingView>
  );
}
