/* Calendário do dinheiro (Finanças completa, lote 3, tela c3 aprovada pelo Gus em 12/12/2026). Quanto do mês ainda resta em cada dia:
   as partes da renda entram no dia em que caem (Sua renda) e as contas saem no vencimento (as suas e, morando junto, a sua parte das
   da casa). O gráfico mostra o saldo do mês dia a dia, o aviso diz o dia que aperta (o saldo fica abaixo de zero antes da próxima
   entrada) e a ideia é pedir para mudar o vencimento para depois do salário. Embaixo, os dias com entrada ou saída. */
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { BotaoSeda, CartaoVidro, DivisorSeda, SecaoSeda } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCalendario } from '@/dados/financas';
import { brl, deYmd, diasNoMes, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA, RAIO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const ALTURA = tam(170);

export default function PaginaCalendario() {
  const router = useRouter();
  const { cores } = useSeda();
  const { k, dias, aperta, temEntrada } = useCalendario();
  const fim = diasNoMes(k),
    mes = nomeMes(k);

  const comMovs = dias.filter(x => x.movs.length);

  const [largura, setLargura] = useState(0);
  const grafico = useMemo(() => {
    if (!largura) return null;
    const vals = dias.map(x => x.saldo);
    const max = Math.max(0, ...vals),
      min = Math.min(0, ...vals);
    const alto = max - min || 1,
      pad = tam(10);
    const x = (i: number) => pad + (i / Math.max(1, dias.length - 1)) * (largura - pad * 2);
    const y = (v: number) => pad + ((max - v) / alto) * (ALTURA - pad * 2);
    return { pontos: dias.map((dd, i) => `${x(i)},${y(dd.saldo)}`).join(' '), zero: y(0), x, y };
  }, [largura, dias]);
  const iAperta = aperta ? dias.findIndex(x => x.dia === aperta.dia) : -1;

  const sub = `Quanto do mês resta em cada dia de ${mes}`;
  if (!temEntrada)
    return (
      <Tela titulo="Calendário do dinheiro" voltar={['Finanças', '/financas']} aba="financas">
        <CartaoVidro>
          <Text style={[s.texto, { color: cores.texto }]}>Diga em que dia a sua renda cai. Aí o calendário mostra, dia a dia, se o dinheiro chega antes das contas.</Text>
          <View style={s.botao}>
            <BotaoSeda titulo="Dizer os dias da renda" onPress={() => router.push('/financas/renda')} />
          </View>
        </CartaoVidro>
      </Tela>
    );

  return (
    <Tela titulo="Calendário do dinheiro" voltar={['Finanças', '/financas']} aba="financas">
      <View style={s.blocos}>
        <Text style={[s.sub, { color: cores['texto-suave'] }]}>{sub}</Text>
        <CartaoVidro>
          <View onLayout={(e: LayoutChangeEvent) => setLargura(e.nativeEvent.layout.width)} accessible accessibilityLabel={`Gráfico do saldo do mês. ${aperta ? `No dia ${+aperta.dia.slice(8)} fica abaixo de zero.` : 'Não fica abaixo de zero.'}`}>
            {grafico ? (
              <Svg width={largura} height={ALTURA}>
                <Line x1={0} x2={largura} y1={grafico.zero} y2={grafico.zero} stroke={cores.erro} strokeWidth={1.5} strokeDasharray="5,5" />
                <Polyline points={grafico.pontos} fill="none" stroke={cores.ok} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
                {iAperta >= 0 ? <Circle cx={grafico.x(iAperta)} cy={grafico.y(dias[iAperta].saldo)} r={tam(6)} fill={cores.alerta} /> : null}
              </Svg>
            ) : (
              <View style={{ height: ALTURA }} />
            )}
          </View>
          <View style={s.eixo}>
            {['dia 1', '10', '20', String(fim)].map(t => (
              <Text key={t} style={[s.pequeno, { color: cores['texto-suave'] }]}>
                {t}
              </Text>
            ))}
          </View>
        </CartaoVidro>

        {aperta ? (
          <View style={[s.aviso, { borderColor: cores.alerta, backgroundColor: cores['superficie-2'] }]}>
            <Text style={[s.texto, { color: cores.texto }]}>
              <Text style={{ color: cores.alerta, fontFamily: FONTE.media }}>{`Dia ${+aperta.dia.slice(8)} aperta. `}</Text>
              {aperta.conta && aperta.antesDe
                ? `${aperta.conta.nome} (${brl(-aperta.conta.v)}) vence ${aperta.antesDe.dias === 1 ? '1 dia' : `${aperta.antesDe.dias} dias`} antes do dia ${+aperta.antesDe.dia.slice(8)}, quando cai ${aperta.antesDe.nome}. Faltam ${brl(-aperta.saldo)} até lá.`
                : `Daqui em diante sai mais do que entra neste mês: faltam ${brl(-aperta.saldo)}.`}
            </Text>
          </View>
        ) : (
          <Text style={[s.texto, { color: cores['texto-suave'] }]}>{`Em ${mes}, o dinheiro chega antes das contas em todos os dias.`}</Text>
        )}

        {aperta?.conta && aperta.antesDe ? (
          <CartaoVidro>
            <Text style={[s.titulo, { color: cores.texto }]}>Ideia</Text>
            <Text style={[s.texto, { color: cores.texto }]}>
              {`Peça para mudar o vencimento de ${aperta.conta.nome} para o dia ${+aperta.antesDe.dia.slice(8)} ou depois. Muitas empresas mudam de graça, pelo app ou pelo site.`}
            </Text>
          </CartaoVidro>
        ) : null}

        <SecaoSeda titulo={`${mes[0].toUpperCase()}${mes.slice(1)}, dia a dia`}>
          <CartaoVidro>
            {comMovs.flatMap((x, i) =>
              x.movs.map((m, j) => (
                <View key={`${x.dia}-${j}`}>
                  {i || j ? <DivisorSeda /> : null}
                  <View style={s.linha}>
                    <View style={s.dia}>
                      {j === 0 ? (
                        <>
                          <Text style={[s.diaNum, { color: cores.texto }]}>{+x.dia.slice(8)}</Text>
                          <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>{SEMANA[deYmd(x.dia).getDay()]}</Text>
                        </>
                      ) : null}
                    </View>
                    <Text style={[s.nome, { color: cores.texto }]} numberOfLines={1}>
                      {m.nome}
                    </Text>
                    <Text style={[s.valor, { color: m.v > 0 ? cores.ok : cores.erro }]}>{`${m.v > 0 ? '+' : '−'} ${brl(Math.abs(m.v))}`}</Text>
                  </View>
                </View>
              )),
            )}
          </CartaoVidro>
        </SecaoSeda>
      </View>
    </Tela>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[6] },
  sub: { fontSize: tam(15), fontFamily: FONTE.regular, marginTop: -ESPACO_SEDA[4] },
  eixo: { flexDirection: 'row', justifyContent: 'space-between', marginTop: ESPACO_SEDA[2] },
  pequeno: { fontSize: tam(13), fontFamily: FONTE.regular },
  aviso: { borderWidth: 1, borderRadius: RAIO_SEDA.cartao, padding: ESPACO_SEDA[5] },
  texto: { fontSize: tam(16), lineHeight: tam(23), fontFamily: FONTE.regular },
  titulo: { fontSize: tam(17), fontFamily: FONTE.media, marginBottom: ESPACO_SEDA[2] },
  botao: { marginTop: ESPACO_SEDA[5] },
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[4], paddingVertical: ESPACO_SEDA[3], minHeight: tam(56) },
  dia: { width: tam(36), alignItems: 'center' },
  diaNum: { fontSize: tam(18), fontFamily: FONTE.media },
  nome: { flex: 1, fontSize: tam(17), fontFamily: FONTE.regular },
  valor: { fontSize: tam(17), fontFamily: FONTE.media },
});
