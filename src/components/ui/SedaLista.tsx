/* Peças de lista da Homya Seda (Gus, 04/12/2026, DEC-M-020), nascidas com o Dinheiro e para as próximas telas:
   - SecaoSeda: o título da seção (18 px) com uma ação de texto à direita ("Ordenar", "Ver tudo") e o conteúdo abaixo;
   - LinhaSeda: a linha de valor dentro de um CartaoVidro (ícone de traço, nome, detalhe, valor à direita, › quando abre);
   - DivisorSeda: o fio entre as linhas de um cartão;
   - BarraSeda: a barra fina de progresso (limite do mês, quanto já juntou), na cor do status;
   - FichasSeda: a fileira de fichas numa linha só, que rola para o lado (Gus 02/11), com a ficha escolhida invertida;
   - ChaveSeda: o liga/desliga (no lugar do Switch do sistema);
   - AbasSeda: as abas sublinhadas que trocam o que a tela mostra (Pessoal · Casa · Tudo), o padrão de filtro da Seda (Gus, 04/12/2026:
     "o seletor de bolso do B, grava esse padrão pras outras telas"); rolam para o lado quando não cabem, com o + no fim.
   Cores só de useSeda(); letras da Hanken Grotesk. */
import { useEffect, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChevronRight, Plus, type LucideIcon } from 'lucide-react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA, type CorSeda } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const traco = (t: number) => (2 * 24) / t;

export function SecaoSeda({ titulo, acao, nota, children }: { titulo: string; acao?: { titulo: string; aoTocar: () => void; rotulo?: string }; nota?: string; children: ReactNode }) {
  const { cores } = useSeda();
  return (
    <View>
      <View style={s.cabecalho}>
        <Text style={[s.secao, { color: cores.texto }]} accessibilityRole="header">
          {titulo}
        </Text>
        {acao ? (
          <Pressable accessibilityRole="button" accessibilityLabel={acao.rotulo ?? acao.titulo} onPress={acao.aoTocar} style={s.link} hitSlop={8}>
            <Text style={[s.linkTexto, { color: cores['texto-suave'] }]}>{acao.titulo}</Text>
          </Pressable>
        ) : null}
      </View>
      {nota ? <Text style={[s.nota, { color: cores['texto-suave'] }]}>{nota}</Text> : null}
      {children}
    </View>
  );
}

export function DivisorSeda() {
  const { cores } = useSeda();
  return <View style={[s.divisor, { backgroundColor: cores.linha }]} />;
}

type LinhaSedaProps = {
  icone?: LucideIcon;
  titulo: string;
  detalhe?: string;
  valor?: string;
  /* a cor do valor quando ele diz um status (o que passou do limite, a falta prevista) */
  tomValor?: Extract<CorSeda, 'ok' | 'alerta' | 'erro' | 'texto-suave'>;
  aoTocar?: () => void;
  rotulo?: string;
  /* no lugar do ›: um botão pequeno ("Não é") ou uma chave */
  fim?: ReactNode;
};

export function LinhaSeda({ icone: I, titulo, detalhe, valor, tomValor, aoTocar, rotulo, fim }: LinhaSedaProps) {
  const { cores } = useSeda();
  return (
    <View style={s.linha}>
      <Pressable
        onPress={aoTocar}
        disabled={!aoTocar}
        accessibilityRole={aoTocar ? 'button' : undefined}
        accessibilityLabel={rotulo ?? [titulo, detalhe, valor].filter(Boolean).join(', ')}
        style={({ pressed }) => [s.linhaToque, pressed && { opacity: 0.6 }]}>
        {I ? <I color={cores['texto-suave']} size={tam(20)} strokeWidth={traco(tam(20))} /> : null}
        <View style={s.linhaTexto}>
          <Text style={[s.titulo, { color: cores.texto }]} numberOfLines={2}>
            {titulo}
          </Text>
          {detalhe ? <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{detalhe}</Text> : null}
        </View>
        {valor ? <Text style={[s.valor, { color: cores[tomValor ?? 'texto'] }]}>{valor}</Text> : null}
        {!fim && aoTocar ? <ChevronRight color={cores['texto-suave']} size={tam(18)} strokeWidth={traco(tam(18))} /> : null}
      </Pressable>
      {fim}
    </View>
  );
}

