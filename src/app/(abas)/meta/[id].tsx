/* A página da meta (Gus, 30/10): a capa com o % geral, a data e o porquê; Partes (uma linha por parte, com a barra e o %, que abre
   o que ela já é no app: o objetivo, o projeto, o hábito), Trilha (as paradas do caminho, do que já foi feito ao que falta) e
   Ritmo (o % semana a semana contra a linha ideal e, por parte, se está no ritmo ou perdendo ritmo; o gráfico é do Plus). */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, CircleCheck, ClipboardList, Dumbbell, Flag, Footprints, GraduationCap, PiggyBank, Plus, Repeat, Scale, type LucideIcon } from 'lucide-react-native';

import { Barra, Capa, Grupo, Icone, Linha, Segmentado, Texto, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useMetas } from '@/dados/metas';
import type { Habito } from '@/dados/regras/habitos/base';
import { progressoDaMeta, quandoDaMeta, ritmoDaMeta, trilhaDaMeta, type CfgMeta, type EstadoRitmo, type Fontes, type LeituraParte } from '@/dados/regras/metas';
import { PreviaPlus, useTravas } from '@/components/eu/Plus';
import { FioDoAlto } from '@/components/ui/Brilho';
import { degradeDe } from '@/tema/tokens';
import { useTema } from '@/tema/TemaProvider';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg';
import { cn } from '@/lib/cn';
import { hojeStr } from '@/lib/datas';

type Secao = 'partes' | 'trilha' | 'ritmo';

export default function PaginaMeta() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { metas, fontes } = useMetas();
  const [sec, setSec] = useState<Secao>('partes');
  const m = metas.find(x => x.id === id);
  const voltar: [string, '/metas'] = ['Metas', '/metas'];
  if (!m)
    return (
      <Tela titulo="Meta" voltar={voltar} aba="metas">
        <Grupo>
          <Vazio icone={Flag} titulo="Não existe mais" texto="Esta meta foi excluída." />
        </Grupo>
      </Tela>
    );
  return (
    <Tela
      titulo={m.title}
      voltar={voltar}
      aba="metas"
      direita={
        <Pressable accessibilityRole="button" className="min-h-toque justify-center px-2">
          <Texto estilo="botao" tom="destaque">
            Editar
          </Texto>
        </Pressable>
      }>
      <CapaDaMeta m={m} f={fontes} />
      <View className="mb-5">
        <Segmentado
          rotulo="Seções da meta"
          opcoes={[
            ['partes', 'Partes'],
            ['trilha', 'Trilha'],
            ['ritmo', 'Ritmo'],
          ]}
          valor={sec}
          aoMudar={setSec}
        />
      </View>
      {sec === 'partes' ? <Partes m={m} f={fontes} /> : sec === 'trilha' ? <Trilha m={m} f={fontes} /> : <Ritmo m={m} f={fontes} />}
    </Tela>
  );
}

function CapaDaMeta({ m, f }: { m: Habito; f: Fontes }) {
  const P = progressoDaMeta(m, f);
  const q = quandoDaMeta(m.due, hojeStr());
  const porque = (m.cfg as CfgMeta | null)?.porque;
  return (
    <Capa className="mb-5">
      <Texto estilo="rotulo" className="text-capa-texto opacity-75">
        {q ? `${q.ate} · ${q.falta}` : 'Sem data'}
      </Texto>
      <Texto estilo="tituloGrande" className="mt-2 text-capa-texto" numberOfLines={1}>
        {`${Math.round(P.pct * 100)}%`}
      </Texto>
      <View className="mt-3">
        <Barra pct={P.pct} rotulo={`${m.title}: ${Math.round(P.pct * 100)}%`} cor={P.pct >= 1 ? 'success' : 'grafico-1'} sobreCapa />
      </View>
      {porque ? (
        <Texto estilo="detalhe" className="mt-3 text-capa-texto opacity-80" numberOfLines={2}>
          {`Por quê: ${porque}`}
        </Texto>
      ) : null}
    </Capa>
  );
}

const ICONE_DO_TIPO: Record<string, LucideIcon> = { gym: Dumbbell, run: Footprints, study: GraduationCap, number: Scale };
const iconeDa = (x: LeituraParte, f: Fontes): LucideIcon =>
  x.p.k === 'objetivo'
    ? PiggyBank
    : x.p.k === 'projeto'
      ? ClipboardList
      : x.p.k === 'tarefa'
        ? CircleCheck
        : x.p.k === 'marco'
          ? Flag
          : (ICONE_DO_TIPO[f.habitos.find(h => h.id === x.p.id)?.kind ?? ''] ?? Repeat);

