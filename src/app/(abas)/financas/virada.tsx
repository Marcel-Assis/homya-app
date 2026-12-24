/* Virada do mês (Finanças completa, lote 3, tela c4 aprovada pelo Gus em 12/12/2026). Abre pelo resumo do mês que fechou (dia 1 a 3)
   no alto de Finanças: quanto sobrou, como cada limite fechou (ok ou quanto passou) e os limites sugeridos para o mês novo, sem mudar
   o total (regras/mesFlexivel.ts: quem passou sobe para perto do real e quem sobrou cobre a diferença). "Usar estes limites" grava
   todos de uma vez, com Desfazer; "Ajustar eu mesmo" abre o plano. */
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { nomeNoPlano } from '@/components/dinheiro/Plano';
import { BotaoSeda, CartaoVidro, DivisorSeda, Pilula, SecaoSeda, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useCoach, useDividas } from '@/dados/financas';
import { totalDoMes } from '@/dados/regras/dinheiro';
import { mesLivreCurto, simular } from '@/dados/regras/dividas';
import { limitesSugeridos } from '@/dados/regras/mesFlexivel';
import { comLimite, planoDoMes } from '@/dados/regras/plano';
import { brl, hojeStr, mesChave, nomeMes, somarMeses } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const Mai = (t: string) => `${t[0].toUpperCase()}${t.slice(1)}`;
const semCentavos = (v: number) => brl(v).replace(/,00$/, '');

