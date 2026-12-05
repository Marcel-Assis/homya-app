/* As peças da prévia do Plus (o resultado de verdade, com os nomes e sem borrar; Gus 05/12/2026, DEC-M-036):
   o número grande, as barras, a divisão da semana e o acerto. Usadas no CartaoDoResultado de cada aba e na PreviaDaCasa da tela do Plus. */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight } from 'lucide-react-native';

import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA, type CorSeda } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const traco = (t: number) => (2 * 24) / t;
/* as cores das fatias e das pessoas, na ordem: as das categorias da Seda (a cor só onde diz alguma coisa) */
export const CORES_DA_PREVIA: CorSeda[] = ['cat-casa', 'cat-compras', 'cat-limpeza', 'cat-servicos'];

/* o número grande da prévia ("Dezembro custou" / R$ 3.812,40) */
export function PreviaNumero({ rotulo, valor, nota }: { rotulo: string; valor: string; nota?: string }) {
  const { cores } = useSeda();
  return (
    <View>
      <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{rotulo}</Text>
      <Text style={[s.numero, { color: cores.texto }]}>{valor}</Text>
      {nota ? <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{nota}</Text> : null}
    </View>
  );
}

/* uma barra por linha (a categoria, o mercado, o hábito), na cor de cada uma */
export function PreviaBarras({ linhas, rotulo }: { linhas: { nome: string; valor: string; parte: number; cor: CorSeda; destaque?: string }[]; rotulo?: string }) {
  const { cores } = useSeda();
  return (
    <View style={s.barras}>
      {rotulo ? <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{rotulo}</Text> : null}
      {linhas.map(l => (
        <View key={l.nome} accessibilityLabel={`${l.nome}: ${l.valor}`}>
          <View style={s.barraLinha}>
            <Text style={[s.barraNome, { color: cores.texto }]} numberOfLines={1}>
              {l.nome}
            </Text>
            {l.destaque ? <Text style={[s.destaque, { color: cores.ok, backgroundColor: cores['ok-fundo'] }]}>{l.destaque}</Text> : null}
            <Text style={[s.barraValor, { color: cores.texto }]}>{l.valor}</Text>
          </View>
          <View style={[s.trilho, { backgroundColor: cores.barra }]}>
            <View style={[s.cheio, { width: `${Math.max(3, Math.min(100, l.parte * 100))}%`, backgroundColor: cores[l.cor] }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

/* a divisão de um todo numa barra só (a semana da casa por morador), com a legenda embaixo */
export function PreviaDivisao({ linhas, rotulo }: { linhas: { nome: string; parte: number; cor: CorSeda; detalhe: string }[]; rotulo?: string }) {
  const { cores } = useSeda();
  return (
    <View style={s.barras}>
      {rotulo ? <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{rotulo}</Text> : null}
      <View style={[s.divisao, { backgroundColor: cores.barra }]}>
        {linhas.map(l => (
          <View key={l.nome} style={{ flex: Math.max(0.02, l.parte), backgroundColor: cores[l.cor] }} />
        ))}
      </View>
      {linhas.map(l => (
        <View key={l.nome} style={s.legenda} accessibilityLabel={`${l.nome}: ${Math.round(l.parte * 100)}%, ${l.detalhe}`}>
          <View style={[s.ponto, { backgroundColor: cores[l.cor] }]} />
          <Text style={[s.barraNome, { color: cores.texto }]}>{l.nome}</Text>
          <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{l.detalhe}</Text>
          <Text style={[s.barraValor, { color: cores.texto }]}>{`${Math.round(l.parte * 100)}%`}</Text>
        </View>
      ))}
    </View>
  );
}

/* quem deve para quem: as iniciais dos dois, a seta e o valor */
export function PreviaAcerto({ de, para, valor, frase }: { de: string; para: string; valor: string; frase: string }) {
  const { cores } = useSeda();
  const bolinha = (nome: string, n: 1 | 2) => (
    <View style={[s.morador, { backgroundColor: cores[n === 1 ? 'morador-1' : 'morador-2'] }]}>
      <Text style={[s.moradorTexto, { color: cores[n === 1 ? 'morador-1-texto' : 'morador-2-texto'] }]}>{nome.slice(0, 1).toUpperCase()}</Text>
    </View>
  );
  return (
    <View style={[s.acerto, { borderColor: cores.linha }]} accessibilityLabel={`${frase}: ${valor}`}>
      {bolinha(de, 1)}
      <ArrowRight color={cores['texto-suave']} size={tam(16)} strokeWidth={traco(tam(16))} />
      {bolinha(para, 2)}
      <Text style={[s.acertoFrase, { color: cores.texto }]}>{frase}</Text>
      <Text style={[s.acertoValor, { color: cores.texto }]}>{valor}</Text>
    </View>
  );
}
/* o preço de cada item desde a última vez: o nome, o antes › o agora e a pílula (subiu em alerta, baixou em ok) */
export function PreviaVariacoes({ linhas, rotulo, aoTocar }: { linhas: { chave: string; nome: string; antes: string; agora: string; pct: number }[]; rotulo?: string; aoTocar?: (chave: string) => void }) {
  const { cores } = useSeda();
  return (
    <View style={s.barras}>
      {rotulo ? <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{rotulo}</Text> : null}
      {linhas.map(l => {
        const sobe = l.pct > 0;
        const pct = sobe ? `+${l.pct}%` : `−${Math.abs(l.pct)}%`;
        return (
          <Pressable
            key={l.chave}
            disabled={!aoTocar}
            onPress={() => aoTocar?.(l.chave)}
            accessibilityRole={aoTocar ? 'button' : undefined}
            accessibilityLabel={`${l.nome}: ${sobe ? 'subiu' : 'baixou'} ${Math.abs(l.pct)}%, de ${l.antes} para ${l.agora}`}
            style={({ pressed }) => [s.variacao, pressed && { opacity: 0.6 }]}>
            <View style={s.variacaoTexto}>
              <Text style={[s.barraNome, { color: cores.texto }]} numberOfLines={1}>
                {l.nome}
              </Text>
              <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{`${l.antes} › ${l.agora}`}</Text>
            </View>
            <Text style={[s.destaque, { color: cores[sobe ? 'alerta' : 'ok'], backgroundColor: cores[sobe ? 'alerta-fundo' : 'ok-fundo'] }]}>{pct}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  variacao: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 44 },
  variacaoTexto: { flex: 1, gap: tam(2) },
  pequeno: { fontSize: tam(13), fontFamily: FONTE.regular },
  numero: { fontSize: tam(36), lineHeight: tam(42), letterSpacing: -tam(1), fontFamily: FONTE.leve, fontVariant: ['tabular-nums'] },
  barras: { gap: ESPACO_SEDA[3] },
  barraLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginBottom: tam(6) },
  barraNome: { flex: 1, fontSize: tam(15), fontFamily: FONTE.media },
  barraValor: { fontSize: tam(15), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'] },
  destaque: { fontSize: tam(12), fontFamily: FONTE.semi, borderRadius: RAIO_SEDA.pilula, overflow: 'hidden', paddingHorizontal: tam(8), paddingVertical: tam(2) },
  trilho: { height: tam(8), borderRadius: tam(4), overflow: 'hidden' },
  cheio: { height: tam(8), borderRadius: tam(4) },
  divisao: { flexDirection: 'row', height: tam(14), borderRadius: tam(7), overflow: 'hidden', gap: 2 },
  legenda: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  ponto: { width: tam(10), height: tam(10), borderRadius: tam(5) },
  acerto: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], borderTopWidth: StyleSheet.hairlineWidth, paddingTop: ESPACO_SEDA[4] },
  morador: { width: tam(32), height: tam(32), borderRadius: tam(16), alignItems: 'center', justifyContent: 'center' },
  moradorTexto: { fontSize: tam(14), fontFamily: FONTE.semi },
  acertoFrase: { flex: 1, fontSize: tam(15), fontFamily: FONTE.media },
  acertoValor: { fontSize: tam(18), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
});
