/* A prévia do Plus no fim de cada aba (estratégia do Plus, Gus 05/12/2026): no Grátis, o que o Plus mostra, com os dados de verdade da
   casa e os nomes de cada um (Gus 07:49Z: "não precisa borrar nada, algo mais visual"). A aba monta o desenho com as peças daqui
   (PreviaNumero, PreviaBarras, PreviaDivisao, PreviaAcerto); o cartão põe em volta o título, o que se perde sem o Plus, o preço por
   pessoa e o botão. "Agora não" esconde o cartão daquela aba por 30 dias, neste aparelho. Fora do Grátis, nada. */
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Check, Clock } from 'lucide-react-native';

import { JanelaPlanos } from '@/components/eu/Planos';
import { useTravas } from '@/components/eu/Plus';
import { BotaoSeda, CartaoVidro } from '@/components/ui/Seda';
import { PLAN_TRIAL } from '@/dados/regras/planos';
import { cartaoEscondido, DIAS_SEM_O_CARTAO, precoEnquadrado, RISCO_ZERO, textoDoCartao, type AbaDoResultado } from '@/dados/regras/resultadoPlus';
import { hojeStr, nomeMes, somarDias, somarMeses } from '@/lib/datas';
import { gravar, ler } from '@/lib/guardado';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA, type CorSeda } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const traco = (t: number) => (2 * 24) / t;
/* as cores das fatias e das pessoas, na ordem: as das categorias da Seda (a cor só onde diz alguma coisa) */
export const CORES_DA_PREVIA: CorSeda[] = ['cat-casa', 'cat-compras', 'cat-limpeza', 'cat-servicos'];

export function CartaoDoResultado({ aba, mes, moradores, children }: { aba: AbaDoResultado; mes: string; moradores: number; children: ReactNode }) {
  const { gratis } = useTravas();
  const { cores } = useSeda();
  const [aberta, setAberta] = useState(false);
  const chave = `homya-plus-cartao-${aba}`;
  const hoje = hojeStr();
  const [ate, setAte] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    ler<string | null>(chave, null).then(setAte);
  }, [chave]);
  if (!gratis || ate === undefined || cartaoEscondido(ate, hoje)) return null;
  const t = textoDoCartao(aba, nomeMes(mes), nomeMes(somarMeses(mes, 1)));
  const agoraNao = () => {
    const v = somarDias(hoje, DIAS_SEM_O_CARTAO);
    setAte(v);
    gravar(chave, v);
  };
  return (
    <CartaoVidro>
      <Text style={[s.rotulo, { color: cores.marca }]}>{t.rotulo}</Text>
      <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">
        {t.titulo}
      </Text>
      <View style={s.previa}>{children}</View>
      <View style={[s.perda, { backgroundColor: cores['alerta-fundo'] }]}>
        <Clock color={cores.alerta} size={tam(16)} strokeWidth={traco(tam(16))} />
        <Text style={[s.perdaTexto, { color: cores.texto }]}>{t.perda}</Text>
      </View>
      <View style={s.extras}>
        {t.extras.map(x => (
          <View key={x} style={s.extra}>
            <Check color={cores.ok} size={tam(16)} strokeWidth={traco(tam(16))} />
            <Text style={[s.extraTexto, { color: cores.texto }]}>{x}</Text>
          </View>
        ))}
      </View>
      <View style={s.botao}>
        <BotaoSeda titulo={`Experimentar ${PLAN_TRIAL} dias grátis`} onPress={() => setAberta(true)} />
      </View>
      <Text style={[s.preco, { color: cores['texto-suave'] }]}>{`${RISCO_ZERO} Depois, ${precoEnquadrado(moradores)}`}</Text>
      <Pressable accessibilityRole="button" onPress={agoraNao} style={({ pressed }) => [s.agoraNao, pressed && { opacity: 0.6 }]}>
        <Text style={[s.agoraNaoTexto, { color: cores['texto-suave'] }]}>Agora não</Text>
      </Pressable>
      <JanelaPlanos aberta={aberta} motivo={t.motivo} aoFechar={() => setAberta(false)} />
    </CartaoVidro>
  );
}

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
export function PreviaDivisao({ linhas }: { linhas: { nome: string; parte: number; cor: CorSeda; detalhe: string }[] }) {
  const { cores } = useSeda();
  return (
    <View style={s.barras}>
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

const s = StyleSheet.create({
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.4), fontFamily: FONTE.semi },
  titulo: { fontSize: tam(26), lineHeight: tam(32), letterSpacing: -tam(0.6), fontFamily: FONTE.leve, marginTop: ESPACO_SEDA[2] },
  previa: { gap: ESPACO_SEDA[5], marginTop: ESPACO_SEDA[5] },
  perda: { flexDirection: 'row', gap: ESPACO_SEDA[2], alignItems: 'flex-start', borderRadius: tam(12), padding: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[5] },
  perdaTexto: { flex: 1, fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.media },
  extras: { gap: ESPACO_SEDA[2], marginTop: ESPACO_SEDA[4] },
  extra: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  extraTexto: { flex: 1, fontSize: tam(15), fontFamily: FONTE.regular },
  botao: { marginTop: ESPACO_SEDA[5] },
  preco: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.regular, textAlign: 'center', marginTop: ESPACO_SEDA[3] },
  agoraNao: { minHeight: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center' },
  agoraNaoTexto: { fontSize: tam(14), fontFamily: FONTE.media },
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