export default function PaginaVirada() {
  const router = useRouter();
  const aviso = useAviso();
  const { cores } = useSeda();
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const { gravarPlano } = useDinheiro();
  const { dividas } = useDividas();
  const { coach } = useCoach();
  const k = mesChave(),
    hoje = hojeStr(),
    antes = somarMeses(k, -1);
  const plano = dados.planoDinheiro;

  const T = useMemo(() => totalDoMes(d, antes, eu ?? '', hoje, 'tudo', true), [d, antes, eu, hoje]);
  const fechou = useMemo(
    () => planoDoMes(d, plano, antes, eu ?? '', hoje, 'tudo').lims.map(x => ({ c: x.c, nome: nomeNoPlano(x.c), L: x.L, gasto: x.v, passou: Math.round((x.v - x.L) * 100) / 100 })),
    [d, plano, antes, eu, hoje],
  );
  const sugestoes = useMemo(() => limitesSugeridos(fechou), [fechou]);
  const porMes = Number(coach.porMes) || 0;
  const rota = useMemo(() => (dividas.length && porMes ? simular(dividas, porMes, coach.ordem === 'menor' ? 'menor' : 'juros') : null), [dividas, porMes, coach.ordem]);

  const subiu = sugestoes.filter(x => x.para > x.de).map(x => x.nome.toLowerCase()),
    desceu = sugestoes.filter(x => x.para < x.de).map(x => x.nome.toLowerCase());
  const porque = subiu.length
    ? `${Mai(subiu.join(' e '))} mais perto do real${desceu.length ? ` e ${desceu.join(' e ')} cobre a diferença` : ''}. O total do mês não muda.`
    : '';

  const usar = () => {
    let novo = plano;
    for (const x of sugestoes) novo = comLimite(novo, x.c, x.para);
    aviso(`Limites de ${nomeMes(k)} prontos`, { desfazer: gravarPlano(novo) });
    router.navigate('/financas');
  };

  return (
    <Tela titulo="" voltar={['Finanças', '/financas']} aba="financas">
      <View style={s.blocos}>
        <View style={s.topo}>
          <Text style={[s.data, { color: cores['texto-suave'] }]}>{`${+hoje.slice(8)} de ${nomeMes(k)}`}</Text>
          <Text style={[s.titulo, { color: cores.texto }]} accessibilityRole="header">{`${Mai(nomeMes(antes))} fechou`}</Text>
        </View>

        {T.M.renda > 0 ? (
          <CartaoVidro>
            <View style={s.centro}>
              <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{T.sobra >= 0 ? 'Sobrou' : 'Faltou'}</Text>
              <Text style={[s.grande, { color: T.sobra >= 0 ? cores.ok : cores.erro }]}>{semCentavos(Math.abs(T.sobra))}</Text>
              {T.M.guardado > 0 ? <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{`e ${semCentavos(T.M.guardado)} foram guardados`}</Text> : null}
            </View>
          </CartaoVidro>
        ) : null}

        {fechou.length ? (
          <SecaoSeda titulo={`Os limites em ${nomeMes(antes)}`}>
            <CartaoVidro>
              {fechou.map((f, i) => (
                <View key={f.c}>
                  {i ? <DivisorSeda /> : null}
                  <View style={s.linha}>
                    <Text style={[s.nome, { color: cores.texto }]} numberOfLines={1}>
                      {f.nome}
                    </Text>
                    <Text style={[s.de, { color: cores['texto-suave'] }]}>{`${semCentavos(f.gasto)} de ${semCentavos(f.L).replace('R$ ', '')}`}</Text>
                    <Pilula tom={f.passou > 0 ? 'erro' : 'ok'}>{f.passou > 0 ? `+${Math.round(f.passou)}` : 'ok'}</Pilula>
                  </View>
                </View>
              ))}
            </CartaoVidro>
          </SecaoSeda>
        ) : (
          <CartaoVidro>
            <Text style={[s.texto, { color: cores.texto }]}>Sem limites no plano ainda. Com limites, todo começo de mês o Homya mostra como cada um fechou e sugere os novos.</Text>
          </CartaoVidro>
        )}

        {sugestoes.length || rota?.meses != null ? (
          <SecaoSeda titulo={`Para ${nomeMes(k)}`}>
            <CartaoVidro>
              {sugestoes.map((x, i) => (
                <View key={x.c}>
                  {i ? <DivisorSeda /> : null}
                  <View style={s.linha}>
                    <Text style={[s.nome, { color: cores.texto }]} numberOfLines={1}>
                      {x.nome}
                    </Text>
                    <Text style={[s.de, { color: cores['texto-suave'] }]}>{`${semCentavos(x.de)} →`}</Text>
                    <Text style={[s.para, { color: cores.texto }]}>{semCentavos(x.para)}</Text>
                  </View>
                </View>
              ))}
              {rota?.meses != null ? (
                <View>
                  {sugestoes.length ? <DivisorSeda /> : null}
                  <View style={s.linha}>
                    <Text style={[s.nome, { color: cores.texto }]}>Dívidas</Text>
                    <Text style={[s.de, { color: cores['texto-suave'] }]}>segue</Text>
                    <Text style={[s.para, { color: cores.texto }]}>{`livres em ${mesLivreCurto(k, rota.meses + (coach.pausa === k ? 1 : 0))}`}</Text>
                  </View>
                </View>
              ) : null}
            </CartaoVidro>
            {porque ? <Text style={[s.nota, { color: cores['texto-suave'] }]}>{porque}</Text> : null}
            {!sugestoes.length && fechou.length ? <Text style={[s.nota, { color: cores['texto-suave'] }]}>Os limites fecharam bem: dá para seguir com os mesmos.</Text> : null}
          </SecaoSeda>
        ) : null}

        <View style={s.botoes}>
          {sugestoes.length ? <BotaoSeda titulo="Usar estes limites" onPress={usar} /> : null}
          <BotaoSeda titulo={fechou.length ? 'Ajustar eu mesmo' : 'Pôr limites no plano'} contorno={!!sugestoes.length} onPress={() => router.push('/financas')} />
        </View>
      </View>
    </Tela>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[4] },
  topo: { alignItems: 'center', gap: ESPACO_SEDA[2] },
  data: { fontSize: tam(15), fontFamily: FONTE.regular },
  titulo: { fontSize: tam(32), lineHeight: tam(38), fontFamily: FONTE.media, textAlign: 'center' },
  centro: { alignItems: 'center', gap: ESPACO_SEDA[1] },
  rotulo: { fontSize: tam(15), fontFamily: FONTE.regular, textAlign: 'center' },
  grande: { fontSize: tam(44), lineHeight: tam(52), fontFamily: FONTE.media },
  linha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: tam(56) },
  nome: { flex: 1, fontSize: tam(17), fontFamily: FONTE.regular },
  de: { fontSize: tam(15), fontFamily: FONTE.regular },
  para: { fontSize: tam(17), fontFamily: FONTE.media },
  texto: { fontSize: tam(16), lineHeight: tam(23), fontFamily: FONTE.regular },
  nota: { fontSize: tam(14), lineHeight: tam(20), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[3], paddingHorizontal: ESPACO_SEDA[2] },
  botoes: { gap: ESPACO_SEDA[3] },
});