function Partes({ m, f }: { m: Habito; f: Fontes }) {
  const router = useRouter();
  const P = progressoDaMeta(m, f);
  return (
    <>
      <Grupo rotulo="O que leva até lá">
        {P.partes.map(x => {
          const pct = Math.round(x.pct * 100);
          return (
            <Pressable
              key={x.p.k + x.p.id}
              accessibilityRole="button"
              accessibilityLabel={`${x.titulo}, ${x.texto}, ${pct}%`}
              onPress={x.rota ? () => router.push(x.rota as never) : undefined}
              className="min-h-toque flex-row items-center gap-3 px-4 py-3">
              <View className="w-6 items-center">
                <Icone icone={iconeDa(x, f)} tamanho={20} cor="destaque" />
              </View>
              <View className="flex-1 gap-1">
                <View className="flex-row items-baseline justify-between gap-2">
                  <Texto className="flex-1" numberOfLines={1}>
                    {x.titulo}
                  </Texto>
                  <Texto estilo="detalhe" className={cn('font-semi', x.pct >= 1 ? 'text-success' : 'text-foreground')}>
                    {x.pct >= 1 ? 'feito' : `${pct}%`}
                  </Texto>
                </View>
                <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                  {`${x.texto} · ${x.onde}`}
                </Texto>
                <Barra pct={x.pct} rotulo={`${x.titulo}: ${pct}%`} cor={x.pct >= 1 ? 'success' : 'grafico-1'} />
              </View>
            </Pressable>
          );
        })}
      </Grupo>
      <Grupo nota="Ligue um objetivo de Dinheiro, um projeto, um hábito ou uma tarefa, ou crie um marco só da meta.">
        <Linha titulo="Adicionar parte" icone={Plus} aoTocar={() => {}} />
      </Grupo>
    </>
  );
}

/* a trilha: um caminho de cima para baixo, com o feito em verde, a próxima parada em destaque e o resto em cinza */
function Trilha({ m, f }: { m: Habito; f: Fontes }) {
  const ps = trilhaDaMeta(m, f);
  const prox = ps.findIndex(x => !x.feito);
  const q = quandoDaMeta(m.due, hojeStr());
  const feitas = ps.filter(x => x.feito).length;
  return (
    <Grupo rotulo={`${feitas} de ${ps.length} paradas`}>
      <View className="px-4 py-3">
        {ps.map((x, i) => {
          const agora = i === prox;
          return (
            <View key={i} className="flex-row gap-3">
              <View className="w-7 items-center">
                <View
                  className={cn(
                    'h-7 w-7 items-center justify-center rounded-full border-2',
                    x.feito ? 'border-success bg-success' : agora ? 'border-primary bg-secondary' : 'border-border bg-card',
                  )}>
                  {x.feito ? <Icone icone={Check} tamanho={14} cor="background" /> : agora ? <View className="h-2.5 w-2.5 rounded-full bg-primary" /> : null}
                </View>
                {i < ps.length - 1 ? <View className={cn('w-0.5 flex-1', x.feito ? 'bg-success' : 'bg-border')} style={{ minHeight: 18 }} /> : null}
              </View>
              <View className="flex-1 pb-4">
                <Texto numberOfLines={1} tom={x.feito ? 'suave' : 'normal'} className={agora ? 'font-semi' : undefined}>
                  {x.titulo}
                </Texto>
                <Texto estilo="detalhe" tom={agora ? 'destaque' : 'suave'} numberOfLines={1}>
                  {agora ? `Você está aqui · ${x.onde}` : x.onde}
                </Texto>
              </View>
            </View>
          );
        })}
        <View className="flex-row gap-3">
          <View className="w-7 items-center">
            <Icone icone={Flag} tamanho={22} cor="destaque" />
          </View>
          <Texto className="flex-1 font-semi">{q ? `Chegada: ${q.ate.replace('até ', '')}` : 'Chegada'}</Texto>
        </View>
      </View>
    </Grupo>
  );
}

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const mesAno = (d: string) => `${MES[Number(d.slice(5, 7)) - 1]}/${d.slice(0, 4)}`;
const TOM_DO_ESTADO: Record<EstadoRitmo, 'feito' | 'normal' | 'atencao'> = { feita: 'feito', adiantada: 'feito', 'no ritmo': 'normal', 'perdendo ritmo': 'atencao' };

