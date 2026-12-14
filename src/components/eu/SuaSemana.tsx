/* Sua semana e Seu mês (js/mes.js do PWA), as partes da página /eu/semana: as setas para o período anterior.
   A semana: o texto da IA (DEC-M-054, no lugar de Produtiva/Mais ou menos/Procrastinei), uma dica, as tarefas feitas, no prazo e o
   tempo, e cada hábito comparado com a semana anterior. O mês: tarefas, dias com registro, o destaque e os hábitos.
   No Grátis (Gus, 25/10), a semana é livre e as semanas dos meses anteriores, o gráfico das semanas, a comparação com a semana
   anterior e o Seu mês são do Plus. */
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { Barras, Bloco, Blocos, Grupo, Icone, Linha, Texto, Divisoria } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { anterior, inicio, proximo, type Ctx } from '@/dados/regras/habitos';
import { faixaDaSemana, minutosTexto, seuMes, suaSemana, type LinhaHabito } from '@/dados/regras/habitos/mes';
import { ligacoesDaSemana, semanaEmDia, semanasEmDia, seuRitmo } from '@/dados/regras/habitos/produtividade';
import { CartaoVidro } from '@/components/ui/Seda';
import { curto, deYmd, somarDias, somarMeses } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { LinhaDescoberta } from './AnaliseHabito';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { iconeDo } from './IconeHabito';
import { LinhaPlus, PreviaPlus, useTravas } from './Plus';
import { SemanaComIA } from './SemanaComIA';

export type Periodo = 'w' | 'm';

/* o período e as setas (a seta da frente some no período atual) */
function Trocar({ nome, aoAntes, aoDepois }: { nome: string; aoAntes: (() => void) | null; aoDepois: (() => void) | null }) {
  const seta = (ic: typeof ChevronLeft, rot: string, fn: (() => void) | null) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rot}
      disabled={!fn}
      onPress={fn ?? undefined}
      className={`min-h-toque min-w-toque items-center justify-center ${fn ? '' : 'opacity-0'}`}>
      <Icone icone={ic} tamanho={22} />
    </Pressable>
  );
  return (
    <View className="mb-5 flex-row items-center justify-between">
      {seta(ChevronLeft, 'Período anterior', aoAntes)}
      <Texto estilo="botao" className="flex-1 text-center" accessibilityLiveRegion="polite">
        {nome}
      </Texto>
      {seta(ChevronRight, 'Próximo período', aoDepois)}
    </View>
  );
}

function Habitos({ linhas, aoAbrir }: { linhas: LinhaHabito[]; aoAbrir: (id: string) => void }) {
  if (!linhas.length) return null;
  return (
    <Grupo rotulo="Hábitos">
      {linhas.map(r => (
        <Linha key={r.g.id} titulo={r.g.title} icone={iconeDo(r.g.kind)} detalhe={r.detalhe} valor={r.valor} aoTocar={() => aoAbrir(r.g.id)} />
      ))}
    </Grupo>
  );
}