export function BarraSeda({ parte, tom = 'ok', rotulo }: { parte: number; tom?: Extract<CorSeda, 'ok' | 'alerta' | 'erro'>; rotulo?: string }) {
  const { cores } = useSeda();
  const p = Math.max(0, Math.min(1, parte));
  return (
    <View style={[s.barra, { backgroundColor: cores.barra }]} accessibilityRole="progressbar" accessibilityLabel={rotulo} accessibilityValue={{ min: 0, max: 100, now: Math.round(p * 100) }}>
      <View style={[s.barraCheia, { width: `${p * 100}%`, backgroundColor: cores[tom] }]} />
    </View>
  );
}

/* as fichas numa linha só (rolam para o lado); a escolhida fica invertida, como o botão. `mais`: a ficha de criar no fim */
export function FichasSeda<V extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
  mais,
  icones,
  valores,
}: {
  opcoes: [V, string][];
  valor: V | null;
  aoMudar: (v: V) => void;
  rotulo: string;
  mais?: { rotulo: string; aoTocar: () => void };
  icones?: Partial<Record<V, LucideIcon>>;
  valores?: Partial<Record<V, string | undefined>>;
}) {
  const { cores } = useSeda();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={rotulo} contentContainerStyle={s.fichas} style={s.fichasRolagem}>
      {opcoes.map(([v, nome]) => {
        const on = v === valor;
        const I: LucideIcon | undefined = icones?.[v];
        const extra = valores?.[v];
        return (
          <Pressable
            key={v}
            onPress={() => aoMudar(v)}
            accessibilityRole={valor === null ? 'button' : 'tab'}
            accessibilityState={valor === null ? undefined : { selected: on }}
            accessibilityLabel={extra ? `${nome}, ${extra}` : nome}
            style={({ pressed }) => [s.ficha, on ? { backgroundColor: cores.acao, borderColor: cores.acao } : { borderColor: cores.borda, backgroundColor: cores.vidro }, pressed && { opacity: 0.7 }]}>
            {I ? <I color={on ? cores['acao-texto'] : cores['texto-suave']} size={tam(16)} strokeWidth={traco(tam(16))} /> : null}
            <Text style={[s.fichaTexto, { color: on ? cores['acao-texto'] : cores.texto }]}>{nome}</Text>
            {extra ? <Text style={[s.fichaValor, { color: on ? cores['acao-texto'] : cores['texto-suave'] }]}>{extra}</Text> : null}
          </Pressable>
        );
      })}
      {mais ? (
        <Pressable onPress={mais.aoTocar} accessibilityRole="button" accessibilityLabel={mais.rotulo} style={({ pressed }) => [s.ficha, s.fichaMais, { borderColor: cores.borda }, pressed && { opacity: 0.7 }]}>
          <Plus color={cores['texto-suave']} size={tam(16)} strokeWidth={traco(tam(16))} />
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

export function AbasSeda<V extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
  mais,
  acao,
}: {
  opcoes: [V, string][];
  valor: V;
  aoMudar: (v: V) => void;
  rotulo: string;
  mais?: { rotulo: string; aoTocar: () => void };
  /* o texto à direita da fileira ("Bolsos"), que abre a página de cuidar das abas */
  acao?: { titulo: string; aoTocar: () => void; rotulo?: string };
}) {
  const { cores } = useSeda();
  return (
    <View style={[s.abasLinha, { borderBottomColor: cores.linha }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel={rotulo} contentContainerStyle={s.abas} style={s.abasRolagem}>
        {opcoes.map(([v, nome]) => {
          const on = v === valor;
          return (
            <Pressable
              key={v}
              onPress={() => aoMudar(v)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={[s.aba, on && { borderBottomColor: cores.texto }]}>
              <Text style={[s.abaTexto, { color: on ? cores.texto : cores['texto-suave'] }, on && s.abaOn]}>{nome}</Text>
            </Pressable>
          );
        })}
        {mais ? (
          <Pressable onPress={mais.aoTocar} accessibilityRole="button" accessibilityLabel={mais.rotulo} style={s.abaMais}>
            <Plus color={cores['texto-suave']} size={tam(18)} strokeWidth={traco(tam(18))} />
          </Pressable>
        ) : null}
      </ScrollView>
      {acao ? (
        <Pressable accessibilityRole="button" accessibilityLabel={acao.rotulo ?? acao.titulo} onPress={acao.aoTocar} style={s.link}>
          <Text style={[s.linkTexto, { color: cores['texto-suave'] }]}>{acao.titulo}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  abasLinha: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, gap: ESPACO_SEDA[3] },
  abasRolagem: { flex: 1, flexGrow: 1 },
  abas: { gap: ESPACO_SEDA[7] },
  aba: { minHeight: ESPACO_SEDA.toque, minWidth: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -StyleSheet.hairlineWidth },
  abaTexto: { fontSize: tam(16), fontFamily: FONTE.regular },
  abaOn: { fontFamily: FONTE.media },
  abaMais: { minHeight: ESPACO_SEDA.toque, minWidth: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: ESPACO_SEDA.toque },
  secao: { fontSize: tam(18), fontFamily: FONTE.media },
  link: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center' },
  linkTexto: { fontSize: tam(14), fontFamily: FONTE.regular },
  nota: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, marginBottom: ESPACO_SEDA[2] },
  divisor: { height: StyleSheet.hairlineWidth, marginVertical: ESPACO_SEDA[1] },
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  linhaToque: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque, paddingVertical: tam(6) },
  linhaTexto: { flex: 1 },
  titulo: { fontSize: tam(16), fontFamily: FONTE.media },
  detalhe: { fontSize: tam(13), fontFamily: FONTE.regular, marginTop: tam(2) },
  valor: { fontSize: tam(16), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  barra: { height: tam(6), borderRadius: tam(3), overflow: 'hidden' },
  barraCheia: { height: tam(6), borderRadius: tam(3) },
  fichasRolagem: { marginHorizontal: -ESPACO_SEDA[6], flexGrow: 0 },
  fichas: { gap: ESPACO_SEDA[2], paddingHorizontal: ESPACO_SEDA[6] },
  ficha: { minHeight: ESPACO_SEDA.toque, borderRadius: RAIO_SEDA.pilula, borderWidth: 1, paddingHorizontal: tam(14), flexDirection: 'row', alignItems: 'center', gap: tam(6) },
  fichaMais: { paddingHorizontal: tam(12) },
  fichaTexto: { fontSize: tam(15), fontFamily: FONTE.media },
  fichaValor: { fontSize: tam(14), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
});

/* ChaveSeda: o liga/desliga da Seda (Gus, 04/12/2026: o Switch do sistema "destoa de todo o design"). Uma pílula de contorno fino;
   ligada, ela fica invertida como o botão (acao) e a bolinha vai para a direita; desligada, a bolinha em texto-suave à esquerda.
   O toque tem 44 px (hitSlop) e o leitor de tela ouve "chave, ligada". */
export function ChaveSeda({ ligado, aoMudar, rotulo, disabled }: { ligado: boolean; aoMudar: (v: boolean) => void; rotulo: string; disabled?: boolean }) {
  const { cores } = useSeda();
  const x = useSharedValue(ligado ? 1 : 0);
  useEffect(() => {
    x.value = withTiming(ligado ? 1 : 0, { duration: 180 });
  }, [ligado, x]);
  const bolinha = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * (CHAVE.largura - CHAVE.bolinha - 6) }] }));
  return (
    <Pressable
      onPress={() => aoMudar(!ligado)}
      disabled={disabled}
      hitSlop={{ top: tam(8), bottom: tam(8), left: tam(8), right: tam(8) }}
      accessibilityRole="switch"
      accessibilityLabel={rotulo}
      accessibilityState={{ checked: ligado, disabled: !!disabled }}
      style={[sChave.chave, { borderColor: ligado ? cores.acao : cores.borda, backgroundColor: ligado ? cores.acao : cores.barra }, disabled && { opacity: 0.5 }]}>
      <Animated.View style={[sChave.bolinha, { backgroundColor: ligado ? cores['acao-texto'] : cores['texto-suave'] }, bolinha]} />
    </Pressable>
  );
}
const CHAVE = { largura: 50, altura: 30, bolinha: 22 } as const;
const sChave = StyleSheet.create({
  chave: { width: CHAVE.largura, height: CHAVE.altura, borderRadius: CHAVE.altura / 2, borderWidth: 1, justifyContent: 'center', paddingHorizontal: tam(3) },
  bolinha: { width: CHAVE.bolinha, height: CHAVE.bolinha, borderRadius: CHAVE.bolinha / 2 },
});
