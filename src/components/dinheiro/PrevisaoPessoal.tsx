import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { AbasSeda, CalendarioDia, Campo, CartaoVidro, DivisorSeda, JanelaSeda, LinhaRecolhida } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useFontes } from '@/dados/financas';
import { lerValor } from '@/dados/regras/compras';
import { movimentosPessoais, preverSaldo } from '@/dados/regras/previsaoPessoal';
import { brl, curto, hojeStr, nomeMes, somarDias } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';

type Resultado = ReturnType<typeof preverSaldo>;
const valor = (n: number) => (n < 0 ? '−' + brl(-n) : brl(n));
const data = (dia: string) => curto(dia) + '/' + dia.slice(0, 4);

function Grafico({ r }: { r: Resultado }) {
  const { cores } = useSeda();
  const [largura, medir] = useState(0);
  const altura = tam(128),
    margem = tam(8);
  const max = Math.max(...r.dias.map((d) => d.saldo));
  const x = (i: number) => margem + (i * (largura - 2 * margem)) / Math.max(1, r.dias.length - 1);
  const y = (v: number) => margem + ((max - v) * (altura - 2 * margem)) / (max - r.menor || 1);
  const pontos = r.dias.flatMap((d, i) => [x(i) + ',' + y(d.minimo), x(i) + ',' + y(d.saldo)]).join(' ');
  return (
    <View
      onLayout={(e) => medir(e.nativeEvent.layout.width)}
      accessible
      accessibilityLabel={`Previsão de saldo. Mínimo de ${valor(r.menor)} em ${data(r.diaMenor)}.`}
    >
      {largura > 0 && (
        <Svg width={largura} height={altura}>
          {r.menor < 0 && max >= 0 && <Line x1={0} x2={largura} y1={y(0)} y2={y(0)} stroke={cores.erro} strokeDasharray="5,5" />}
          <Polyline points={pontos} fill="none" stroke={r.menor < 0 ? cores.alerta : cores.ok} strokeWidth={2.5} strokeLinejoin="round" />
          <Circle cx={x(r.dias.findIndex((d) => d.dia === r.diaMenor))} cy={y(r.menor)} r={tam(5)} fill={r.menor < 0 ? cores.erro : cores.alerta} />
        </Svg>
      )}
      <View style={s.linha}>
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>Hoje</Text>
        <Text style={[s.nota, { color: cores['texto-suave'] }]}>{curto(r.dias[r.dias.length - 1].dia)}</Text>
      </View>
    </View>
  );
}

function Linha({ titulo, v }: { titulo: string; v: number }) {
  const { cores } = useSeda();
  return (
    <View style={s.linha}>
      <Text style={[s.txt, s.flex, { color: cores.texto }]}>{titulo}</Text>
      <Text style={[s.txt, { color: v < 0 ? cores.erro : cores.texto }]}>{valor(v)}</Text>
    </View>
  );
}

function Mes({ grupo, ate }: { grupo: Resultado['meses'][number]; ate?: string }) {
  const [aberto, mudar] = useState(false);
  const { cores } = useSeda();

  return (
    <View>
      <LinhaRecolhida
        titulo={nomeMes(grupo.mes) + (ate ? ' até ' + curto(ate) : '') + ' · ' + valor(grupo.saldo)}
        aberta={aberto}
        aoTocar={() => mudar(!aberto)}
      />
      {aberto &&
        (grupo.itens.length ? (
          grupo.itens.map((m, i) => <Linha key={i} titulo={curto(m.dia) + ' · ' + m.nome} v={m.v} />)
        ) : (
          <Text style={[s.nota, { color: cores['texto-suave'] }]}>Nenhum movimento previsto.</Text>
        ))}
    </View>
  );
}

