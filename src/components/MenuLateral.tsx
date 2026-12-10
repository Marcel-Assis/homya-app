/* O menu da lateral, no computador (Gus 10/12/2026: "faça o homya.app para desktop"; ver src/tema/largura.ts). No lugar do menu
   de vidro de baixo e dos botões flutuantes: no alto o "homya.", o Criar (o +, botão invertido) e a Mya; depois as 5 abas, com o
   Hoje primeiro (no celular ele fica no meio por causa do polegar; numa lista de cima para baixo, o começo é o alto). Embaixo, os
   atalhos do teclado: N abre o Criar e / abre a Mya (fora de um campo de texto).
   O mouse em cima de uma linha acende o fundo dela, como em todo menu de computador. */
import { useEffect, useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type PressableStateCallbackType } from 'react-native';
import { Plus, type LucideIcon } from 'lucide-react-native';

import { Mya } from '@/components/ui/mya';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { LARGURA_DO_MENU_LATERAL } from '@/tema/largura';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export type AbaLateral = { id: string; nome: string; icone: LucideIcon };

/* o Pressable da web também diz quando o mouse está em cima */
type Estado = PressableStateCallbackType & { hovered?: boolean };

/* a tecla vale fora de um campo de texto e sem Ctrl/Cmd/Alt (para não roubar o Ctrl+N do navegador) */
export function teclaDeAtalho(e: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; target?: unknown }): 'criar' | 'mya' | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const alvo = e.target as { tagName?: string; isContentEditable?: boolean } | null;
  const tag = alvo?.tagName?.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || alvo?.isContentEditable) return null;
  if (e.key === 'n' || e.key === 'N') return 'criar';
  if (e.key === '/') return 'mya';
  return null;
}

export function MenuLateral({
  abas,
  ativa,
  novas,
  aoTocar,
  aoCriar,
  aoMya,
}: {
  abas: AbaLateral[];
  ativa: string;
  novas?: ReadonlySet<string>;
  aoTocar: (id: string) => void;
  aoCriar?: () => void;
  aoMya: () => void;
}) {
  const { cores, modo } = useSeda();
  /* os atalhos do teclado leem sempre a ação de agora (a seção do Criar muda com a aba) */
  const acoes = useRef({ aoCriar, aoMya });
  acoes.current = { aoCriar, aoMya };
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const aoTeclar = (e: KeyboardEvent) => {
      const qual = teclaDeAtalho(e);
      const fn = qual === 'criar' ? acoes.current.aoCriar : qual === 'mya' ? acoes.current.aoMya : undefined;
      if (!fn) return;
      e.preventDefault();
      fn();
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, []);
  const fundoDaLinha = (on: boolean, { hovered, pressed }: Estado) => (on ? (modo === 'claro' ? cores['superficie-2'] : cores.superficie) : pressed || hovered ? (modo === 'claro' ? cores['superficie-2'] : cores.superficie) : 'transparent');
  return (
    <View style={[s.menu, { backgroundColor: cores['vidro-menu'], borderRightColor: cores.borda }]}>
      <Text style={[s.marca, { color: cores.texto }]} accessibilityRole="header" accessibilityLabel="Homya">
        homya<Text style={{ color: cores.marca }}>.</Text>
      </Text>
      <View style={s.botoes}>
        {aoCriar ? (
          <Pressable
            onPress={aoCriar}
            accessibilityRole="button"
            accessibilityLabel="Criar (atalho N)"
            style={({ pressed }) => [s.criar, { backgroundColor: cores.acao, opacity: pressed ? 0.85 : 1 }]}>
            <Plus color={cores['acao-texto']} size={tam(20)} strokeWidth={2.4} />
            <Text style={[s.criarTexto, { color: cores['acao-texto'] }]}>Criar</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={aoMya}
          accessibilityRole="button"
          accessibilityLabel="Falar com a Mya (atalho /)"
          style={(e: Estado) => [s.linha, { backgroundColor: fundoDaLinha(false, e), borderColor: cores.borda, borderWidth: 1 }]}>
          <View style={s.myaLugar} pointerEvents="none">
            <Mya tamanho={tam(44)} />
          </View>
          <Text style={[s.nome, { color: cores.texto }]}>Falar com a Mya</Text>
        </Pressable>
      </View>
      <View style={s.abas} accessibilityRole="tablist">
        {abas.map(a => {
          const on = a.id === ativa;
          const nova = !!novas?.has(a.id) && !on;
          const I = a.icone;
          return (
            <Pressable
              key={a.id}
              onPress={() => aoTocar(a.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={nova ? `${a.nome} (novidade)` : a.nome}
              style={(e: Estado) => [s.linha, { backgroundColor: fundoDaLinha(on, e) }]}>
              <View style={s.icone}>
                <I color={on ? cores.texto : cores['texto-suave']} size={tam(22)} strokeWidth={2} />
              </View>
              <Text style={[s.nome, { color: on ? cores.texto : cores['texto-suave'] }, on && s.nomeOn]}>{a.nome}</Text>
              {nova ? <View style={[s.novidade, { backgroundColor: cores.marca }]} /> : null}
            </Pressable>
          );
        })}
      </View>
      <View style={s.fim}>
        <Text style={[s.atalhos, { color: cores['texto-suave'] }]}>
          Atalhos: <Text style={s.tecla}>N</Text> cria · <Text style={s.tecla}>/</Text> fala com a Mya
        </Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  menu: { width: LARGURA_DO_MENU_LATERAL, height: '100%', borderRightWidth: StyleSheet.hairlineWidth, paddingHorizontal: ESPACO_SEDA[4], paddingTop: ESPACO_SEDA[7], paddingBottom: ESPACO_SEDA[6] },
  marca: { fontSize: tam(24), fontFamily: FONTE.forte, letterSpacing: -tam(0.5), paddingHorizontal: ESPACO_SEDA[3], marginBottom: ESPACO_SEDA[7] },
  botoes: { gap: ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[7] },
  criar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: ESPACO_SEDA[2], minHeight: 48, borderRadius: RAIO_SEDA.pilula },
  criarTexto: { fontSize: tam(16), fontFamily: FONTE.semi },
  abas: { gap: ESPACO_SEDA[1] },
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 48, paddingHorizontal: ESPACO_SEDA[3], borderRadius: RAIO_SEDA.pilula },
  icone: { width: tam(28), alignItems: 'center' },
  myaLugar: { width: tam(28), height: tam(28), alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  nome: { flex: 1, fontSize: tam(16), fontFamily: FONTE.regular },
  nomeOn: { fontFamily: FONTE.semi },
  novidade: { width: tam(8), height: tam(8), borderRadius: tam(4) },
  fim: { marginTop: 'auto', paddingHorizontal: ESPACO_SEDA[3] },
  atalhos: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular },
  tecla: { fontFamily: FONTE.semi },
});
