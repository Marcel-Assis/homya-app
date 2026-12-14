/* O campo "Anotar item" de Compras: escreve e Enter (ou o +), sem janela; o campo continua aberto para o próximo.
   À esquerda do +, um botão opcional (o código de barras, no mercado). Enquanto digita, os frequentes que batem aparecem
   embaixo com a quantidade de costume ("ov" → Ovos · 30 un); um toque põe na lista (shopChipsHtml do PWA).
   Com `colar`, o campo aceita uma lista colada com várias linhas (a do WhatsApp): o Enter continua pondo na lista, e quem
   chama separa as linhas (linhasColadas em dados/regras/compras.ts). No celular, o campo aceita as linhas; no navegador, que
   juntaria as linhas numa só, o colar com mais de uma linha vai direto para a lista.
   Com `seda` (as telas na Homya Seda, Gus 04/12/2026): o campo de vidro com o + invertido e as sugestões em fichas de contorno.
   Fino como o campo do alto (Gus 14/12/2026, DEC-M-189: "melhor deixar um campo fino na compras mesmo"): a pílula de 48 px, o + à
   esquerda e o botão de pôr só quando há texto. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';

import { Icone, Texto, type CampoRef, EntradaDeTexto } from '@/components/ui';
import { aoDigitar } from '@/components/ui/rolagem';
import { useSeda, useTema } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { LETRA_DO_CAMPO, tam } from '@/tema/escala';

const NATIVO = Platform.OS !== 'web';

export type Sugestao = { id: string; titulo: string; qtd: string | null };
export function CampoAnotar({
  placeholder,
  rotulo,
  aoAnotar,
  extra,
  sugerir,
  colar,
  seda,
}: {
  placeholder: string;
  rotulo: string;
  aoAnotar: (t: string, qtd?: string | null) => void;
  extra?: ReactNode;
  sugerir?: (t: string) => Sugestao[];
  colar?: boolean;
  seda?: boolean;
}) {
  const { cores } = useTema();
  const { cores: cs } = useSeda();
  const campo = useRef<CampoRef>(null);
  const [texto, setTexto] = useState('');
  const [foco, setFoco] = useState(false);
  /* saiu da tela com o foco no campo: o + e o campo da IA voltam */
  useEffect(() => () => aoDigitar(false), []);
  const enviar = () => {
    if (!texto.trim()) return;
    aoAnotar(texto);
    setTexto('');
    campo.current?.focus();
  };
  /* no navegador o campo é de uma linha só: a lista colada vai inteira para quem chama, antes de virar uma linha */
  const ultimo = useRef(aoAnotar);
  ultimo.current = aoAnotar;
  useEffect(() => {
    const el = campo.current as unknown as HTMLElement | null;
    if (NATIVO || !colar || !el?.addEventListener) return;
    const colou = (e: ClipboardEvent) => {
      const t = e.clipboardData?.getData('text') ?? '';
      if (!/\n/.test(t.trim())) return;
      e.preventDefault();
      ultimo.current(t);
    };
    el.addEventListener('paste', colou as EventListener);
    return () => el.removeEventListener('paste', colou as EventListener);
  }, [colar]);
  const sug = texto.trim() && sugerir ? sugerir(texto) : [];
  const pegar = (x: Sugestao) => {
    aoAnotar(x.titulo, x.qtd);
    setTexto('');
    campo.current?.focus();
  };
  if (seda)
    return (
      <View>
        {/* o foco aparece na borda do campo inteiro, no tom do texto suave (3:1), nunca no azul do navegador */}
        <View style={[e.campo, { borderColor: foco ? cs['texto-suave'] : cs.borda, backgroundColor: cs.superficie }]}>
          {/* fino como o campo do alto (Gus 14/12/2026, DEC-M-189): o + à esquerda diz o que o campo faz; o botão de pôr só com texto */}
          <Plus color={cs['texto-suave']} size={tam(20)} strokeWidth={2} />
          <EntradaDeTexto
            ref={campo}
            semContorno
            value={texto}
            onChangeText={setTexto}
            onSubmitEditing={enviar}
            onFocus={() => (setFoco(true), aoDigitar(true))}
            onBlur={() => (setFoco(false), aoDigitar(false))}
            submitBehavior="submit"
            multiline={NATIVO && colar}
            scrollEnabled={false}
            textAlignVertical="center"
            returnKeyType="done"
            placeholder={placeholder}
            placeholderTextColor={cs['texto-suave']}
            accessibilityLabel={rotulo}
            style={[e.entrada, { color: cs.texto }, NATIVO && colar ? e.varias : null]}
          />
          {extra}
          {texto.trim() ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Pôr na lista"
              onPress={enviar}
              style={({ pressed }) => [e.mais, { backgroundColor: cs.acao }, pressed && { opacity: 0.6 }]}>
              <Plus color={cs['acao-texto']} size={tam(22)} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>
        {sug.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityLabel="Sugestões" style={e.sugestoes} contentContainerStyle={e.sugestoesDentro}>
            {sug.map(x => (
              <Pressable
                key={x.id}
                accessibilityRole="button"
                accessibilityLabel={`Pôr ${x.titulo}${x.qtd ? `, ${x.qtd},` : ''} na lista`}
                onPress={() => pegar(x)}
                style={({ pressed }) => [e.ficha, { borderColor: cs.borda }, pressed && { opacity: 0.6 }]}>
                <Plus color={cs['texto-suave']} size={tam(16)} strokeWidth={2} />
                <Text style={[e.fichaTexto, { color: cs.texto }]}>{x.titulo}</Text>
                {x.qtd ? <Text style={[e.fichaTexto, { color: cs['texto-suave'] }]}>{x.qtd}</Text> : null}
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
      </View>
    );
  return (
    <View className="mb-6">
      <View className="min-h-[52px] flex-row items-center gap-1 rounded-full border border-input bg-card pl-5 pr-1">
        <EntradaDeTexto
          ref={campo}
          value={texto}
          onChangeText={setTexto}
          onSubmitEditing={enviar}
          submitBehavior="submit"
          multiline={NATIVO && colar}
          scrollEnabled={false}
          textAlignVertical="center"
          returnKeyType="done"
          placeholder={placeholder}
          placeholderTextColor={cores.exemplo}
          accessibilityLabel={rotulo}
          className={`min-h-[50px] min-w-0 flex-1 font-regular text-campo text-foreground${NATIVO && colar ? ' max-h-40 py-3' : ''}`}
        />
        {extra}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Pôr na lista"
          disabled={!texto.trim()}
          onPress={enviar}
          className="h-11 w-11 items-center justify-center rounded-full bg-primary active:opacity-80 disabled:opacity-40">
          <Icone icone={Plus} cor="primary-foreground" tamanho={22} />
        </Pressable>
      </View>
      {sug.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityLabel="Sugestões" className="-mx-4 mt-3 grow-0" contentContainerClassName="gap-2 px-4">
          {sug.map(x => (
            <Pressable
              key={x.id}
              accessibilityRole="button"
              accessibilityLabel={`Pôr ${x.titulo}${x.qtd ? `, ${x.qtd},` : ''} na lista`}
              onPress={() => pegar(x)}
              className="min-h-toque flex-row items-center gap-1.5 rounded-full border border-border bg-card pl-3 pr-4 active:bg-accent">
              <Icone icone={Plus} tamanho={16} cor="muted-foreground" />
              <Texto estilo="detalhe">{x.titulo}</Texto>
              {x.qtd ? (
                <Texto estilo="detalhe" tom="suave">
                  {x.qtd}
                </Texto>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
    </View>
  );
}

const e = StyleSheet.create({
  campo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 48, borderWidth: 1, borderRadius: RAIO_SEDA.pilula, paddingLeft: ESPACO_SEDA[4], paddingRight: tam(2) },
  entrada: { flex: 1, minWidth: 0, minHeight: 46, fontSize: LETRA_DO_CAMPO, fontFamily: FONTE.regular },
  varias: { maxHeight: 160, paddingVertical: tam(12) },
  mais: { width: 44, height: 44, borderRadius: tam(22), alignItems: 'center', justifyContent: 'center' },
  sugestoes: { flexGrow: 0, marginTop: ESPACO_SEDA[3], marginHorizontal: -ESPACO_SEDA[6] },
  sugestoesDentro: { gap: ESPACO_SEDA[2], paddingHorizontal: ESPACO_SEDA[6] },
  ficha: { flexDirection: 'row', alignItems: 'center', gap: tam(6), minHeight: ESPACO_SEDA.toque, borderWidth: 1, borderRadius: RAIO_SEDA.pilula, paddingLeft: tam(12), paddingRight: tam(16) },
  fichaTexto: { fontSize: tam(15), fontFamily: FONTE.regular },
});