/* semTrocar: dentro do Resumo (DEC-M-190), as setas do período são as da página */
export function Semana({ w, c, atual, aoTrocar, aoAbrir, semTrocar }: { w: string; c: Ctx; atual: string; aoTrocar: (k: string) => void; aoAbrir: (id: string) => void; semTrocar?: boolean }) {
  const { dados } = useDados();
  const travas = useTravas();
  const S = suaSemana(w, c, dados.notasSemana);
  /* no Grátis, a seta para antes do mês atual (a semana que começou no mês anterior ainda abre) */
  const travada = !S.primeira && !!travas.histDesde && proximo('week', anterior('week', w)) <= travas.histDesde;
  const E = semanasEmDia(c, w);
  const ritmo = seuRitmo(c, w),
    juntos = ligacoesDaSemana(c, w);
  const anotados = S.linhas.length;
  /* a perda (DEC-M-063): o que já está pronto com os dados da semana, sem culpa */
  const perda =
    S.n || anotados
      ? `Nesta semana você fez ${S.n} ${S.n === 1 ? 'tarefa' : 'tarefas'}${anotados ? ` e anotou ${anotados} ${anotados === 1 ? 'hábito' : 'hábitos'}` : ''}. O Plus já calculou a sua nota da semana${ritmo.some(r => r.id === 'melhor') ? ', o seu melhor dia' : ritmo.length ? ', o seu ritmo' : ''}${juntos.length ? ' e o que se liga com o quê' : ''}.`
      : undefined;
  return (
    <View>
      {semTrocar ? null : <Trocar
        nome={S.cur ? 'Esta semana' : faixaDaSemana(w)}
        aoAntes={S.primeira || travada ? null : () => aoTrocar(anterior('week', w))}
        aoDepois={w < atual ? () => aoTrocar(proximo('week', w)) : null}
      />}
      {/* "Como foi a semana?" saiu (Gus 06/12/2026, DEC-M-054): no lugar, a semana escrita pela IA */}
      <View className="mb-5">
        <SemanaComIA w={w} atual={atual} />
      </View>
      {S.dica ? (
        <Texto estilo="detalhe" tom="suave" className="mb-5 ml-2">
          {S.dica}
        </Texto>
      ) : null}
      {/* o painel da semana é análise: no Grátis, todo ele fica na prévia do Plus (Gus 10/12/2026, DEC-M-063) */}
      <PreviaPlus titulo="O painel da sua semana" motivo="O painel da semana (a nota, o seu ritmo e o que se liga com o quê) é do Homya Plus." perda={perda} altura={travas.graficos ? 560 : undefined}>
        <View>
          <NotaDaSemana E={E} />
          <CartaoVidro estilo={{ marginBottom: tam(14) }}>
            <View style={{ flexDirection: 'row', gap: tam(10) }}>
              <Numero valor={String(S.n)} rotulo={S.min ? `tarefas feitas, ${minutosTexto(S.min)}` : 'tarefas feitas'} />
              <Numero valor={S.noPrazo == null ? '—' : `${S.noPrazo}%`} rotulo="no prazo" />
              <Numero valor={E.atual.habitos.de ? `${E.atual.habitos.no} de ${E.atual.habitos.de}` : '—'} rotulo="hábitos no alvo" />
            </View>
          </CartaoVidro>
          {S.frase ? (
            <Texto estilo="detalhe" className="mb-3 ml-2">
              {S.frase}
            </Texto>
          ) : null}
          {S.atrasadas ? (
            <Texto estilo="detalhe" tom="atencao" className="mb-4 ml-2">
              {`${S.atrasadas} tarefa${S.atrasadas > 1 ? 's' : ''} atrasada${S.atrasadas > 1 ? 's' : ''} para a próxima semana.`}
            </Texto>
          ) : null}
          {ritmo.length ? (
            <>
              <Divisoria titulo="Seu ritmo" />
              <CartaoVidro estilo={{ marginBottom: tam(14) }}>
                {ritmo.map((d, i) => (
                  <LinhaDescoberta key={d.id} d={d} primeira={i === 0} />
                ))}
              </CartaoVidro>
            </>
          ) : null}
          {juntos.length ? (
            <>
              <Divisoria titulo="O que se liga com o quê" />
              <CartaoVidro estilo={{ marginBottom: tam(6) }}>
                {juntos.map((d, i) => (
                  <LinhaDescoberta key={d.id} d={d} primeira={i === 0} />
                ))}
              </CartaoVidro>
              <Texto estilo="detalhe" tom="suave" className="mb-5 ml-2">
                Só aparece o que se repetiu várias vezes. Mostra o que anda junto, não quer dizer que um causa o outro.
              </Texto>
            </>
          ) : null}
          <Habitos linhas={S.linhas} aoAbrir={aoAbrir} />
        </View>
      </PreviaPlus>
      {travada ? <LinhaPlus titulo="As semanas anteriores com o Plus" motivo={FRASE_HISTORICO} /> : null}
    </View>
  );
}

/* a nota da semana: a % em dia, a diferença para a anterior e as 8 semanas */
function NotaDaSemana({ E }: { E: ReturnType<typeof semanasEmDia> }) {
  const { cores } = useSeda();
  if (E.atual.pct == null) return null;
  const um = E.mudou;
  return (
    <CartaoVidro estilo={{ marginBottom: tam(14) }}>
      <Text style={[st.rotulo, { color: cores['texto-suave'] }]}>SUA SEMANA EM DIA</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: tam(12), marginTop: tam(6) }}>
        <Text style={[st.grande, { color: cores.texto }]}>{E.atual.pct}%</Text>
        {um ? (
          <Text style={[st.detalhe, { color: um > 0 ? cores.ok : cores.alerta }]}>{/* sem "pontos", a palavra do jogo (DEC-M-180): de quanto para quanto */ `${um > 0 ? '▲ subiu' : '▼ caiu'} de ${E.atual.pct - um}% para ${E.atual.pct}% desde a semana passada`}</Text>
        ) : null}
      </View>
      <Text style={[st.detalhe, { color: cores['texto-suave'], marginTop: tam(4) }]}>
        Junta as tarefas feitas no prazo e os hábitos no ritmo do alvo. Quanto mais perto de 100%, mais a semana saiu como você planejou.
      </Text>
      <View style={{ marginTop: tam(12) }}>
        <Barras
          itens={E.lista.map(x => ({ rotulo: `${deYmd(x.w).getDate()}/${deYmd(x.w).getMonth() + 1}`, v: x.pct ?? 0, dica: `Semana de ${curto(x.w)}: ${x.pct == null ? 'sem nada' : `${x.pct}% em dia`}`, destaque: x.w === E.atual.w }))}
          rotulo="Semana em dia, últimas 8 semanas"
          inicial={7}
        />
      </View>
    </CartaoVidro>
  );
}