function Previsao({ hoje, eu, saldo, mudar }: { hoje: string; eu: string; saldo: string; mudar: (v: string) => void }) {
  const { cores } = useSeda();
  const d = useDadosDinheiro();
  const { fontes, implicitas } = useFontes();
  const [prazo, escolher] = useState('30');
  const [dia, escolherDia] = useState(somarDias(hoje, 30));
  const fim = prazo === 'data' ? dia : somarDias(hoje, Number(prazo));
  const valido = fim > hoje && fim <= somarDias(hoje, 365);
  const inicial = /^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$|^-?\d+\.\d{1,2}$/.test(saldo.trim()) ? lerValor(saldo.trim().replace(/^-/, '')) : null;
  const banco = inicial == null || !Number.isFinite(inicial) ? null : saldo.trim().startsWith('-') ? -inicial : inicial;
  const previsao = useMemo(
    () => (valido ? movimentosPessoais(d, eu, implicitas ? [] : fontes, hoje, fim) : null),
    [d, eu, implicitas, fontes, hoje, fim, valido],
  );
  const r = useMemo(() => (banco !== null && previsao ? preverSaldo(hoje, fim, banco, previsao.movs) : null), [banco, previsao, hoje, fim]);
  const nota = [s.nota, { color: cores['texto-suave'] }];
  return (
    <View style={s.grupo}>
      <Text style={nota}>Pessoal · Suas contas e a sua parte da casa, a partir de hoje.</Text>
      <AbasSeda
        rotulo="Prazo da previsão"
        opcoes={[
          ['7', '7 dias'],
          ['30', '30 dias'],
          ['90', '90 dias'],
          ['data', 'Outra data'],
        ]}
        valor={prazo}
        aoMudar={escolher}
      />
      {prazo === 'data' && <CalendarioDia hoje={hoje} valor={dia} aoEscolher={escolherDia} />}
      {!valido && <Text style={[s.nota, { color: cores.erro }]}>Escolha uma data entre amanhã e {data(somarDias(hoje, 365))}.</Text>}
      <Campo
        rotulo="Saldo de hoje (R$)"
        value={saldo}
        onChangeText={mudar}
        keyboardType="numbers-and-punctuation"
        maxLength={18}
        placeholder="0,00"
        erro={saldo && banco === null ? 'Digite o saldo em reais, por exemplo 1.200,50.' : null}
        dica="Só para esta simulação. O saldo já deve incluir o que recebeu e pagou hoje."
      />
      {r && previsao && (
        <>
          <CartaoVidro>
            <Text style={nota}>Saldo previsto em {data(fim)}</Text>
            <Text accessibilityLiveRegion="polite" style={[s.numero, { color: r.saldo < 0 ? cores.erro : cores.texto }]}>
              {valor(r.saldo)}
            </Text>
            <Text style={[s.nota, { color: r.menor < 0 ? cores.erro : cores.alerta }]}>
              Menor saldo de {valor(r.menor)} em {curto(r.diaMenor)}
            </Text>
            <Grafico r={r} />
            <DivisorSeda />
            <Linha titulo="Entradas previstas" v={r.entradas} />
            <Linha titulo="Saídas previstas" v={-r.gastos} />
            <DivisorSeda />
            <Linha titulo="Resultado do período" v={r.resultado} />
          </CartaoVidro>
          {previsao.semValor > 0 && (
            <Text style={[s.nota, { color: cores.alerta }]}>Previsão parcial. Contas sem valor ou cotação ficaram fora do cálculo.</Text>
          )}
          {previsao.estimativa && <Text style={nota}>Algumas saídas usam valores estimados.</Text>}
          {!r.entradas && <Text style={[s.nota, { color: cores.alerta }]}>Nenhuma entrada com data neste período. Confira os dias em Sua renda.</Text>}
          <Text style={[s.txt, { color: cores.texto }]}>Como fica mês a mês</Text>
          <CartaoVidro>
            {r.meses.map((grupo, i) => (
              <Mes key={grupo.mes} grupo={grupo} ate={i === r.meses.length - 1 ? fim : undefined} />
            ))}
          </CartaoVidro>
          <Text style={nota}>
            Entram apenas rendas fixas com dia definido. Receitas variáveis e extras sem data ficam de fora. Contas atrasadas entram hoje. No mesmo dia, as
            contas vêm antes da renda. Confira os gastos ainda não cadastrados.
          </Text>
        </>
      )}
    </View>
  );
}

export function JanelaPrevisao({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { eu } = useDados();
  const [saldo, mudar] = useState('');
  return (
    <JanelaSeda aberta={aberta} titulo="Quanto vai sobrar?" aoFechar={aoFechar}>
      {aberta && eu && <Previsao hoje={hojeStr()} eu={eu} saldo={saldo} mudar={mudar} />}
    </JanelaSeda>
  );
}
const s = StyleSheet.create({
  grupo: { gap: ESPACO_SEDA[4] },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: ESPACO_SEDA[2],
    paddingVertical: ESPACO_SEDA[2],
    flexWrap: 'wrap',
  },
  flex: { flexGrow: 1, flexShrink: 1 },

  nota: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(20) },
  numero: { fontFamily: FONTE.media, fontSize: tam(32) },
  txt: { fontFamily: FONTE.media, fontSize: tam(16) },
});
