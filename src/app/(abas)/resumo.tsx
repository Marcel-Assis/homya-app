/* Um Resumo só (Gus aprovou os prints em 14/12/2026, DEC-M-190, project-files/campo-e-resumo/3-resumo): a semana e o mês num lugar
   só, no lugar das 4 portas que contavam o período cada uma do seu jeito (as telas do resumo do Hoje, a Sua semana do Pessoal, o
   cartão "o mês fechou" de Finanças e o quem fez da Casa). Semana | Mês no alto, as setas do período na linha da data e uma parte por
   aba, na ordem do menu: Casa, Compras, Finanças e Pessoal (só você vê, não se compartilha), e a ideia da Mya no fim. Cada parte da
   casa tem o seu Compartilhar. As portas continuam onde estão e abrem esta página já na parte da aba (?parte=).
   ?tipo=semana|mes e ?de=<início do período> (a porta do Hoje abre no período que fechou). As contas são as de src/dados/regras/resumo.ts.
   É análise (DEC-M-064): no Grátis, a casa fica na prévia do Plus com os números dela; a semana do Pessoal segue livre como era. */
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight, Share2 } from 'lucide-react-native';

import { AbasSeda, BarraSeda, BotaoSeda, CartaoVidro, LinhaSeda } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { Mya } from '@/components/ui/mya';
import { PreviaPlus, useTravas } from '@/components/eu/Plus';
import { Mes, Semana } from '@/components/eu/SuaSemana';
import { previaDoGratis, useResumoDo } from '@/components/hoje/Resumo';
import { useHabitos } from '@/dados/habitos';
import { useSemanaParaMarcar } from '@/dados/pedidos';
import { periodoAnterior, periodoDoResumo, proximoPeriodo, textoDoMercado, type Periodo, type TipoResumo } from '@/dados/regras/resumo';
import { brl, hojeStr, mesChave, nomeMes } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

type Parte = 'casa' | 'compras' | 'financas' | 'pessoal';
const VOLTAR: Record<string, [string, '/' | '/casa' | '/compras' | '/financas' | '/eu']> = {
  hoje: ['Hoje', '/'],
  casa: ['Casa', '/casa'],
  compras: ['Compras', '/compras'],
  financas: ['Finanças', '/financas'],
  pessoal: ['Pessoal', '/eu'],
};

/* o período em curso: a semana de segunda a domingo e o mês de hoje (as setas vão para trás) */
function periodoAtual(hoje: string, tipo: TipoResumo): Periodo {
  return proximoPeriodo(periodoDoResumo(hoje, tipo), hoje) ?? periodoDoResumo(hoje, tipo);
}

