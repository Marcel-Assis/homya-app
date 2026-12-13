/* O dinheiro da pessoa como vitrine do Plus (Gus 12/12/2026 11:42, prints v4-pagina-do-plus e v5-financas-no-gratis; "vender o Plus
   com a Finanças"). Com os números dela: em que mês fica livre das dívidas (a rota das Dívidas, pelo valor por mês e a ordem que ela
   escolheu), quanto de juros deixa de pagar contra pagar só a mínima e o Seu plano (as 3 partes da renda). Sem dívida nem renda, um
   exemplo marcado como exemplo (os números da Finanças de exemplo, sem nome de ninguém). Tudo por regra (regras/dividas.ts e
   regras/plano.ts): nada aqui grava nem chama a Mya.
   A página do Plus mostra os dois cartões no alto; a Finanças no Grátis (depois do presente) mostra o das dívidas como "guardado". */
import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Anel } from '@/components/ui';
import { CartaoVidro } from '@/components/ui/Seda';
import { BarraSeda, DivisorSeda } from '@/components/ui/SedaLista';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useCoach, useDividas } from '@/dados/financas';
import { ganhoSobreAMinima, minimaDe, nomeDoMesLivre, simular } from '@/dados/regras/dividas';
import { planoDoMes } from '@/dados/regras/plano';
import { brl, hojeStr, mesChave } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* livre: null quando o valor por mês não cobre os juros (a rota não acaba), como em Dívidas */
export type ResumoDividas = {
  livre: string | null;
  n: number;
  total: number;
  porMes: number;
  pago: number;
  juros: number;
};
export type ResumoPlano = {
  p: number[];
  partes: { nome: string; alvo: number; parte: number }[];
};
export type ResumoDoDinheiro = {
  exemplo: boolean;
  dividas: ResumoDividas | null;
  plano: ResumoPlano | null;
};

/* o exemplo de quem ainda não anotou nada: os mesmos números da Finanças dos prints (3 dívidas, R$ 5.000, maio de 2027) */
export const EXEMPLO_DO_DINHEIRO: ResumoDoDinheiro = {
  exemplo: true,
  dividas: {
    livre: 'maio de 2027',
    n: 3,
    total: 5000,
    porMes: 750,
    pago: 0.38,
    juros: 1180,
  },
  plano: {
    p: [50, 30, 20],
    partes: [
      { nome: 'Essencial', alvo: 4650, parte: 0.25 },
      { nome: 'Desejos', alvo: 2790, parte: 0.6 },
      { nome: 'Guardar', alvo: 1860, parte: 0.32 },
    ],
  },
};

/* sem nada para mostrar (nem dívida nem renda), o exemplo */
export function useResumoDoDinheiro(): ResumoDoDinheiro {
  const { dados, eu } = useDados();
  const d = useDadosDinheiro();
  const { dividas } = useDividas();
  const { coach } = useCoach();
  return useMemo(() => {
    const k = mesChave();
    let dv: ResumoDividas | null = null;
    if (dividas.length) {
      const ordem = coach.ordem === 'menor' ? 'menor' : 'juros';
      const porMes = Math.max(Number(coach.porMes) || 0, Math.ceil(dividas.reduce((t, x) => t + minimaDe(x), 0)));
      const rota = simular(dividas, porMes, ordem);
      const total = dividas.reduce((t, x) => t + x.saldo, 0);
      const alvo = dividas.reduce((t, x) => t + Math.max(x.alvo, x.saldo), 0);
      dv = {
        livre: rota.meses ? nomeDoMesLivre(k, rota.meses + (coach.pausa === k ? 1 : 0)) : null,
        n: dividas.length,
        total,
        porMes,
        pago: alvo > 0 ? 1 - total / alvo : 0,
        juros: rota.meses ? (ganhoSobreAMinima(dividas, porMes, ordem)?.juros ?? 0) : 0,
      };
    }
    let pl: ResumoPlano | null = null;
    const pm = planoDoMes(d, dados.planoDinheiro, k, eu ?? '', hojeStr(), 'tudo');
    const renda = pm.gs.reduce((t, g) => t + g.alvo, 0);
    if (renda > 0)
      pl = {
        p: pm.cfg.p,
        partes: pm.gs.map(g => ({
          nome: g.nome,
          alvo: g.alvo,
          parte: g.alvo > 0 ? g.v / g.alvo : 0,
        })),
      };
    /* com renda e sem plano montado, as partes seguem a divisão padrão (configDoPlano), a mesma que a tela de limites propõe */
    if (!dv && !pl) return EXEMPLO_DO_DINHEIRO;
    return { exemplo: false, dividas: dv, plano: pl };
  }, [dividas, coach.ordem, coach.porMes, coach.pausa, d, dados.planoDinheiro, eu]);
}

const semCentavos = (v: number) => brl(v).replace(/,\d\d$/, '');

