/* As peças das folhas de começar (Montar e Pôr em dia, Gus 25/12/2026): a linha com a caixinha de marcar à direita (e, nas contas, o
   valor que se troca ali mesmo), a fileira de pílulas de um toque (sempre numa linha só, rolando para o lado) e os botões pequenos
   das linhas do Pôr em dia. Cores só pelos tokens da Seda; toque com 44 px; campo com letra de 17 px. */
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Check } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* a caixinha à direita (marcada: cheia, com o ✓) */
export function Caixinha({ marcada }: { marcada: boolean }) {
  const { cores } = useSeda();
  return (
    <View style={[s.caixa, marcada ? { backgroundColor: cores.acao, borderColor: cores.acao } : { borderColor: cores['texto-suave'] }]}>
      {marcada ? <Check size={tam(16)} color={cores['acao-texto']} strokeWidth={2.5} /> : null}
    </View>
  );
}

/* a linha que se marca: o toque no nome marca e desmarca; o detalhe pode abrir uma escolha (os dias da tarefa); o valor é um campo */
export function LinhaMarcar({
  titulo,
  detalhe,
  marcada,
  aoMarcar,
  aoDetalhe,
  valor,
  aoValor,
  erro,
  embaixo,
}: {
  titulo: string;
  detalhe?: string;
  marcada: boolean;
  aoMarcar: () => void;
  aoDetalhe?: () => void;
  valor?: string;
  aoValor?: (v: string) => void;
  erro?: string | null;
  embaixo?: ReactNode;
}) {
  const { cores } = useSeda();
  const apagada = !marcada;
  return (
    <View style={[s.linha, { borderTopColor: cores.linha }]}>
      <View style={s.linhaTopo}>
        <Pressable style={s.nome} onPress={aoMarcar} accessibilityRole="checkbox" accessibilityState={{ checked: marcada }} accessibilityLabel={detalhe ? `${titulo}, ${detalhe}` : titulo}>
          <Text style={[s.titulo, { color: apagada ? cores['texto-suave'] : cores.texto }]}>{titulo}</Text>
          {detalhe && !aoDetalhe ? <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{detalhe}</Text> : null}
        </Pressable>
        {aoValor ? (
          <View style={[s.valor, { borderColor: erro ? cores.erro : cores.borda }]}>
            <Text style={[s.valorRs, { color: cores['texto-suave'] }]}>R$</Text>
            <TextInput
              value={valor}
              onChangeText={aoValor}
              keyboardType="decimal-pad"
              placeholder="valor"
              placeholderTextColor={cores['texto-suave']}
              accessibilityLabel={`Valor de ${titulo}`}
              style={[s.valorCampo, { color: apagada ? cores['texto-suave'] : cores.texto }]}
            />
          </View>
        ) : null}
        <Pressable onPress={aoMarcar} hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked: marcada }} accessibilityLabel={marcada ? `Tirar ${titulo}` : `Pôr ${titulo}`} style={s.toqueCaixa}>
          <Caixinha marcada={marcada} />
        </Pressable>
      </View>
      {detalhe && aoDetalhe ? (
        <Pressable onPress={aoDetalhe} accessibilityRole="button" accessibilityLabel={`Trocar quando: ${detalhe}`} style={s.detalheToque}>
          <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{`${detalhe} ›`}</Text>
        </Pressable>
      ) : null}
      {erro ? <Text style={[s.erro, { color: cores.erro }]}>{erro}</Text> : null}
      {embaixo}
    </View>
  );
}

