/* As contas do mês e o acerto no alto da Casa (Gus 12/12/2026, DEC-M-099, P1 da avaliação crítica, print casa-contas-no-alto): logo
   abaixo do estado da casa, o que falta pagar no mês (até 3, a que vence antes primeiro, com quem paga) e, morando junto, quem deve a
   quem. O check abre a janela de pagar de Finanças (a mesma do Hoje), que cuida da conta que varia, dividida ou em outra moeda. O
   acerto leva a Finanças, onde mora o Acertar com Pix. No Grátis o acerto não aparece aqui, como em Finanças (estratégia do Plus).
   Sem conta a pagar e sem acerto, o cartão some. */
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';

import { JanelaPagar } from '@/components/dinheiro/Janelas';
import { BotaoSeda, CartaoVidro, LinhaAgenda } from '@/components/ui';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { aPagarDoMes, quemDeve, quemPaga, totalDoMes } from '@/dados/regras/dinheiro';
import { valorDoItem } from '@/dados/regras/carro';
import { colunaDaConta, corDoTipo, fraseDoAcerto } from '@/dados/regras/dinheiroSeda';
import { vencimento, type Conta } from '@/dados/regras/hoje';
import { brl, hojeStr, mesChave, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

const MAX_CONTAS = 3;

export function ContasNaCasa({ eu, membros, gratis }: { eu: string; membros: { user_id: string; display_name: string }[]; gratis: boolean }) {
  const d = useDadosDinheiro();
  const { cores } = useSeda();
  const router = useRouter();
  const [pagar, setPagar] = useState<{ c: Conta; k: string } | null>(null);
  const varios = membros.length > 1;
  const hoje = hojeStr();
  const k = mesChave();
  /* as contas e o gasto do carro que vence no mês (como na contagem do cartão do alto e em Finanças) */
  const { abertas, carro } = useMemo(() => {
    if (!d.contas.length && !d.carros.length) return { abertas: [], carro: [] };
    const M = totalDoMes(d, k, eu, hoje, varios ? 'casa' : 'tudo').M;
    return { abertas: aPagarDoMes(d, M, eu, hoje), carro: M.carroVenc };
  }, [d, k, eu, hoje, varios]);
  const dividas = useMemo(() => (varios && !gratis ? quemDeve(d, k, hoje) : []), [d, k, hoje, varios, gratis]);
  if (!abertas.length && !carro.length && !dividas.length) return null;
  const nome = (u: string) => (u === eu ? 'você' : (membros.find(m => m.user_id === u)?.display_name.split(/\s+/)[0] ?? 'alguém'));
  const Nome = (u: string) => (u === eu ? 'Você' : nome(u));
  const falta = abertas.reduce((t, x) => t + (x.falta || 0), 0) + carro.reduce((t, x) => t + valorDoItem(x.it), 0);
  const algumaEstimada = abertas.some(x => x.a.est) || carro.length > 0;
  const total = abertas.length + carro.length;
  const doCarro = carro.slice(0, Math.max(0, MAX_CONTAS - abertas.length));
  return (
    <CartaoVidro>
      {total ? (
        <>
          <View style={s.topo}>
            <Text style={[s.rotulo, { color: cores['texto-suave'] }]} numberOfLines={1}>{`Contas de ${nomeMes(k).toLowerCase()}`}</Text>
            <Text style={[s.resumo, { color: cores['texto-suave'] }]} numberOfLines={1}>
              {`${total === 1 ? 'falta 1' : `faltam ${total}`}${falta > 0 ? ` · ${algumaEstimada ? '~' : ''}${brl(falta)}` : ''}`}
            </Text>
          </View>
          {abertas.slice(0, MAX_CONTAS).map(x => {
            const venc = vencimento(x.c as Conta, x.k);
            const col = venc === hoje ? { semana: 'HOJE', dia: '' } : colunaDaConta(venc);
            const quem = varios ? quemPaga(x.c as Conta, membros as never) : null;
            const valor = x.falta > 0 ? `${x.a.est ? '~' : ''}${brl(x.falta)}` : null;
            return (
              <LinhaAgenda
                key={`${x.c.id}${x.k}`}
                semana={col.semana}
                dia={col.dia}
                categoria={venc < hoje ? 'cat-saude' : corDoTipo(x.c.category)}
                nome={x.c.title}
                detalhe={[venc < hoje ? 'atrasada' : null, varios ? (quem ? `${Nome(quem)} paga` : 'da casa') : null, valor].filter(Boolean).join(' · ') || undefined}
                feito={false}
                aoMarcar={() => setPagar({ c: x.c as Conta, k: x.k })}
                aoTocar={() => router.push({ pathname: '/conta/[id]', params: { id: x.c.id, de: 'casa', mes: x.k } })}
                rotuloTocar={`Abrir ${x.c.title}`}
              />
            );
          })}
          {doCarro.map(x => {
            const col = x.vence === hoje ? { semana: 'HOJE', dia: '' } : colunaDaConta(x.vence);
            return (
              <LinhaAgenda
                key={`carro${x.it.id}`}
                semana={col.semana}
                dia={col.dia}
                categoria="cat-transporte"
                nome={x.it.title}
                detalhe={[x.vence < hoje ? 'atrasada' : 'do carro', `~${brl(valorDoItem(x.it))}`].join(' · ')}
                feito={false}
                aoTocar={() => router.navigate('/financas')}
                rotuloTocar={`Ver ${x.it.title} em Finanças`}
              />
            );
          })}
          {total > MAX_CONTAS ? (
            <BotaoSeda titulo={`Ver as ${total} contas`} contorno onPress={() => router.navigate('/financas')} />
          ) : null}
        </>
      ) : null}
      {dividas.length ? (
        <View style={total ? [s.acerto, { borderTopColor: cores.linha }] : undefined}>
          <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>Acerto do mês</Text>
          {dividas.map(x => (
            <View key={`${x.de}${x.para}`} style={s.divida} accessible accessibilityLabel={`${fraseDoAcerto(x.de, x.para, eu, Nome)}: ${brl(x.v)}`}>
              <Text style={[s.dividaTexto, { color: cores.texto }]} numberOfLines={2}>
                {fraseDoAcerto(x.de, x.para, eu, Nome)}
              </Text>
              <Text style={[s.dividaValor, { color: cores.texto }]}>{brl(x.v)}</Text>
            </View>
          ))}
          <View style={s.botao}>
            <BotaoSeda titulo="Acertar" onPress={() => router.navigate('/financas')} rotulo="Acertar em Finanças" />
          </View>
        </View>
      ) : null}
      <JanelaPagar alvo={pagar} aoFechar={() => setPagar(null)} aoAbrirConta={c => (setPagar(null), router.push({ pathname: '/conta/[id]', params: { id: c.id, de: 'casa', mes: pagar?.k ?? k } }))} />
    </CartaoVidro>
  );
}

const s = StyleSheet.create({
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[1] },
  rotulo: { fontSize: tam(15), fontFamily: FONTE.regular },
  resumo: { flexShrink: 1, fontSize: tam(13), fontFamily: FONTE.regular },
  acerto: { marginTop: ESPACO_SEDA[4], paddingTop: ESPACO_SEDA[4], borderTopWidth: StyleSheet.hairlineWidth },
  divida: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], marginTop: ESPACO_SEDA[3] },
  dividaTexto: { flex: 1, fontSize: tam(17), fontFamily: FONTE.media },
  dividaValor: { fontSize: tam(19), fontFamily: FONTE.media, fontVariant: ['tabular-nums'] },
  botao: { marginTop: ESPACO_SEDA[4] },
});