/* o cartão das dívidas: o anel do quanto já foi pago, o mês livre e, embaixo, os juros que deixa de pagar (quando há) */
export function CartaoLivreDasDividas({ r, detalhe, rotulo, children }: { r: ResumoDividas; detalhe?: string; rotulo?: string; children?: ReactNode }) {
  const { cores } = useSeda();
  const pct = Math.round(r.pago * 100);
  return (
    <CartaoVidro>
      {rotulo ? <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{rotulo}</Text> : null}
      <View style={s.linha}>
        <Anel pct={r.pago} meio={`${pct}%`} rotulo={`${pct}% das dívidas pagas`} />
        <View style={s.flex}>
          <Text style={[s.grande, { color: cores.texto }]}>{r.livre ? `Livre das dívidas em ${r.livre}` : 'Com o valor de hoje, as dívidas não acabam'}</Text>
          <Text style={[s.sub, { color: cores['texto-suave'] }]}>
            {detalhe ?? `${r.n === 1 ? 'sua dívida' : `suas ${r.n} dívidas`} · ${semCentavos(r.total)} · ${semCentavos(r.porMes)} por mês`}
          </Text>
        </View>
      </View>
      {r.juros > 0 && !detalhe ? (
        <>
          <DivisorSeda />
          <View style={s.juros}>
            <Text style={[s.sub, s.flex, { color: cores.texto }]}>Juros que você deixa de pagar</Text>
            <Text style={[s.valor, { color: cores.ok }]}>{semCentavos(r.juros)}</Text>
          </View>
        </>
      ) : null}
      {children}
    </CartaoVidro>
  );
}

/* o Seu plano: as 3 partes da renda, quanto cabe em cada uma e a barra do que já foi */
export function CartaoSeuPlano({ r }: { r: ResumoPlano }) {
  const { cores } = useSeda();
  return (
    <CartaoVidro>
      <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>{`SEU PLANO · ${r.p.join('/')} DA SUA RENDA`}</Text>
      <View style={s.partes}>
        {r.partes.map((x, i) => (
          <View key={x.nome} style={s.flex}>
            <Text style={[s.sub, { color: cores['texto-suave'] }]} numberOfLines={1}>
              {x.nome}
            </Text>
            <BarraSeda parte={x.parte} tom={i === 2 ? 'ok' : x.parte > 1 ? 'erro' : x.parte > 0.85 ? 'alerta' : 'ok'} rotulo={`${x.nome}: cabe ${brl(x.alvo)}`} />
            <Text style={[s.valor, { color: cores.texto }]} numberOfLines={1}>
              {semCentavos(x.alvo)}
            </Text>
          </View>
        ))}
      </View>
    </CartaoVidro>
  );
}

/* o bloco do alto da página do Plus (print v4): os cartões e, para quem não tem o Plus, o que perde no Grátis. Entregue à página
   pelo layout das abas (components/eu/blocoDoDinheiro.ts) */
export function BlocoDoDinheiroNoPlus({ atual }: { atual: boolean }) {
  const { cores } = useSeda();
  const r = useResumoDoDinheiro();
  return (
    <View style={s.bloco}>
      {r.exemplo ? <MarcaDeExemplo /> : null}
      {r.dividas ? <CartaoLivreDasDividas r={r.dividas} /> : null}
      {r.plano ? <CartaoSeuPlano r={r.plano} /> : null}
      {atual ? null : (
        <View
          style={[
            s.perda,
            {
              backgroundColor: cores['alerta-fundo'],
              borderColor: cores.alerta,
            },
          ]}>
          <Text style={[s.perdaTexto, { color: cores.texto }]}>
            {r.exemplo
              ? 'No Grátis, a Finanças fica fechada: sem plano do mês, sem data para sair das dívidas e sem a Mya dizendo qual pagar primeiro.'
              : 'No Grátis, o plano e as dívidas ficam guardados, mas sem data para acabar e sem a Mya lembrando qual pagar primeiro.'}
          </Text>
        </View>
      )}
    </View>
  );
}

/* o mês livre das dívidas, só com as dívidas da pessoa (o exemplo não conta), para o que o Plus fez no presente (DEC-M-163) */
export function useLivreDasDividas(): string | null {
  const r = useResumoDoDinheiro();
  return r.exemplo ? null : (r.dividas?.livre ?? null);
}

/* a marca "Exemplo" no alto dos cartões de quem ainda não anotou nada */
export function MarcaDeExemplo() {
  const { cores } = useSeda();
  return <Text style={[s.rotulo, { color: cores['texto-suave'] }]}>EXEMPLO</Text>;
}

const s = StyleSheet.create({
  linha: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flex: { flex: 1 },
  rotulo: {
    fontFamily: FONTE.media,
    fontSize: tam(12),
    letterSpacing: 1.5,
    marginBottom: ESPACO_SEDA[2],
  },
  grande: { fontFamily: FONTE.semi, fontSize: tam(19), lineHeight: tam(24) },
  sub: { fontFamily: FONTE.regular, fontSize: tam(14), lineHeight: tam(19) },
  valor: { fontFamily: FONTE.semi, fontSize: tam(17), marginTop: 2 },
  juros: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  partes: { flexDirection: 'row', gap: ESPACO_SEDA[3] },
  bloco: { gap: ESPACO_SEDA[3] },
  perda: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: ESPACO_SEDA[4],
    paddingVertical: ESPACO_SEDA[3],
  },
  perdaTexto: {
    fontFamily: FONTE.regular,
    fontSize: tam(15),
    lineHeight: tam(21),
  },
});
