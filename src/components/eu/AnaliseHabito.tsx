/* A análise da página do hábito (Gus, 10/12/2026, DEC-M-063; prints em project-files/metricas-paginas/v1): três cartões que
   respondem "como você está", "o que a gente percebeu" e "o que fazer nesta semana", em linguagem simples. As contas ficam em
   regras/habitos/analise.ts (sem IA). A sugestão vem da IA de domingo quando ela escreveu uma para este hábito (semana com IA,
   DEC-M-054, sem gastar pedido); antes disso, a ideia pelas regras. Tudo é do Plus: a página põe isto dentro da TravaDaAnalise. */
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Barras, Segmentado } from '@/components/ui';
import { CartaoVidro } from '@/components/ui/Seda';
import { useDados } from '@/dados/dados';
import { desempenho, FAIXAS, perfDe, type Ctx, type Faixa, type Habito } from '@/dados/regras/habitos';
import { comoEsta, descobertas, diasAteDescobrir, ideiaDaSemana, type Descoberta, type Trecho } from '@/dados/regras/habitos/analise';
import { hojeStr } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* a sugestão da IA para este hábito, da última semana escrita (texto.habitos: [{ nome, sugestao }]) */
export function useSugestaoDaIA(g: Habito): string | null {
  const { dados } = useDados();
  const ult = [...(dados.semanasIA ?? [])].sort((a, b) => String(b.semana).localeCompare(String(a.semana)))[0];
  const hs = (ult?.texto as { habitos?: { nome?: unknown; sugestao?: unknown }[] } | null | undefined)?.habitos;
  if (!Array.isArray(hs)) return null;
  const chave = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const h = hs.find(x => typeof x?.nome === 'string' && chave(x.nome) === chave(g.title));
  return h && typeof h.sugestao === 'string' && h.sugestao.trim() ? h.sugestao.trim() : null;
}

export function AnaliseHabito({ g, c }: { g: Habito; c: Ctx }) {
  const { cores } = useSeda();
  const frase = comoEsta(g, c);
  const ds = descobertas(g, c);
  const ia = useSugestaoDaIA(g);
  const ideia = ia ?? ideiaDaSemana(ds);
  const faltam = diasAteDescobrir(g, c);
  if (!frase && !ds.length && !faltam) return null;
  return (
    <View>
      {frase ? (
        <CartaoVidro estilo={s.cartao}>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>COMO VOCÊ ESTÁ</Text>
          <Frase trechos={frase} />
          <Grafico g={g} c={c} />
        </CartaoVidro>
      ) : null}
      <CartaoVidro estilo={s.cartao}>
        <Text style={[s.rotulo, { color: cores.marca }]}>O QUE A GENTE PERCEBEU</Text>
        {ds.length ? (
          ds.map((d, i) => <LinhaDescoberta key={d.id} d={d} primeira={i === 0} />)
        ) : (
          <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>
            {faltam > 0
              ? `Faltam ${faltam} ${faltam === 1 ? 'dia' : 'dias'} de registro para as primeiras descobertas. Continue anotando.`
              : 'Por enquanto nada fora do normal: o seu ritmo está parecido todos os dias.'}
          </Text>
        )}
      </CartaoVidro>
      {ideia ? (
        <CartaoVidro estilo={s.cartao}>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{ia ? 'SUGESTÃO DA MYA PARA ESTA SEMANA' : 'UMA IDEIA PARA ESTA SEMANA'}</Text>
          <Text style={[s.frase, { color: cores.texto }]}>{ideia}</Text>
        </CartaoVidro>
      ) : null}
    </View>
  );
}

function Frase({ trechos }: { trechos: Trecho[] }) {
  const { cores } = useSeda();
  return (
    <Text style={[s.frase, { color: cores.texto }]}>
      {trechos.map((t, i) => (
        <Text key={i} style={[t.forte ? { fontFamily: FONTE.semi } : null, t.tom ? { color: t.tom === 'bom' ? cores.ok : cores.alerta } : null]}>
          {t.t}
        </Text>
      ))}
    </Text>
  );
}

export function LinhaDescoberta({ d, primeira }: { d: Pick<Descoberta, 'titulo' | 'detalhe' | 'tom'>; primeira?: boolean }) {
  const { cores } = useSeda();
  const cor = d.tom === 'bom' ? cores.ok : d.tom === 'atencao' ? cores.alerta : cores['cat-compras'];
  return (
    <View style={[s.linha, !primeira && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: cores.linha }]} accessible accessibilityLabel={`${d.titulo}. ${d.detalhe}`}>
      <View style={[s.faixa, { backgroundColor: cor }]} />
      <View style={{ flex: 1 }}>
        <Text style={[s.titulo, { color: cores.texto }]}>{d.titulo}</Text>
        <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{d.detalhe}</Text>
      </View>
    </View>
  );
}

/* o gráfico do período (8 semanas, 7 dias ou 6 meses): o mesmo do Desempenho, agora dentro do "Como você está" */
function Grafico({ g, c }: { g: Habito; c: Ctx }) {
  const [faixa, setFaixa] = useState<Faixa | undefined>(undefined);
  const o = perfDe(g, c);
  const D = o ? desempenho(o, faixa ?? (o.faixas?.includes('w') ? 'w' : undefined), hojeStr()) : null;
  if (!o || !D) return null;
  return (
    <View style={{ marginTop: ESPACO_SEDA[3] }}>
      {D.faixas.length > 1 ? (
        <View style={{ marginBottom: ESPACO_SEDA[3] }}>
          <Segmentado rotulo="Período do gráfico" opcoes={D.faixas.map(f => [f, FAIXAS[f]] as [Faixa, string])} valor={D.faixa} aoMudar={setFaixa} />
        </View>
      ) : null}
      <Barras key={D.faixa} itens={D.barras} media={D.media} alvo={D.alvo || undefined} rotulo={o.rotulo || 'Por período'} />
    </View>
  );
}

const s = StyleSheet.create({
  cartao: { marginBottom: tam(14) },
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.4), fontFamily: FONTE.semi },
  frase: { fontSize: tam(17), lineHeight: tam(24), fontFamily: FONTE.media, marginTop: ESPACO_SEDA[2] },
  linha: { flexDirection: 'row', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[3] },
  faixa: { width: 4, borderRadius: RAIO_SEDA.cartao, alignSelf: 'stretch' },
  titulo: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.media },
  detalhe: { fontSize: tam(13), lineHeight: tam(18), fontFamily: FONTE.media, marginTop: 2 },
});