export default function PaginaResumo() {
  const q = useLocalSearchParams<{ tipo?: string; parte?: string; de?: string }>();
  const router = useRouter();
  const { cores } = useSeda();
  const { gratis } = useTravas();
  const { ctx } = useHabitos();
  const hoje = hojeStr();
  const tipo: TipoResumo = q.tipo === 'mes' ? 'mes' : 'semana';
  const marcar = useSemanaParaMarcar();
  /* o período escolhido: o do endereço (a porta do Hoje e o pedido "Como foi sua semana?"), senão o que está correndo */
  const [escolhido, setEscolhido] = useState<Periodo | null>(null);
  const inicial = useMemo(() => {
    const atual = periodoAtual(hoje, tipo);
    const de = typeof q.de === 'string' ? q.de : tipo === 'semana' && marcar ? marcar : null;
    if (!de || de > atual.de) return atual;
    let p = atual;
    for (let i = 0; i < 60 && p.de > de; i++) p = periodoAnterior(p);
    return p;
  }, [hoje, tipo, q.de, marcar]);
  const p = escolhido && escolhido.tipo === tipo ? escolhido : inicial;
  const r = useResumoDo(p);
  const prox = proximoPeriodo(p, hoje);
  const parte = (['casa', 'compras', 'financas', 'pessoal'] as const).includes(q.parte as Parte) ? (q.parte as Parte) : null;
  const voltar = VOLTAR[parte ?? (typeof q.parte === 'string' ? q.parte : 'hoje')] ?? VOLTAR.hoje;

  /* ao abrir por uma porta, a página desce até a parte da aba de onde a pessoa veio (uma vez; medida na janela, porque as partes
     moram dentro da prévia do Plus no Grátis) */
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const alvos = useRef<Partial<Record<Parte, ComponentRef<typeof View> | null>>>({});
  const rolou = useRef(false);
  const alvo = (qual: Parte) => (el: ComponentRef<typeof View> | null) => {
    alvos.current[qual] = el;
  };
  useEffect(() => {
    if (rolou.current || !parte || parte === 'casa') return;
    const t = setTimeout(() => {
      const el = alvos.current[parte], sv = rolagem.current as unknown as ComponentRef<typeof View> | null;
      if (!el || !sv) return;
      rolou.current = true;
      el.measureInWindow((_x, y) => sv.measureInWindow((_a, topo) => rolagem.current?.scrollTo({ y: Math.max(0, y - topo - ESPACO_SEDA[4]), animated: true })));
    }, 250);
    return () => clearTimeout(t);
  }, [parte, r, ctx]);

  const compartilhar = (texto: string) => {
    void Share.share({ message: texto }).catch(() => {});
  };
  const quando = p.tipo === 'semana' ? `Semana de ${r?.resumo.rotulo ?? ''}` : `Mês de ${r?.resumo.rotulo ?? ''}`;
  const mudarTipo = (v: TipoResumo) => {
    setEscolhido(null);
    router.setParams({ tipo: v, de: undefined });
  };
  const ehMesQueFechou = p.tipo === 'mes' && p.de === mesChave(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1));

  const rotuloDaParte = (titulo: string, texto?: string) => (
    <View style={s.rotulo}>
      <Text style={[s.rotuloTexto, { color: cores['texto-suave'] }]} accessibilityRole="header">
        {titulo}
      </Text>
      {texto ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Compartilhar ${titulo.toLowerCase()}`} hitSlop={10} onPress={() => compartilhar(texto)} style={s.compartilhar}>
          <Share2 color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );

  const casa = r ? (
    <View>
      <View ref={alvo('casa')}>
        {rotuloDaParte('Casa', `${quando} no Homya: ${r.resumo.emDia.pct != null ? `${r.resumo.emDia.pct}% em dia.` : 'Uma casa em ordem.'} ${r.resumo.quem.frase} homya.app`)}
        <CartaoVidro>
          <View style={s.numeroLinha}>
            <Text style={[s.numero, { color: cores.texto }]}>{r.resumo.emDia.pct != null ? `${r.resumo.emDia.pct}%` : '—'}</Text>
            <Text style={[s.numeroSub, { color: cores['texto-suave'] }]} numberOfLines={2}>
              {['em dia', r.resumo.emDia.destaque].filter(Boolean).join(' · ')}
            </Text>
          </View>
          {r.resumo.emDia.pct != null ? <BarraSeda parte={r.resumo.emDia.pct / 100} rotulo={`${r.resumo.emDia.pct}% em dia`} /> : null}
          <View style={{ height: ESPACO_SEDA[2] }} />
          <LinhaSeda titulo={r.sozinho ? 'O que você fez' : 'Quem fez o quê'} detalhe={r.resumo.quem.frase} aoTocar={() => router.navigate('/casa/quem-fez')} />
          {r.liga ? <LinhaSeda titulo={`Liga ${r.liga.nome}`} detalhe={r.liga.frase} aoTocar={() => router.navigate('/casa/liga')} /> : null}
        </CartaoVidro>
      </View>
      <View ref={alvo('compras')}>
        {rotuloDaParte('Compras', r.resumo.mercado.idas ? `${quando} no Homya: ${textoDoMercado(r.resumo.mercado)} homya.app` : undefined)}
        <CartaoVidro>
          <LinhaSeda
            titulo={textoDoMercado(r.resumo.mercado)}
            detalhe={[r.resumo.mercado.itens ? `${r.resumo.mercado.itens} ${r.resumo.mercado.itens === 1 ? 'item' : 'itens'}` : null, r.resumo.mercado.maisComprados.length ? `mais comprado: ${r.resumo.mercado.maisComprados[0].toLowerCase()}` : null, r.resumo.reais.mercado ? brl(r.resumo.reais.mercado) : null].filter(Boolean).join(' · ') || undefined}
            aoTocar={() => router.navigate('/historico')}
          />
        </CartaoVidro>
      </View>
      <View ref={alvo('financas')}>
        {rotuloDaParte('Finanças', r.resumo.contas.total ? `${quando} no Homya: ${r.resumo.contas.noPrazo} de ${r.resumo.contas.total} ${r.resumo.contas.frase} homya.app` : undefined)}
        <CartaoVidro>
          {r.resumo.contas.total ? (
            <LinhaSeda
              titulo={`${r.resumo.contas.noPrazo} de ${r.resumo.contas.total} ${r.resumo.contas.frase}`}
              detalhe={(() => {
                const falta = r.resumo.contas.lista.filter(c => !c.paga);
                return falta.length ? `falta ${falta.map(c => c.titulo).slice(0, 2).join(' e ')}` : r.resumo.reais.contas ? `${brl(r.resumo.reais.contas)} em contas pagas` : undefined;
              })()}
              aoTocar={() => router.navigate('/financas')}
            />
          ) : (
            <LinhaSeda titulo="Nenhuma conta da casa no período" />
          )}
          {/* a virada do mês (Finanças completa, lote 3): no mês que fechou, os limites para o mês novo */}
          {ehMesQueFechou ? (
            <View style={{ marginTop: ESPACO_SEDA[3] }}>
              <BotaoSeda titulo={`Preparar ${nomeMes(mesChave())}`} contorno onPress={() => router.push('/financas/virada')} />
            </View>
          ) : null}
        </CartaoVidro>
      </View>
      {r.resumo.ideia ? (
        <CartaoVidro estilo={{ marginTop: ESPACO_SEDA[4] }}>
          <View style={s.ideia}>
            <Mya tamanho={tam(28)} />
            <Text style={[s.ideiaTexto, { color: cores.texto }]}>{r.resumo.ideia.texto}</Text>
          </View>
        </CartaoVidro>
      ) : null}
    </View>
  ) : (
    <CartaoVidro>
      <LinhaSeda titulo={p.tipo === 'semana' ? 'Nada da casa nesta semana' : 'Nada da casa neste mês'} detalhe="Tarefas, contas e mercado aparecem aqui quando acontecem." />
    </CartaoVidro>
  );

  return (
    <Tela titulo="Resumo" voltar={voltar} aba={parte === 'pessoal' ? 'eu' : parte === 'financas' ? 'financas' : parte === 'compras' ? 'compras' : parte === 'casa' ? 'casa' : 'index'} rolagem={rolagem}>
      <View style={{ marginBottom: ESPACO_SEDA[3] }}>
        <AbasSeda rotulo="Período" opcoes={[['semana', 'Semana'], ['mes', 'Mês']]} valor={tipo} aoMudar={mudarTipo} />
      </View>
      {/* as setas do período na linha da data (a da frente some no período que está correndo) */}
      <View style={s.periodo}>
        <Pressable accessibilityRole="button" accessibilityLabel="Período anterior" onPress={() => setEscolhido(periodoAnterior(p))} style={s.seta}>
          <ChevronLeft color={cores.texto} size={tam(22)} strokeWidth={2} />
        </Pressable>
        <Text style={[s.periodoTexto, { color: cores.texto }]} accessibilityLiveRegion="polite">
          {!prox ? (p.tipo === 'semana' ? 'Esta semana' : 'Este mês') : r?.resumo.rotulo ?? ''}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Próximo período" disabled={!prox} onPress={() => prox && setEscolhido(prox)} style={[s.seta, !prox && { opacity: 0 }]}>
          <ChevronRight color={cores.texto} size={tam(22)} strokeWidth={2} />
        </Pressable>
      </View>

      {/* a casa é análise: no Grátis, a prévia do Plus com os números dela (todo convite mostra a perda, Gus 06/12/2026) */}
      {gratis && r ? (
        <PreviaPlus titulo="O resumo da casa" motivo="O resumo da casa (quem fez o quê, as contas e o mercado) é do Homya Plus." perda={previaDoGratis(r.resumo)}>
          {casa}
        </PreviaPlus>
      ) : (
        casa
      )}

      {/* o Pessoal, só seu: a semana e o mês dos seus hábitos (o que era a página Sua semana) */}
      {ctx ? (
        <View ref={alvo('pessoal')} style={{ marginTop: ESPACO_SEDA[2] }}>
          {rotuloDaParte('Pessoal · só você vê')}
          {p.tipo === 'semana' ? (
            <Semana semTrocar w={p.de} c={ctx} atual={p.de} aoTrocar={() => {}} aoAbrir={id => router.navigate({ pathname: '/habito/[id]', params: { id, de: 'resumo' } })} />
          ) : (
            <PreviaPlus titulo="O resumo do seu mês" motivo="O resumo do mês, com as tarefas, os dias ativos e cada hábito, é do Homya Plus.">
              <Mes semTrocar k={p.de} c={ctx} atual={p.de} aoTrocar={() => {}} aoAbrir={id => router.navigate({ pathname: '/habito/[id]', params: { id, de: 'resumo' } })} />
            </PreviaPlus>
          )}
        </View>
      ) : null}
    </Tela>
  );
}

const s = StyleSheet.create({
  periodo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: ESPACO_SEDA[3] },
  periodoTexto: { flex: 1, textAlign: 'center', fontSize: tam(17), fontFamily: FONTE.media },
  seta: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  rotulo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: ESPACO_SEDA[4], marginBottom: ESPACO_SEDA[2], marginHorizontal: ESPACO_SEDA[1], minHeight: 44 },
  rotuloTexto: { fontSize: tam(13), letterSpacing: tam(0.8), textTransform: 'uppercase', fontFamily: FONTE.media },
  compartilhar: { width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' },
  numeroLinha: { flexDirection: 'row', alignItems: 'baseline', gap: ESPACO_SEDA[2], marginBottom: ESPACO_SEDA[2] },
  numero: { fontSize: tam(34), fontFamily: FONTE.leve, letterSpacing: -tam(0.6) },
  numeroSub: { flex: 1, fontSize: tam(15), fontFamily: FONTE.regular },
  ideia: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3] },
  ideiaTexto: { flex: 1, fontSize: tam(16), lineHeight: tam(22), fontFamily: FONTE.regular },
});