/* a fileira de pílulas de um toque, numa linha só; marcadas ficam cheias */
export function Pilulas({ rotulo, opcoes, marcadas, aoTocar }: { rotulo: string; opcoes: [string, string][]; marcadas: string[]; aoTocar: (v: string) => void }) {
  const { cores } = useSeda();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={rotulo} contentContainerStyle={s.pilulas} style={s.pilulasRolagem} keyboardShouldPersistTaps="handled">
      {opcoes.map(([v, nome]) => {
        const on = marcadas.includes(v);
        return (
          <Pressable
            key={v}
            onPress={() => aoTocar(v)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={({ pressed }) => [s.pilula, on ? { backgroundColor: cores.acao, borderColor: cores.acao } : { borderColor: cores.borda, backgroundColor: cores.vidro }, pressed && { opacity: 0.7 }]}>
            <Text style={[s.pilulaTexto, { color: on ? cores['acao-texto'] : cores.texto }]}>{nome}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/* os botões pequenos embaixo de uma linha do Pôr em dia ("Paguei", "Não paguei"…); o principal vem cheio */
export function Acoes({ acoes }: { acoes: { titulo: string; aoTocar: () => void; principal?: boolean; rotulo?: string }[] }) {
  const { cores } = useSeda();
  return (
    <View style={s.acoes}>
      {acoes.map(a => (
        <Pressable
          key={a.titulo}
          onPress={a.aoTocar}
          accessibilityRole="button"
          accessibilityLabel={a.rotulo ?? a.titulo}
          style={({ pressed }) => [s.acao, a.principal ? { backgroundColor: cores.acao, borderColor: cores.acao } : { borderColor: cores.borda }, pressed && { opacity: 0.7 }]}>
          <Text style={[s.acaoTexto, { color: a.principal ? cores['acao-texto'] : cores.texto }]}>{a.titulo}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/* o rótulo pequeno de um grupo ("CONTAS · R$ 2.190 POR MÊS") e a frase de baixo do título */
export function Grupo({ children }: { children: string }) {
  const { cores } = useSeda();
  return <Text style={[s.grupo, { color: cores['texto-suave'] }]}>{children.toUpperCase()}</Text>;
}
export function Nota({ children }: { children: string }) {
  const { cores } = useSeda();
  return <Text style={[s.nota, { color: cores['texto-suave'] }]}>{children}</Text>;
}
/* o cartão que junta as linhas */
export function Caixa({ children }: { children: ReactNode }) {
  const { cores } = useSeda();
  return <View style={[s.cartao, { backgroundColor: cores.superficie, borderColor: cores.borda }]}>{children}</View>;
}
/* o link sublinhado ("Pular", "Colar as linhas", "Limpar a lista toda") */
export function Link({ titulo, aoTocar, rotulo }: { titulo: string; aoTocar: () => void; rotulo?: string }) {
  const { cores } = useSeda();
  return (
    <Pressable onPress={aoTocar} accessibilityRole="button" accessibilityLabel={rotulo ?? titulo} style={s.link}>
      <Text style={[s.linkTexto, { color: cores.texto, textDecorationColor: cores['texto-suave'] }]}>{titulo}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  cartao: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 22, overflow: 'hidden', marginBottom: ESPACO_SEDA[3] },
  linha: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[2] },
  linhaTopo: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 44 },
  nome: { flex: 1, minHeight: 44, justifyContent: 'center' },
  titulo: { fontFamily: FONTE.media, fontSize: tam(16) },
  detalhe: { fontFamily: FONTE.regular, fontSize: tam(13), marginTop: 2 },
  detalheToque: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' },
  valor: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 999, paddingHorizontal: ESPACO_SEDA[3], minHeight: 40 },
  valorRs: { fontFamily: FONTE.regular, fontSize: tam(14), marginRight: 4 },
  valorCampo: { fontFamily: FONTE.media, fontSize: 17, minWidth: 64, maxWidth: 96, paddingVertical: 6 },
  toqueCaixa: { minWidth: 44, minHeight: 44, alignItems: 'flex-end', justifyContent: 'center' },
  caixa: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  erro: { fontFamily: FONTE.regular, fontSize: tam(13), marginTop: 2 },
  pilulasRolagem: { flexGrow: 0, marginBottom: ESPACO_SEDA[3] },
  pilulas: { gap: ESPACO_SEDA[2], paddingRight: ESPACO_SEDA[4] },
  pilula: { minHeight: 44, borderWidth: 1, borderRadius: 999, paddingHorizontal: ESPACO_SEDA[4], justifyContent: 'center' },
  pilulaTexto: { fontFamily: FONTE.media, fontSize: tam(15) },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[2] },
  acao: { minHeight: 44, borderWidth: 1, borderRadius: 999, paddingHorizontal: ESPACO_SEDA[4], justifyContent: 'center' },
  acaoTexto: { fontFamily: FONTE.media, fontSize: tam(15) },
  grupo: { fontFamily: FONTE.media, fontSize: tam(12), letterSpacing: 1, marginTop: ESPACO_SEDA[4], marginBottom: ESPACO_SEDA[2], marginLeft: ESPACO_SEDA[1] },
  nota: { fontFamily: FONTE.regular, fontSize: tam(15), marginBottom: ESPACO_SEDA[3] },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'center', paddingHorizontal: ESPACO_SEDA[2] },
  linkTexto: { fontFamily: FONTE.media, fontSize: tam(16), textDecorationLine: 'underline' },
});
