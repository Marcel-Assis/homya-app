/* Aconteceu um imprevisto (Finanças completa, lote 3, tela c2 aprovada pelo Gus em 12/12/2026). A pessoa diz o que foi e quanto, e o
   Homya mostra de onde tirar, na ordem que menos dói (regras/mesFlexivel.ts): cortar os limites dos desejos deste mês, usar a reserva,
   pausar o extra da dívida só neste mês. Cada saída tem uma chave (começam ligadas só até cobrir). "Ajustar o mês" anota o gasto e
   faz o que ficou ligado, com um Desfazer só para tudo. */
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';

import { useGuardar } from '@/components/dinheiro/Guardar';
import { nomeNoPlano } from '@/components/dinheiro/Plano';
import { BotaoSeda, Campo, CartaoVidro, ChaveSeda, DivisorSeda, SecaoSeda, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro, useDinheiro } from '@/dados/dinheiro';
import { useCoach, useDividas } from '@/dados/financas';
import { ehReserva } from '@/dados/regras/caminho';
import { podeLancar } from '@/dados/regras/guardar';
import { lerValor } from '@/dados/regras/compras';
import { nomeDoMesLivre, simular, somaDasMinimas } from '@/dados/regras/dividas';
import { coberto, deOndeTirar, ligadasAteCobrir, usoAoLigar } from '@/dados/regras/mesFlexivel';
import { comLimite, parteDoTipo, planoDoMes } from '@/dados/regras/plano';
import { brl, hojeStr, mesChave } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export default function PaginaImprevisto() {
  const router = useRouter();
  const aviso = useAviso();
  const { cores } = useSeda();
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const { anotarGasto, gravarPlano, lancar } = useDinheiro();
  const { lista, prog } = useGuardar('tudo');
  const { dividas } = useDividas();
  const { coach, mudarCoach } = useCoach();
  const k = mesChave(),
    hoje = hojeStr();

  const [oQue, setOQue] = useState('');
  const [quanto, setQuanto] = useState('');
  const [erro, setErro] = useState<{ oQue?: string; quanto?: string }>({});
  const valor = quanto.trim() ? lerValor(quanto) || 0 : 0;

  /* de onde dá para tirar: remanejar das áreas com limite (os desejos primeiro; as essenciais depois, apertando o mês), a reserva e o
     extra da dívida (se não está pausado); o imprevisto maior que tudo o que dá para remanejar começa pela reserva */
  const plano = dados.planoDinheiro;
  const limites = useMemo(
    () => planoDoMes(d, plano, k, eu ?? '', hoje, 'tudo').lims.map(x => ({ c: x.c, nome: nomeNoPlano(x.c), L: x.L, gasto: x.v, essencial: parteDoTipo(plano, x.c) === 'n' })),
    [d, plano, k, eu, hoje],
  );
  /* só a reserva em que a pessoa pode lançar (o banco recusa o Tirei de quem não põe nela: goal_can_add) */
  const reserva = lista.find(g => g.kind === 'save' && ehReserva(g.title) && podeLancar(g, eu ?? '', dados.membros)) ?? null;
  const naReserva = reserva ? prog(reserva).tem : 0;
  const pausado = coach.pausa === k;
  const porMes = Number(coach.porMes) || 0;
  const extra = !pausado && dividas.length ? Math.max(0, Math.floor(porMes - somaDasMinimas(dividas))) : 0;
  const cortes = useMemo(() => deOndeTirar({ valor, limites, reserva: reserva ? { tem: naReserva } : null, extraDivida: extra, brl }), [valor, limites, reserva, naReserva, extra]);

  /* as chaves: começam ligadas até cobrir; mudar o valor recomeça (a pessoa liga e desliga o que quiser) */
  const [mexeu, setMexeu] = useState<{ valor: number; usado: Record<string, number> } | null>(null);
  const usado = mexeu && mexeu.valor === valor ? mexeu.usado : ligadasAteCobrir(cortes, valor);
  const total = coberto(usado);
  const ligar = (id: string, v: boolean) => {
    const c = cortes.find(x => x.id === id)!;
    const resto = Object.fromEntries(Object.entries(usado).filter(([x]) => x !== id));
    setMexeu({ valor, usado: v ? { ...resto, [id]: usoAoLigar(c, valor - coberto(resto)) } : resto });
  };

  /* o que muda: a data de ficar livre das dívidas (pausa = 1 mês depois) e quanto fica na reserva */
  const rota = useMemo(() => (dividas.length && porMes ? simular(dividas, porMes, coach.ordem === 'menor' ? 'menor' : 'juros') : null), [dividas, porMes, coach.ordem]);
  const frases: string[] = [];
  if (usado.pausa && rota?.meses != null) frases.push(`Sair das dívidas passa de ${nomeDoMesLivre(k, rota.meses)} para ${nomeDoMesLivre(k, rota.meses + 1)}.`);
  if (usado.reserva) frases.push(`Ficam ${brl(Math.max(0, naReserva - usado.reserva))} na reserva. Volte a guardar quando der.`);

  const ajustar = () => {
    const e: typeof erro = {};
    if (!oQue.trim()) e.oQue = 'Diga o que foi';
    if (!(valor > 0)) e.quanto = 'Escreva quanto foi';
    if (e.oQue || e.quanto) return setErro(e);
    const desfazer: (() => void)[] = [];
    desfazer.push(anotarGasto({ title: oQue.trim(), amount: valor, category: 'Outros', day: hoje, private: false }));
    let novo = plano;
    for (const c of cortes) if (c.tipo === 'limite' && usado[c.id] && c.c && c.novo != null) novo = comLimite(novo, c.c, c.novo + c.v - usado[c.id]);
    if (novo !== plano) desfazer.push(gravarPlano(novo));
    if (reserva && usado.reserva) desfazer.push(lancar(reserva, -usado.reserva, hoje));
    if (usado.pausa) desfazer.push(mudarCoach({ pausa: k }));
    aviso(total >= valor ? 'Mês ajustado' : `Mês ajustado: faltou cobrir ${brl(valor - total)}`, { desfazer: () => [...desfazer].reverse().forEach(f => f()) });
    router.navigate('/financas');
  };

  return (
    <Tela titulo="Aconteceu um imprevisto" voltar={['Finanças', '/financas']} aba="financas">
      <View style={s.blocos}>
        <View style={s.campos}>
          <View style={s.oQue}>
            <Campo rotulo="O que foi" value={oQue} onChangeText={v => (setOQue(v), setErro({}))} placeholder="Conserto do carro" maxLength={60} erro={erro.oQue} />
          </View>
          <View style={s.quanto}>
            <Campo rotulo="Quanto (R$)" value={quanto} onChangeText={v => (setQuanto(v), setErro({}))} mascara="decimal" placeholder="0,00" erro={erro.quanto} />
          </View>
        </View>

        {valor > 0 ? (
          cortes.length ? (
            <SecaoSeda titulo="De onde tirar">
              <CartaoVidro>
                {cortes.map((c, i) => {
                  const v = usado[c.id] ?? c.v,
                    L = (c.novo ?? 0) + c.v;
                  const detalhe =
                    c.tipo === 'reserva'
                      ? usado[c.id]
                        ? `ficam ${brl(Math.max(0, naReserva - v))} dos ${brl(naReserva)}`
                        : `tem ${brl(naReserva)} guardados`
                      : c.tipo === 'limite'
                        ? `limite de ${brl(L)} para ${brl(L - v)}${c.essencial ? ' · aperta o mês' : ''}`
                        : c.detalhe;
                  return (
                    <View key={c.id}>
                      {i ? <DivisorSeda /> : null}
                      <View style={s.corte}>
                        <View style={s.flex}>
                          <Text style={[s.titulo, { color: cores.texto }]}>{c.titulo}</Text>
                          <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>{detalhe}</Text>
                        </View>
                        <Text style={[s.valor, { color: usado[c.id] ? cores.texto : cores['texto-suave'] }]}>{brl(v)}</Text>
                        <ChaveSeda ligado={!!usado[c.id]} aoMudar={x => ligar(c.id, x)} rotulo={`${c.titulo}, ${brl(v)}`} />
                      </View>
                    </View>
                  );
                })}
              </CartaoVidro>
              <View style={s.coberto}>
                <Text style={[s.titulo, { color: cores.texto }]}>Coberto</Text>
                <View style={s.cobertoValor}>
                  <Text style={[s.valor, { color: total >= valor ? cores.ok : cores.alerta }]}>{`${brl(Math.min(total, valor))} de ${brl(valor)}`}</Text>
                  {total >= valor ? <Check color={cores.ok} size={tam(18)} strokeWidth={2.5} /> : null}
                </View>
              </View>
              {frases.length ? (
                <CartaoVidro>
                  <Text style={[s.texto, { color: cores.texto }]}>{frases.join(' ')}</Text>
                </CartaoVidro>
              ) : null}
            </SecaoSeda>
          ) : (
            <CartaoVidro>
              <Text style={[s.texto, { color: cores.texto }]}>
                Ainda não há de onde tirar. Com um limite em cada área (comer fora, lazer, transporte), o Homya mostra de qual tirar o valor.
              </Text>
              <View style={s.vao} />
              <BotaoSeda titulo="Pôr limites nas áreas" contorno onPress={() => router.push('/financas/limites')} />
            </CartaoVidro>
          )
        ) : (
          <Text style={[s.texto, { color: cores['texto-suave'] }]}>Diga quanto foi. O Homya mostra de onde tirar sem bagunçar o resto do mês.</Text>
        )}

        <View style={s.botoes}>
          <BotaoSeda titulo="Ajustar o mês" onPress={ajustar} />
          <Text style={[s.nota, { color: cores['texto-suave'] }]}>Dá para desfazer depois.</Text>
        </View>
      </View>
    </Tela>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[6] },
  campos: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  oQue: { flex: 1.6 },
  quanto: { flex: 1 },
  corte: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[3] },
  flex: { flex: 1 },
  titulo: { fontSize: tam(17), fontFamily: FONTE.regular },
  detalhe: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.regular, marginTop: 2 },
  valor: { fontSize: tam(17), fontFamily: FONTE.media },
  coberto: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: ESPACO_SEDA[2], marginVertical: ESPACO_SEDA[4] },
  cobertoValor: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2] },
  texto: { fontSize: tam(16), lineHeight: tam(23), fontFamily: FONTE.regular },
  botoes: { gap: ESPACO_SEDA[3], alignItems: 'stretch' },
  nota: { fontSize: tam(14), fontFamily: FONTE.regular, textAlign: 'center' },
  vao: { height: ESPACO_SEDA[4] },
});
