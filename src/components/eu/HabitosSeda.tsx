/* Os hábitos no Pessoal da Homya Seda (Gus, 04/12/2026): o cartão "Você hoje" (no lugar dos três anéis, as linhas com barra) e uma
   linha por hábito com o número do dia e o toque do dia à direita (+ copo, ✓ fiz hoje, ▶ respirar, lutar, estudar), onde o polegar
   alcança; o humor mostra as cinco carinhas na linha. Tocar na linha abre a página do hábito. */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronRight, Play, Plus, type LucideIcon } from 'lucide-react-native';

import { BarraSeda, CartaoVidro, Pilula, useAviso } from '@/components/ui';
import { useHabitos } from '@/dados/habitos';
import { cfgDe, doDia, num, podeMarcar, type Ctx, type Habito } from '@/dados/regras/habitos';
import { AGUA, aguaDoDia, ml } from '@/dados/regras/habitos/agua';
import { HUMORES } from '@/dados/regras/habitos/humor';
import { economia } from '@/dados/regras/habitos/parar';
import { cfgJejum } from '@/dados/regras/habitos/jejum';
import { progresso, rotuloDoAnel } from '@/dados/regras/habitos/progresso';
import { voceHoje } from '@/dados/regras/pessoalSeda';
import { segmentos } from '@/dados/regras/hojeSeda';
import { brl } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { ICONE_HUMOR, iconeDo } from './IconeHabito';
import { tam } from '@/tema/escala';

