/* Casa › Quem fez o quê, uma página (Gus, 25/10; a página "stats" do PWA, js/stats.js): a Casa em dia (quanto da casa está em dia
   agora, por área), a Harmonia e o Tempo gasto (abrem numa janela), a semana ou o mês de agora de cada um (livre; tocar abre a página
   da pessoa) e, no fim, o acompanhamento do Plus: o período de 1 semana, 15 ou 30 dias com os números, as tarefas por dia (uma cor
   por pessoa), a divisão entre quem mora, as tarefas mais feitas e as semanas da casa. As contas moram em regras/pontos.ts. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, ChevronRight, HeartHandshake, Timer } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { PreviaPlus, SetaMesAnterior, useTravas } from '@/components/eu/Plus';
import { Anel, Barra, Barras, Bloco, Blocos, CaixaDoIcone, corDaFatia, Grupo, Icone, Janela, Linha, Rosca, AbasSeda, Texto, Vazio, Divisoria } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCtxCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { useHarmonia, useJogo, usePode, useSemanas } from '@/dados/pontos';
import { ESTAGIOS, GANHO, casaEmDia, fmtPct, historicoDeSemanas, pcts, periodoDeQuemFez, quemFez, quemFezAgora } from '@/dados/regras/pontos';
import { fmtMin, tempoGasto, type PeriodoTempo } from '@/dados/regras/tarefas';
import { curto, deYmd, DIAS_SEMANA, hojeStr } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';
import { degradeDe, type Cor } from '@/tema/tokens';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const COR_DA_AREA: Record<string, Cor> = { tarefas: 'grafico-1', contas: 'grafico-3', compras: 'grafico-4' };

/* a Casa em dia, para a linha da Casa (o valor) e para a página */
export function useEmDia() {
  const ctx = useCtxCasa();
  const { dados } = useDados();
  const { dep, pode } = usePode();
  return useMemo(() => {
    if (!ctx) return null;
    const quando = new Map(dados.idas.map(p => [p.id, p.created_at || p.purchased_on + 'T12:00:00']));
    const comprados = dados.itensIdas.map(i => ({ title: i.title, em: quando.get(i.purchase_id) ?? '' }));
    return casaEmDia(ctx, { contas: dados.contas, pagamentos: dados.pagamentos, estoque: dados.estoque, comprados, veContas: !dep || pode('bills') });
    // pode muda junto com dep (os membros)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx, dados.idas, dados.itensIdas, dados.contas, dados.pagamentos, dados.estoque, dep]);
}

/* a página (Gus, 25/10): a Casa em dia, quem mora com a semana de cada um e o acompanhamento; Harmonia e Tempo gasto abrem numa janela */
export function PaginaQuemFez() {
  const [janela, setJanela] = useState<'harmonia' | 'tempo' | null>(null);
  const fechar = () => setJanela(null);
  return (
    <Tela titulo="Quem fez o quê" voltar={['Casa', '/casa']} aba="casa">
      <Inicio aoHarmonia={() => setJanela('harmonia')} aoTempo={() => setJanela('tempo')} />
      <Janela aberta={janela === 'harmonia'} titulo="Harmonia" aoFechar={fechar}>
        {janela === 'harmonia' ? <PaginaHarmonia /> : null}
      </Janela>
      <Janela aberta={janela === 'tempo'} titulo="Tempo gasto" aoFechar={fechar}>
        {janela === 'tempo' ? <PaginaTempo /> : null}
      </Janela>
    </Tela>
  );
}

function Inicio({ aoHarmonia, aoTempo }: { aoHarmonia: () => void; aoTempo: () => void }) {
  const ctx = useCtxCasa();
  const { dados } = useDados();
  const { jogo } = useJogo();
  const { cores } = useTema();
  const E = useEmDia();
  const H = useHarmonia();
  const S = useSemanas();
  /* um período só na página (Gus, 26/10): a semana (de segunda) ou o mês de agora valem para Quem fez e para o Acompanhamento,
     para os números baterem (antes eram "Esta semana" em cima e "1 semana" corrida embaixo) */
  const [p, setP] = useState<'semana' | 'mes'>('semana');
  /* as setas passam para a semana ou o mês anterior (Gus 02/11: só dava para ver o de agora); trocar Semana · Mês volta ao de agora */
  const [k, setK] = useState(0);
  const travas = useTravas();
  const P = useMemo(() => (ctx ? periodoDeQuemFez(ctx.hoje, p, k) : null), [ctx, p, k]);
  const Q = useMemo(() => (ctx && P ? quemFez(ctx, P.dias, jogo, P.ate) : null), [ctx, P, jogo]);
  if (!ctx || !Q || !P) return null;
  const antes = periodoDeQuemFez(ctx.hoje, p, k - 1);
  const trancado = !!travas.histDesde && antes.de < travas.histDesde;
  const varias = ctx.membros.length > 1;
  const nome = (u: string) => (u === ctx.eu ? 'Você' : (ctx.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const n = P.dias;
  const barras = Q.porDia.map((d, i) => ({
    rotulo: p === 'semana' ? DIAS_SEMANA[deYmd(d.dia).getDay()].slice(0, 1).toUpperCase() : i % 5 === (n - 1) % 5 ? String(deYmd(d.dia).getDate()) : '',
    v: d.n,
    dica: `${curto(d.dia)}: ${plural(d.n, 'tarefa', 'tarefas')}`,
    partes: varias ? d.por.map((v, j) => ({ v, cor: j + 1 })) : undefined,
  }));
  const quem = Q.por.filter(x => x.n > 0);
  const fatias = pcts(
    quem.map(x => x.n),
    1,
  );
  const semanas = S ? historicoDeSemanas(ctx, S.map, 8).reverse() : [];
  const semana = tempoGasto(dados.conclusoes, ctx.membros, 'semana', hojeStr(), ctx.eu);
  return (
    <>
      {/* Semana · Mês logo abaixo do título, como nas outras telas Seda (varredura, Gus 04/12) */}
      <View className="mb-3">
        <AbasSeda
          rotulo="Período"
          opcoes={[
            ['semana', 'Semana'],
            ['mes', 'Mês'],
          ]}
          valor={p}
          aoMudar={v => (setP(v), setK(0))}
        />
        <View className="mt-2 flex-row items-center">
          <SetaMesAnterior trancado={trancado} pode={k > P.minK} aoTocar={() => setK(k - 1)} rotulo={p === 'semana' ? 'Semana anterior' : 'Mês anterior'} />
          <Texto estilo="botao" className="flex-1 text-center" accessibilityLiveRegion="polite">
            {P.nome}
          </Texto>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={p === 'semana' ? 'Próxima semana' : 'Próximo mês'}
            disabled={k >= 0}
            onPress={() => setK(k + 1)}
            className={`min-h-toque min-w-toque items-center justify-center ${k < 0 ? '' : 'opacity-0'}`}>
            <Icone icone={ChevronRight} tamanho={22} />
          </Pressable>
        </View>
      </View>
      {E && E.areas.length ? (
        <Grupo brilho rotulo="Casa em dia" nota={E.frase}>
          <View className="flex-row items-center gap-4 px-4 py-4">
            <Anel pct={E.pct / 100} meio={`${E.pct}%`} rotulo={`Casa em dia: ${E.pct}%`} tamanho={72} />
            <View className="flex-1 gap-3">
              {E.areas.map(a => (
                <View key={a.k}>
                  <View className="mb-1 flex-row">
                    <Texto estilo="detalhe" className="flex-1 font-semi">
                      {a.nome}
                    </Texto>
                    <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                      {a.porque}
                    </Texto>
                  </View>
                  <Barra pct={a.p} rotulo={`${a.nome}: ${Math.round(a.p * 100)}% em dia, ${a.porque}`} cor={COR_DA_AREA[a.k]} />
                </View>
              ))}
            </View>
          </View>
        </Grupo>
      ) : null}
      <Grupo>
        {jogo && H && varias ? <Linha icone={HeartHandshake} titulo="Harmonia" valor={ESTAGIOS[H.nivel][1]} aoTocar={aoHarmonia} /> : null}
        <Linha icone={Timer} titulo="Tempo gasto" valor={semana.total ? `${fmtMin(semana.total)} na semana` : undefined} aoTocar={aoTempo} />
      </Grupo>

      {varias ? <SemanaDeCada p={p} faixa={P} /> : null}

      <Divisoria titulo="Acompanhamento" />
      <PreviaPlus titulo="Tarefas por dia, divisão e semanas da casa" motivo="Quem fez o quê e os gráficos da casa são do Homya Plus." altura={460}>
          <Blocos>
            <Bloco className="w-[48.25%]" rotulo="Tarefas feitas" valor={String(Q.n)} detalhe={`em ${plural(Q.diasComTarefa, 'dia', 'dias')}`} />
            <Bloco className="w-[48.25%]" rotulo="No prazo" valor={Q.n ? fmtPct(Q.noPrazo) : '–'} detalhe={Q.atrasadas ? plural(Q.atrasadas, 'atrasada agora', 'atrasadas agora') : 'nada atrasado'} />
            {jogo ? <Bloco className="w-[48.25%]" quente rotulo="Pontos" valor={String(Q.pts)} detalhe="da casa no período" /> : null}
            <Bloco className="w-[48.25%]" quente={!jogo} rotulo="Por dia" valor={Q.media.toFixed(1).replace('.', ',')} detalhe="tarefas, em média" />
          </Blocos>

          {Q.n ? (
            <Grupo brilho rotulo="Tarefas por dia">
              <View className="px-4 py-3">
                <Barras itens={barras} media={Q.media} rotulo={`Tarefas por dia: ${P.nome.toLowerCase()}`} />
                {varias ? (
                  <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                    {ctx.membros.map((m, j) => (
                      <View key={m.user_id} className="flex-row items-center gap-1.5">
                        <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: corDaFatia(cores, j) }} />
                        <Texto estilo="detalhe" tom="suave">
                          {nome(m.user_id)}
                        </Texto>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            </Grupo>
          ) : null}

          {varias && quem.length ? (
            <Grupo brilho rotulo="Divisão" nota={equilibrio(fatias)}>
              <View className="flex-row items-center gap-4 px-4 py-4">
                <Rosca
                  tamanho={112}
                  centro={String(Q.tot)}
                  sub="tarefas"
                  rotulo={quem.map((x, i) => `${nome(x.m.user_id)}: ${fmtPct(fatias[i])}`).join(', ')}
                  fatias={quem.map(x => {
                    const j = ctx.membros.indexOf(x.m);
                    return { v: x.n, cor: corDaFatia(cores, j), deg: degradeDe(cores, `grafico-${(j % 5) + 1}` as Cor) };
                  })}
                />
                <View className="flex-1 gap-2">
                  {quem.map((x, i) => (
                    <View key={x.m.user_id}>
                      <View className="flex-row items-center gap-1.5">
                        <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: corDaFatia(cores, ctx.membros.indexOf(x.m)) }} />
                        <Texto estilo="detalhe" className="flex-1 font-semi" numberOfLines={1}>
                          {nome(x.m.user_id)}
                        </Texto>
                        <Texto estilo="detalhe" tom="suave">
                          {fmtPct(fatias[i])}
                        </Texto>
                      </View>
                      <Texto estilo="detalhe" tom="suave" numberOfLines={1} className="ml-4">
                        {[plural(x.n, 'tarefa', 'tarefas'), jogo ? `${x.p} pts` : null, x.maisFeita].filter(Boolean).join(' · ')}
                      </Texto>
                    </View>
                  ))}
                </View>
              </View>
            </Grupo>
          ) : null}

          {Q.top5.length ? (
            <Grupo rotulo="Mais feitas">
              {Q.top5.map(([t, v]) => (
                <Linha key={t} titulo={t} valor={`${v}×`} />
              ))}
            </Grupo>
          ) : null}

          {jogo && semanas.length ? (
            <Grupo brilho="quente" rotulo="Semanas da casa" nota="A linha cheia é o desafio desta semana; a tracejada, a média das 8.">
              <View className="px-4 py-3">
                <Barras
                  itens={semanas.map(w => ({
                    rotulo: w.atual ? 'Esta' : curto(w.ws),
                    v: w.pts,
                    dica: `Semana de ${curto(w.ws)}: ${w.pts} de ${w.meta} pts${w.batida ? ' · desafio cumprido' : ''}`,
                  }))}
                  media={semanas.reduce((s, w) => s + w.pts, 0) / semanas.length}
                  alvo={semanas.at(-1)?.meta}
                  rotulo="Pontos da casa nas últimas 8 semanas"
                />
              </View>
            </Grupo>
          ) : null}
      </PreviaPlus>
    </>
  );
}
/* livre: a semana ou o mês escolhido de cada um; tocar abre a página da pessoa */
function SemanaDeCada({ p, faixa }: { p: 'semana' | 'mes'; faixa: { de: string; ate: string } }) {
  const ctx = useCtxCasa();
  const router = useRouter();
  const { jogo } = useJogo();
  const L = useMemo(() => (ctx ? quemFezAgora(ctx, p, faixa) : []), [ctx, p, faixa]);
  if (!ctx) return null;
  return (
    <>
      <Grupo rotulo="Quem fez">
        {L.map(x => (
          <Pressable
            key={x.m.user_id}
            accessibilityRole="button"
            accessibilityLabel={`${x.m.user_id === ctx.eu ? 'Você' : x.m.display_name}: ${plural(x.n, 'tarefa', 'tarefas')}${jogo ? `, ${x.p} pontos` : ''}`}
            onPress={() => router.push({ pathname: '/casa/morador/[id]', params: { id: x.m.user_id } })}
            className="min-h-toque flex-row items-center gap-3 px-4 py-2 active:bg-accent">
            <CaixaDoIcone>
              <Avatar nome={x.m.display_name} tamanho={32} foto={x.m.photo} emoji={x.m.avatar} uid={x.m.user_id} />
            </CaixaDoIcone>
            <View className="flex-1">
              <Texto numberOfLines={1}>{x.m.user_id === ctx.eu ? 'Você' : x.m.display_name}</Texto>
              <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                {x.n ? [plural(x.n, 'tarefa', 'tarefas'), x.maisFeita].filter(Boolean).join(' · ') : 'nada feito ainda'}
              </Texto>
            </View>
            {jogo ? <Texto estilo="detalhe" tom="suave">{`${x.p} pts`}</Texto> : null}
            <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} />
          </Pressable>
        ))}
      </Grupo>
    </>
  );
}

/* uma frase sobre a divisão (como o "equilíbrio" do PWA): até 15 pontos de diferença da divisão igual é equilibrado */
function equilibrio(p: number[]) {
  if (p.length < 2) return 'Só uma pessoa fez tarefas no período.';
  const igual = 100 / p.length,
    maior = Math.max(...p.map(v => Math.abs(v - igual)));
  return maior <= 15 ? 'Divisão equilibrada: cada um faz a sua parte.' : 'Divisão desigual: dá para revezar mais as tarefas.';
}

function PaginaHarmonia() {
  const H = useHarmonia();
  if (!H) return null;
  const prox = ESTAGIOS[H.nivel + 1],
    ini = ESTAGIOS[H.nivel][0];
  const u = H.ultima;
  return (
    <>
      <Grupo nota={ESTAGIOS[H.nivel][2]}>
        <View className="gap-3 px-4 py-4">
          <View className="flex-row items-baseline">
            <Texto estilo="titulo" className="flex-1">
              {ESTAGIOS[H.nivel][1]}
            </Texto>
            <Texto estilo="detalhe" tom="suave">{`nível ${H.nivel + 1} de ${ESTAGIOS.length}`}</Texto>
          </View>
          <Barra pct={prox ? (H.h - ini) / (prox[0] - ini) : 1} rotulo={prox ? `${H.h - ini} de ${prox[0] - ini} para ${prox[1]}` : 'Nível máximo'} cor="grafico-2" />
          <Texto estilo="detalhe" tom="suave">
            {prox ? `Faltam ${prox[0] - H.h} para ${prox[1]}` : 'O nível máximo. Agora é manter o brilho.'}
          </Texto>
        </View>
      </Grupo>
      {u ? (
        <Grupo rotulo="Semana passada">
          <Linha
            titulo={u.pct >= 1 ? 'Desafio cumprido' : u.pct >= 0.6 ? 'Perto do desafio' : 'Abaixo do desafio'}
            detalhe={`${u.pts} pts${u.contas ? ' · contas da casa em dia' : ''}`}
            valor={u.d > 0 ? `+${u.d}` : String(u.d)}
          />
        </Grupo>
      ) : null}
      <Grupo rotulo="Como sobe" nota="O nível conquistado não se perde: a Harmonia nunca cai abaixo do começo do maior nível já alcançado.">
        <Linha titulo="Desafio da semana cumprido" valor={`+${GANHO.batida}`} />
        <Linha titulo="60% do desafio ou mais" valor={`+${GANHO.perto}`} />
        <Linha titulo="Abaixo de 60% do desafio" valor={String(GANHO.abaixo)} />
        <Linha titulo="Contas da casa pagas em dia" valor={`+${GANHO.contas}`} />
      </Grupo>
      <Grupo rotulo="Níveis">
        {ESTAGIOS.map(([p, n, t], i) => (
          <View key={n} className="min-h-toque flex-row items-center gap-3 px-4 py-2" accessible accessibilityLabel={`${n}${i <= H.nivel ? ', conquistado' : ''}: ${t}`}>
            <CaixaDoIcone>
              {i <= H.nivel ? <Icone icone={Check} tamanho={18} cor="success" /> : <Texto estilo="detalhe" tom="suave">{String(i + 1)}</Texto>}
            </CaixaDoIcone>
            <View className="flex-1">
              <Texto className={i === H.nivel ? 'font-semi' : undefined} tom={i > H.nivel ? 'suave' : i === H.nivel ? 'destaque' : 'normal'}>
                {n}
              </Texto>
              <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                {t}
              </Texto>
            </View>
            <Texto estilo="detalhe" tom="suave">
              {String(p)}
            </Texto>
          </View>
        ))}
      </Grupo>
    </>
  );
}

/* Tempo gasto (viewTime do PWA): hoje, semana ou mês, comparado ao mesmo trecho do período anterior; por pessoa, por dia e por tarefa */
function PaginaTempo() {
  const ctx = useCtxCasa();
  const { dados } = useDados();
  const [r, setR] = useState<PeriodoTempo>('semana');
  const T = useMemo(() => (ctx ? tempoGasto(dados.conclusoes, ctx.membros, r, hojeStr(), ctx.eu) : null), [ctx, dados.conclusoes, r]);
  if (!ctx || !T) return null;
  const varias = ctx.membros.length > 1;
  const nome = (u: string) => (u === ctx.eu ? 'Você' : (ctx.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const maxT = T.porTarefa[0]?.min || 1;
  return (
    <PreviaPlus titulo="Quanto tempo cada tarefa levou" motivo="O tempo gasto e os gráficos da casa são do Homya Plus." altura={460}>
      <View className="mb-4">
        <AbasSeda
          rotulo="Período"
          opcoes={[
            ['dia', 'Hoje'],
            ['semana', 'Semana'],
            ['mes', 'Mês'],
          ]}
          valor={r}
          aoMudar={setR}
        />
      </View>
      {!T.total ? (
        <Grupo>
          <Vazio icone={Timer} titulo={`Nenhum tempo anotado ${T.nome}`} texto="Abra uma tarefa e comece o cronômetro, ou anote quanto tempo levou ao concluir." />
        </Grupo>
      ) : (
        <>
          <Blocos>
            <Bloco className="w-[48.25%]" quente rotulo={`Tempo ${T.nome}`} valor={fmtMin(T.total)} detalhe={T.comparado} />
            {varias ? <Bloco className="w-[48.25%]" rotulo="Você" valor={fmtMin(T.meu)} detalhe={T.total ? `${fmtPct(T.meu / T.total)} do tempo` : ''} /> : null}
          </Blocos>
          {r !== 'dia' ? (
            <Grupo brilho rotulo="Por dia" nota="Em minutos.">
              <View className="px-2 py-3">
                <Barras
                  rotulo="Minutos em tarefas por dia"
                  itens={T.porDia.map((d, i) => ({
                    rotulo: r === 'semana' ? DIAS_SEMANA[deYmd(d.dia).getDay()].slice(0, 1).toUpperCase() : (i + 1) % 5 === 0 || i === 0 ? String(i + 1) : '',
                    v: d.por.reduce((a, b) => a + b, 0),
                    dica: `${curto(d.dia)}: ${fmtMin(d.por.reduce((a, b) => a + b, 0))}`,
                    partes: varias ? d.por.map((v, j) => ({ v, cor: j + 1 })) : undefined,
                  }))}
                />
              </View>
            </Grupo>
          ) : null}
          {varias && T.porPessoa.length > 1 ? (
            <Grupo rotulo="Por pessoa">
              {T.porPessoa.map(x => (
                <Linha key={x.u} titulo={nome(x.u)} valor={fmtMin(x.min)} />
              ))}
            </Grupo>
          ) : null}
          <Grupo rotulo="Por tarefa" nota={T.comTempo < T.feitas ? `${T.comTempo} de ${T.feitas} tarefas feitas ${T.nome} têm tempo anotado. As outras não entram na conta.` : undefined}>
            {T.porTarefa.slice(0, 8).map((x, i) => (
              <View key={x.titulo} className="gap-1 px-4 py-3">
                <View className="flex-row gap-2">
                  <Texto className="flex-1" numberOfLines={1}>
                    {x.titulo}
                  </Texto>
                  <Texto className="font-semi">{fmtMin(x.min)}</Texto>
                </View>
                <Barra pct={x.min / maxT} rotulo={`${x.titulo}: ${fmtMin(x.min)}`} cor={`grafico-${(i % 5) + 1}` as Cor} />
                <Texto estilo="detalhe" tom="suave">{`${x.n}× · média de ${fmtMin(x.min / x.n)} por vez`}</Texto>
              </View>
            ))}
          </Grupo>
        </>
      )}
    </PreviaPlus>
  );
}
