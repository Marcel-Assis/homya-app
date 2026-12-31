/* O dinheiro da casa como vitrine do Plus (DEC-M-117; desde a DEC-M-253, só com o que o Homya da casa tem): os limites de cada gasto,
   com o que já foi e quanto sobra, os mesmos de Finanças › Quanto dá em cada gasto. Com limites na casa, os números dela; sem nenhum,
   um exemplo marcado como exemplo. As dívidas, os juros e a divisão da renda saíram: são da vida de cada um (Nivo, DEC-M-228). */
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { nomeNoPlano } from '@/components/dinheiro/Plano';
import { CartaoVidro } from '@/components/ui/Seda';
import { BarraSeda, DivisorSeda } from '@/components/ui/SedaLista';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { planoDoMes } from '@/dados/regras/plano';
import { brl, hojeStr, mesChave } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export type LimiteDoGasto = { nome: string; gasto: number; limite: number };
export type ResumoDoDinheiro = { exemplo: boolean; limites: LimiteDoGasto[] };

export const EXEMPLO_DO_DINHEIRO: ResumoDoDinheiro = {
  exemplo: true,
  limites: [
    { nome: 'Mercado', gasto: 620, limite: 900 },
    { nome: 'Contas da casa', gasto: 410, limite: 480 },
    { nome: 'Lazer', gasto: 130, limite: 300 },
  ],
};

/* os limites da casa neste mês, os 3 mais usados primeiro; sem limite nenhum, o exemplo */
export function useResumoDoDinheiro(): ResumoDoDinheiro {
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  return useMemo(() => {
    const { lims } = planoDoMes(d, dados.planoDinheiro, mesChave(), eu ?? '', hojeStr(), 'tudo');
    if (!lims.length) return EXEMPLO_DO_DINHEIRO;
    const limites = [...lims].sort((a, b) => b.v / b.L - a.v / a.L).slice(0, 3);
    return { exemplo: false, limites: limites.map(x => ({ nome: maiuscula(nomeNoPlano(x.c)), gasto: x.v, limite: x.L })) };
  }, [d, dados.planoDinheiro, eu]);
}

const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const semCentavos = (v: number) => brl(v).replace(/,\d\d$/, '');

/* o bloco do alto da página do Plus: os limites e, para quem não tem o Plus, o que fica de fora no Grátis. Entregue à página pelo
   layout das abas (components/eu/blocoDoDinheiro.ts) */
export function BlocoDoDinheiroNoPlus({ atual }: { atual: boolean }) {
  const { cores } = useSeda();
  const r = useResumoDoDinheiro();
  return (
    <View style={s.bloco}>
      <CartaoVidro>
        <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{r.exemplo ? 'EXEMPLO · QUANTO DÁ EM CADA GASTO' : 'QUANTO DÁ EM CADA GASTO'}</Text>
        {r.limites.map((x, i) => {
          const sobra = x.limite - x.gasto;
          return (
            <View key={x.nome}>
              {i ? <DivisorSeda /> : null}
              <View style={s.limite}>
                <View style={s.linha}>
                  <Text style={[s.nome, s.flex, { color: cores.texto }]} numberOfLines={1}>
                    {x.nome}
                  </Text>
                  <Text style={[s.valor, { color: sobra < 0 ? cores.erro : cores.texto }]}>{sobra < 0 ? `passou ${semCentavos(-sobra)}` : `sobram ${semCentavos(sobra)}`}</Text>
                </View>
                <BarraSeda parte={x.limite ? x.gasto / x.limite : 0} tom={sobra < 0 ? 'erro' : sobra < x.limite * 0.2 ? 'alerta' : 'ok'} rotulo={`${x.nome}: ${brl(x.gasto)} de ${brl(x.limite)}`} />
                <Text style={[s.sub, { color: cores['texto-suave'] }]}>{`gastamos ${semCentavos(x.gasto)} de ${semCentavos(x.limite)}`}</Text>
              </View>
            </View>
          );
        })}
      </CartaoVidro>
      {atual ? null : (
        <View style={[s.perda, { backgroundColor: cores['alerta-fundo'], borderColor: cores.alerta }]}>
          <Text style={[s.perdaTexto, { color: cores.texto }]}>
            {r.exemplo
              ? 'No Grátis, vocês anotam as contas e os gastos. O limite de cada gasto, para onde foi o dinheiro e quem deve para quem ficam no Plus.'
              : 'No Grátis, os limites da casa ficam guardados, mas param de avisar quanto ainda dá para gastar.'}
          </Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  bloco: { gap: ESPACO_SEDA[3] },
  flex: { flex: 1 },
  rotulo: { fontFamily: FONTE.media, fontSize: tam(12), letterSpacing: 1.5, marginBottom: ESPACO_SEDA[1] },
  limite: { gap: ESPACO_SEDA[2], paddingVertical: ESPACO_SEDA[3] },
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  nome: { fontFamily: FONTE.media, fontSize: tam(16) },
  valor: { fontFamily: FONTE.semi, fontSize: tam(16) },
  sub: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(19) },
  perda: { borderWidth: 1, borderRadius: 16, paddingHorizontal: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[3] },
  perdaTexto: { fontFamily: FONTE.regular, fontSize: tam(15), lineHeight: tam(21) },
});