export function CartaoVoceHoje({ ativos, c, aoAbrir }: { ativos: Habito[]; c: Ctx; aoAbrir: (id: string) => void }) {
  const { cores } = useSeda();
  const V = voceHoje(ativos, c);
  const tudo = V.total > 0 && V.feitos === V.total;
  return (
    <CartaoVidro>
      <Text style={[e.rotulo, { color: cores['texto-suave'] }]}>VOCÊ HOJE</Text>
      <View style={e.valorLinha}>
        <Text style={[e.numero, { color: cores.texto }]} accessibilityLiveRegion="polite">{`${V.feitos} de ${V.total}`}</Text>
        <Pilula tom={tudo ? 'ok' : 'alerta'}>{tudo ? 'tudo em dia' : 'hábitos em dia'}</Pilula>
      </View>
      <View style={e.barra} accessibilityRole="progressbar" accessibilityLabel={`${V.feitos} de ${V.total} hábitos em dia`} accessibilityValue={{ min: 0, max: V.total, now: V.feitos }}>
        {segmentos(V.feitos, V.total, 10).map((cheio, i) => (
          <View key={i} style={[e.segmento, { backgroundColor: cheio ? cores.ok : cores.barra }]} />
        ))}
      </View>
      {V.linhas.length > 1 ? (
        <>
          <View style={[e.divisor, { backgroundColor: cores.linha }]} />
          <View style={e.colunas}>
            {V.linhas.slice(1).map(l => (
              <Pressable key={l.nome} style={e.coluna} disabled={!l.id} onPress={() => l.id && aoAbrir(l.id)} accessibilityRole="button" accessibilityLabel={`${l.nome}: ${l.valor}${l.per ? `, ${l.per}` : ''}`}>
                <Text style={[e.pequeno, { color: cores['texto-suave'] }]}>{l.nome}</Text>
                <Text style={[e.valor, { color: cores.texto }]}>{l.valor}</Text>
                <View style={e.miniBarra}>
                  <BarraSeda parte={l.pct} rotulo={`${l.nome} até o alvo`} />
                </View>
                {l.per ? <Text style={[e.mini, { color: cores['texto-suave'] }]}>{l.per}</Text> : null}
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
    </CartaoVidro>
  );
}

type Acao = { icone: LucideIcon; rot: string; fn: () => void };

/* uma linha por hábito: o ícone, o nome, quanto já foi e o toque do dia à direita */
export function LinhaHabitoSeda({ g, c, aoAbrir, aoRespirar, aoLutar }: { g: Habito; c: Ctx; aoAbrir: () => void; aoRespirar: () => void; aoLutar: () => void }) {
  const { cores } = useSeda();
  const { marcar, definirDia } = useHabitos();
  const aviso = useAviso();
  const P = progresso(g, c),
    R = rotuloDoAnel(g, P),
    pode = podeMarcar(g, c);
  const tocar = (r: { texto: string; desfazer?: () => void }) => r.texto && aviso(r.texto, r.desfazer ? { desfazer: r.desfazer } : undefined);
  let detalhe = [P.val, P.de ? `de ${P.de}` : ''].filter(Boolean).join(' '),
    acao: Acao | null = null,
    parte: number | null = P.pct,
    humor: number | null | undefined;

  if (g.kind === 'water') {
    const cup = num(cfgDe(g, AGUA).cup) || 250,
      tem = aguaDoDia(g, c),
      alvo = Math.max(1, Math.round(num(g.target) / cup)),
      copos = Math.round(tem / cup);
    detalhe = `${copos} de ${alvo} copos`;
    parte = copos / alvo;
    if (pode) acao = { icone: Plus, rot: `Tomei um copo de ${ml(cup)}`, fn: () => aviso(`${ml(tem + cup)} de água hoje`, { desfazer: definirDia(g, tem + cup) }) };
  } else if (g.kind === 'mood') {
    humor = doDia(g, c)?.amount ?? null;
    detalhe = humor ? (HUMORES.find(h => h[0] === humor)?.[2] ?? '') : 'Como você está?';
    parte = null;
  } else if (g.kind === 'quit') {
    const E = economia(g, c);
    detalhe = [`${P.cur} ${P.cur === 1 ? 'dia sem' : 'dias sem'}`, E ? `${brl(E.total)} no bolso` : ''].filter(Boolean).join(' · ');
  } else if (pode && g.kind === 'count') acao = { icone: Plus, rot: `Somar 1 em ${g.title}`, fn: () => tocar(marcar(g)) };
  else if (pode && g.kind === 'habit') {
    const fez = !!doDia(g, c);
    acao = { icone: Check, rot: fez ? `Desfazer o de hoje em ${g.title}` : `Fiz hoje: ${g.title}`, fn: () => tocar(marcar(g)) };
  } else if (pode && g.kind === 'calm') acao = { icone: Play, rot: 'Respirar agora', fn: aoRespirar };
  else if (pode && g.kind === 'fight') acao = { icone: Play, rot: 'Começar os rounds', fn: aoLutar };
  else if (pode && g.kind === 'study') acao = { icone: Play, rot: 'Estudar agora', fn: aoAbrir };
  else if (pode && g.kind === 'fast' && !cfgJejum(g).on) acao = { icone: Play, rot: 'Começar o jejum', fn: aoAbrir };
  else if (pode && g.kind !== 'fast') acao = { icone: Plus, rot: `Registrar hoje: ${g.title}`, fn: aoAbrir };

  const I = iconeDo(g.kind);
  const fez = g.kind === 'habit' && !!doDia(g, c);
  const carinhas =
    g.kind === 'mood' ? (
      <View style={e.humores} accessibilityRole="radiogroup" accessibilityLabel="Como você está hoje">
        {HUMORES.map(([n, , nome]) => {
          const H = ICONE_HUMOR[n]!;
          const sel = humor === n;
          return (
            <Pressable
              key={n}
              disabled={!pode}
              accessibilityRole="radio"
              accessibilityState={{ selected: sel }}
              accessibilityLabel={nome}
              onPress={() => aviso(`Humor de hoje: ${nome.toLowerCase()}`, { desfazer: definirDia(g, n) })}
              style={[e.humor, sel && { backgroundColor: cores.acao }]}>
              <H color={sel ? cores['acao-texto'] : cores['texto-suave']} size={tam(20)} strokeWidth={2} />
            </Pressable>
          );
        })}
      </View>
    ) : null;
  return (
    <View>
    <View style={e.linha}>
      <Pressable onPress={aoAbrir} accessibilityRole="button" accessibilityLabel={`${g.title}: ${R.aria}`} style={({ pressed }) => [e.toque, pressed && { opacity: 0.6 }]}>
        <I color={cores['texto-suave']} size={tam(20)} strokeWidth={2} />
        <View style={e.texto}>
          <Text style={[e.nome, { color: cores.texto }]} numberOfLines={1}>
            {g.title}
          </Text>
          {detalhe ? <Text style={[e.mini, { color: cores['texto-suave'] }]}>{detalhe}</Text> : null}
          {parte != null ? (
            <View style={e.miniBarra}>
              <BarraSeda parte={parte} rotulo={R.aria} />
            </View>
          ) : null}
        </View>
      </Pressable>
      {g.kind === 'mood' ? null : acao ? (
        <Pressable onPress={acao.fn} accessibilityRole="button" accessibilityLabel={acao.rot} style={e.acaoToque}>
          <View style={[e.acao, fez ? { backgroundColor: cores.texto, borderColor: cores.texto } : { borderColor: cores['texto-suave'] }]}>
            <acao.icone color={fez ? cores.fundo : cores.texto} size={tam(16)} strokeWidth={2.5} />
          </View>
        </Pressable>
      ) : (
        <Pressable onPress={aoAbrir} style={e.acaoToque} accessibilityElementsHidden importantForAccessibility="no">
          <ChevronRight color={cores['texto-suave']} size={tam(20)} strokeWidth={2} />
        </Pressable>
      )}
    </View>
    {carinhas}
    </View>
  );
}

const e = StyleSheet.create({
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.8), fontFamily: FONTE.regular },
  valorLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], flexWrap: 'wrap', marginTop: ESPACO_SEDA[2] },
  numero: { fontSize: tam(38), lineHeight: tam(46), letterSpacing: -tam(1), fontFamily: FONTE.leve, fontVariant: ['tabular-nums'] },
  barra: { flexDirection: 'row', gap: tam(3), marginTop: ESPACO_SEDA[4] },
  segmento: { flex: 1, height: tam(6), borderRadius: tam(3) },
  divisor: { height: StyleSheet.hairlineWidth, marginTop: ESPACO_SEDA[4] },
  colunas: { flexDirection: 'row', gap: ESPACO_SEDA[4], marginTop: ESPACO_SEDA[4] },
  coluna: { flex: 1, minHeight: ESPACO_SEDA.toque },
  pequeno: { fontSize: tam(14), fontFamily: FONTE.regular },
  valor: { fontSize: tam(18), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'], marginTop: tam(4) },
  mini: { fontSize: tam(13), fontFamily: FONTE.regular, marginTop: tam(2) },
  miniBarra: { marginTop: ESPACO_SEDA[2] },
  linha: { flexDirection: 'row', alignItems: 'center', minHeight: 64 },
  toque: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], paddingVertical: ESPACO_SEDA[2] },
  texto: { flex: 1 },
  nome: { fontSize: tam(16), fontFamily: FONTE.media },
  acaoToque: { width: ESPACO_SEDA.toque, height: ESPACO_SEDA.toque, alignItems: 'center', justifyContent: 'center', marginRight: -tam(10), marginLeft: ESPACO_SEDA[2] },
  acao: { width: tam(30), height: tam(30), borderRadius: tam(15), borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  humores: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: tam(32), marginBottom: ESPACO_SEDA[2] },
  humor: { width: 44, height: 44, borderRadius: tam(22), alignItems: 'center', justifyContent: 'center' },
});