/* o relatório do mês (DEC-M-063): a média das semanas em dia do mês e o que se ligou com o quê na última delas */
function NotaDoMes({ k, c }: { k: string; c: Ctx }) {
  const { cores } = useSeda();
  const fim = somarMeses(k, 1);
  const ws: string[] = [];
  for (let w = inicio('week', k); w < fim && w <= c.hoje; w = somarDias(w, 7)) if (somarDias(w, 6) >= k) ws.push(w);
  const pcts = ws.map(w => semanaEmDia(c, w).pct).filter((x): x is number => x != null);
  if (!pcts.length) return null;
  const m = Math.round(pcts.reduce((a, x) => a + x, 0) / pcts.length);
  const juntos = ligacoesDaSemana(c, ws[ws.length - 1]);
  return (
    <>
      <CartaoVidro estilo={{ marginBottom: tam(14) }}>
        <Text style={[st.rotulo, { color: cores['texto-suave'] }]}>SEU MÊS EM DIA</Text>
        <Text style={[st.grande, { color: cores.texto, marginTop: tam(6) }]}>{m}%</Text>
        <Text style={[st.detalhe, { color: cores['texto-suave'] }]}>
          {`A média das ${pcts.length} ${pcts.length === 1 ? 'semana' : 'semanas'} do mês. A melhor foi de ${Math.max(...pcts)}%.`}
        </Text>
      </CartaoVidro>
      {juntos.length ? (
        <CartaoVidro estilo={{ marginBottom: tam(14) }}>
          <Text style={[st.rotulo, { color: cores.marca }]}>O QUE SE LIGOU COM O QUÊ</Text>
          {juntos.map((d, i) => (
            <LinhaDescoberta key={d.id} d={d} primeira={i === 0} />
          ))}
        </CartaoVidro>
      ) : null}
    </>
  );
}

function Numero({ valor, rotulo }: { valor: string; rotulo: string }) {
  const { cores } = useSeda();
  return (
    <View style={{ flex: 1 }} accessible accessibilityLabel={`${rotulo}: ${valor}`}>
      <Text style={[st.medio, { color: cores.texto }]} numberOfLines={1} adjustsFontSizeToFit>
        {valor}
      </Text>
      <Text style={[st.detalhe, { color: cores['texto-suave'] }]}>{rotulo}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  rotulo: { fontSize: tam(12), letterSpacing: tam(1.4), fontFamily: FONTE.semi },
  grande: { fontSize: tam(44), lineHeight: tam(50), fontFamily: FONTE.media },
  medio: { fontSize: tam(22), lineHeight: tam(28), fontFamily: FONTE.media },
  detalhe: { fontSize: tam(14), lineHeight: tam(19), fontFamily: FONTE.media },
});

export function Mes({ k, c, atual, aoTrocar, aoAbrir, semTrocar }: { k: string; c: Ctx; atual: string; aoTrocar: (k: string) => void; aoAbrir: (id: string) => void; semTrocar?: boolean }) {
  const M = seuMes(k, c);
  return (
    <View>
      {semTrocar ? null : <Trocar
        nome={M.R.cur ? 'Este mês' : `${M.nome[0].toUpperCase()}${M.nome.slice(1)} de ${M.ano}`}
        aoAntes={M.primeiro ? null : () => aoTrocar(anterior('month', k))}
        aoDepois={k < atual ? () => aoTrocar(proximo('month', k)) : null}
      />}
      <NotaDoMes k={k} c={c} />
      <Blocos>
        <Bloco className="w-[48.25%]" rotulo="Tarefas feitas" valor={String(M.tarefas.n)} detalhe={M.tarefas.pts ? `${M.tarefas.pts} pts` : undefined} />
        <Bloco className="w-[48.25%]" rotulo="Dias ativos" valor={String(M.dias)} detalhe="com tarefa ou registro" />
      </Blocos>
      {M.destaque ? (
        <Texto estilo="detalhe" className="mb-5 ml-2">
          {M.destaque}
        </Texto>
      ) : null}
      <Habitos linhas={M.linhas} aoAbrir={aoAbrir} />
      <Divisoria titulo="Tarefas por mês" />
      <Barras
        key={k}
        itens={M.barras}
        rotulo="Tarefas feitas nos últimos 4 meses"
        inicial={Math.max(
          0,
          M.barras.findIndex(b => b.destaque),
        )}
      />
    </View>
  );
}