function Ritmo({ m, f }: { m: Habito; f: Fontes }) {
  const R = ritmoDaMeta(m, f, hojeStr());
  const agora = R.pontos[R.pontos.length - 1].v;
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  const atras = R.ideal != null && agora < R.ideal - 0.05;
  /* no Grátis, a comparação com o ideal fica com o gráfico, dentro da prévia do Plus (Gus, 30/10) */
  const { graficos } = useTravas();
  return (
    <>
      <View className="mb-6 overflow-hidden rounded-lg border border-border bg-card">
        <FioDoAlto quente={atras} />
        <View className="p-4">
          <Texto estilo="titulo" tom={atras ? 'atencao' : 'normal'}>
            {atras ? 'Perdendo ritmo' : 'No ritmo'}
          </Texto>
          <Texto estilo="detalhe" tom="suave" className="mt-1">
            {R.ideal != null && !graficos ? `Você está em ${pct(agora)}; para chegar na data, o ideal hoje seria ${pct(R.ideal)}.` : `Você está em ${pct(agora)}.`}
          </Texto>
          <View className="mt-4">
            <PreviaPlus titulo="O ritmo da meta" motivo="O gráfico semana a semana e a previsão de chegada são do Homya Plus.">
              <GraficoRitmo pontos={R.pontos} />
              <Texto estilo="detalhe" tom="suave" className="mt-2">
                {R.chegada ? `No ritmo das últimas semanas (+${pct(R.porSemana)} por semana), você chega em ${mesAno(R.chegada)}.` : 'Sem avanço nas últimas semanas: ainda não dá para prever a chegada.'}
              </Texto>
            </PreviaPlus>
          </View>
        </View>
      </View>
      <Grupo rotulo="Cada parte" nota="Perdendo ritmo: parada há 14 dias ou bem abaixo do ideal para a data.">
        {R.partes.map(x => (
          <View key={x.p.k + x.p.id} className="min-h-toque flex-row items-center gap-3 px-4 py-3">
            <View className="w-6 items-center">
              <Icone icone={iconeDa(x, f)} tamanho={20} cor="destaque" />
            </View>
            <View className="flex-1">
              <Texto numberOfLines={1}>{x.titulo}</Texto>
              <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                {x.estado === 'feita' ? x.texto : x.parada ? 'nada novo há 14 dias' : `+${pct(x.ganho)} em 2 semanas`}
              </Texto>
            </View>
            <Texto estilo="detalhe" tom={TOM_DO_ESTADO[x.estado]} className="font-semi">
              {x.estado}
            </Texto>
          </View>
        ))}
      </Grupo>
    </>
  );
}

/* a linha do % semana a semana (no degradê da marca) e a ideal tracejada, de 0 a 100% */
function GraficoRitmo({ pontos }: { pontos: { dia: string; v: number; ideal: number | null }[] }) {
  const { cores } = useTema();
  const [a, b] = degradeDe(cores);
  const W = 320, H = 150, L = 4, Rr = 40, T = 10, B = 22, pw = W - L - Rr, ph = H - T - B;
  const n = pontos.length;
  const X = (i: number) => L + (n > 1 ? (pw * i) / (n - 1) : pw / 2);
  const Y = (v: number) => T + ph * (1 - v);
  const linha = pontos.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ');
  const id = pontos.filter(p => p.ideal != null);
  const fim = pontos[n - 1];
  const rotulo = `O seu % semana a semana: de ${Math.round(pontos[0].v * 100)}% a ${Math.round(fim.v * 100)}%`;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={rotulo}>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        <Defs>
          <LinearGradient id="ritmo-l" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </LinearGradient>
        </Defs>
        {[0, 0.5, 1].map(v => (
          <Line key={v} x1={L} x2={L + pw} y1={Y(v)} y2={Y(v)} stroke={cores.border} strokeWidth={1} />
        ))}
        {[0.5, 1].map(v => (
          <SvgText key={v} x={L + pw + 6} y={Y(v) + 4} fill={cores['muted-foreground']} fontSize={11}>
            {`${v * 100}%`}
          </SvgText>
        ))}
        {id.length > 1 ? (
          <Path d={id.map((p, i) => `${i ? 'L' : 'M'}${X(pontos.indexOf(p)).toFixed(1)},${Y(p.ideal!).toFixed(1)}`).join(' ')} fill="none" stroke={cores['muted-foreground']} strokeWidth={1.5} strokeDasharray="4 4" />
        ) : null}
        <Path d={linha} fill="none" stroke="url(#ritmo-l)" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        <Circle cx={X(n - 1)} cy={Y(fim.v)} r={5} fill={b} />
        <SvgText x={L} y={H - 4} fill={cores['muted-foreground']} fontSize={11}>
          {pontos[0].dia.slice(8, 10) + '/' + pontos[0].dia.slice(5, 7)}
        </SvgText>
        <SvgText x={L + pw} y={H - 4} fill={cores['muted-foreground']} fontSize={11} textAnchor="end">
          hoje
        </SvgText>
      </Svg>
      <View className="mt-1 flex-row gap-4">
        <Texto estilo="detalhe" tom="suave">— você</Texto>
        <Texto estilo="detalhe" tom="suave">- - ideal até a data</Texto>
      </View>
    </View>
  );
}
