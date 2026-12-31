/* Casa › Quem fez o quê, uma página (Gus, 25/10): as tarefas da semana, quem fez (a semana ou o mês de cada um; tocar abre a página da
   pessoa), as últimas da casa e, no Plus, as tarefas por dia e a divisão entre quem mora. O Tempo gasto, os quadros de número, as mais
   feitas e as semanas da casa saíram na DEC-M-255 (as semanas moram em Pontos). As contas moram em regras/pontos.ts. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { PreviaPlus, SetaMesAnterior, useTravas } from '@/components/eu/Plus';
import { Anel, Barras, CaixaDoIcone, corDaFatia, Grupo, Icone, Linha, Rosca, AbasSeda, Texto } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useCasa, useCtxCasa } from '@/dados/casa';
import { TempoNasTarefas } from '@/components/casa/TempoNasTarefas';
import { JanelaVoto } from '@/components/casa/Janelas';
import { LinhaEvento, useEventosDaCasa } from '@/components/casa/NaCasa';
import type { Voto } from '@/dados/regras/casa';
import { cartaoDaSemana } from '@/dados/regras/casaSeda';
import { useJogo } from '@/dados/pontos';
import { fmtPct, pcts, periodoDeQuemFez, quemFez, quemFezAgora } from '@/dados/regras/pontos';
import { curto, deYmd, DIAS_SEMANA } from '@/lib/datas';
import { useTema } from '@/tema/TemaProvider';
import { degradeDe, type Cor } from '@/tema/tokens';

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/* a semana da casa, para a linha de Mais da Casa e para a página: a mesma conta do cartão da Casa (Gus 13/12/2026, escolha A do pente
   fino: "em dia" é uma medida só, as tarefas feitas na semana, sem contas nem compras, que são de Finanças e de Compras) */
export function useEmDia() {
  const ctx = useCtxCasa();
  return useMemo(() => (ctx ? cartaoDaSemana(ctx) : null), [ctx]);
}

export function PaginaQuemFez() {
  return (
    <Tela titulo="Quem fez o quê" voltar={['Casa', '/casa']} aba="casa">
      <Inicio />
    </Tela>
  );
}

function Inicio() {
  const ctx = useCtxCasa();
  const { jogo } = useJogo();
  const { cores } = useTema();
  const E = useEmDia();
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
      {E && E.total ? (
        <Grupo brilho rotulo="Tarefas da semana" nota={E.atrasadas ? `${plural(E.atrasadas, 'atrasada', 'atrasadas')}` : 'Nada atrasado'}>
          <View className="flex-row items-center gap-4 px-4 py-4">
            <Anel pct={E.feitas / E.total} meio={`${E.feitas} de ${E.total}`} rotulo={`Tarefas da semana: ${E.feitas} de ${E.total} feitas`} tamanho={72} />
            <View className="flex-1">
              <Texto estilo="detalhe" tom="suave">
                {E.total - E.feitas ? `${plural(E.total - E.feitas, 'falta', 'faltam')} até domingo` : 'Tudo feito nesta semana'}
              </Texto>
            </View>
          </View>
        </Grupo>
      ) : null}
      {varias ? <SemanaDeCada p={p} faixa={P} /> : null}
      <TempoNasTarefas />
      {/* o que aconteceu na casa, do mais novo ao mais antigo, com a votação aberta (a página "Na casa" juntou-se a esta: Gus
          14/12/2026, coerência: três lugares mostravam quem fez o quê) */}
      <UltimasNaCasa />

      {Q.n ? (
      <PreviaPlus titulo="Tarefas por dia e a divisão da casa" motivo="Os gráficos da casa são do Homya Plus." altura={420}>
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

      </PreviaPlus>
      ) : null}
    </>
  );
}
/* as últimas da casa (o antigo "Na casa"): quem, o quê, há quanto tempo e onde; a votação com o botão Votar */
const ULTIMAS = 5;
function UltimasNaCasa() {
  const { ctx } = useCasa();
  const eventos = useEventosDaCasa();
  const [voto, setVoto] = useState<Voto | null>(null);
  const [todas, setTodas] = useState(false);
  const mais = eventos.length - ULTIMAS;
  if (!ctx || !eventos.length) return null;
  return (
    <>
      <Grupo rotulo="Na casa">
        {(todas ? eventos : eventos.slice(0, ULTIMAS)).map(e => (
          <LinhaEvento key={e.id} e={e} ctx={ctx} aoVotar={setVoto} />
        ))}
        {mais > 0 && !todas ? <Linha titulo={`Ver mais ${mais}`} aoTocar={() => setTodas(true)} /> : null}
      </Grupo>
      <JanelaVoto voto={voto} aoFechar={() => setVoto(null)} />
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
