/* A Constância do Pessoal: quantos dos seus hábitos você registrou em cada dia e a sequência de dias seguidos.
   PROVA (02/11): quatro desenhos para o Gus escolher; o escolhido fica e os outros saem antes do merge. */
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { CalendarCheck, Check } from 'lucide-react-native';

import { Cartao, Cartoes, Icone, Texto } from '@/components/ui';
import type { Ctx, Habito } from '@/dados/regras/habitos';
import { curto, deYmd, nomeMes, somarDias } from '@/lib/datas';
import { cn } from '@/lib/cn';
import { useTema } from '@/tema/TemaProvider';

type Dados = { feitos: (d: string) => number; total: number; seq: number; melhor: number; hoje: string };

/* quantos hábitos (sem os de parar) você registrou em cada dia, a sequência de agora e a melhor */
function dadosDe(ativos: Habito[], c: Ctx): Dados {
  const ids = new Set(ativos.filter(g => g.kind !== 'quit').map(g => g.id));
  const porDia = new Map<string, Set<string>>();
  for (const e of c.entradas) {
    if (e.user_id !== c.eu || !ids.has(e.goal_id)) continue;
    if (!porDia.has(e.on_day)) porDia.set(e.on_day, new Set());
    porDia.get(e.on_day)!.add(e.goal_id);
  }
  const feitos = (d: string) => porDia.get(d)?.size ?? 0;
  let seq = 0;
  for (let d = feitos(c.hoje) ? c.hoje : somarDias(c.hoje, -1); feitos(d); d = somarDias(d, -1)) seq++;
  let melhor = 0,
    corre = 0;
  const dias = [...porDia.keys()].sort();
  for (let i = 0; i < dias.length; i++) {
    corre = i && somarDias(dias[i - 1], 1) === dias[i] ? corre + 1 : 1;
    melhor = Math.max(melhor, corre);
  }
  return { feitos, total: Math.max(1, ids.size), seq, melhor, hoje: c.hoje };
}

const nivel = (D: Dados, d: string) => {
  const k = D.feitos(d);
  return k ? Math.min(4, Math.max(1, Math.ceil((k / D.total) * 4))) : 0;
};
/* a intensidade em quatro passos da mesma cor lisa (sem degradê), como a grade do GitHub */
const OPACIDADE = ['', 'opacity-30', 'opacity-55', 'opacity-80', ''];
const segundaDe = (d: string) => somarDias(d, -((deYmd(d).getDay() + 6) % 7));
const INICIAIS = 'STQQSSD'.split('');
const diasSeguidos = (n: number) => (n === 1 ? 'dia seguido' : 'dias seguidos');

function Casca({ D, aria, baixo }: { D: Dados; aria: string; baixo: React.ReactNode }) {
  return (
    <Cartoes>
      <Cartao
        largo
        nome="Constância"
        icone={CalendarCheck}
        numero={D.seq ? String(D.seq) : undefined}
        unidade={D.seq ? diasSeguidos(D.seq) : 'Comece hoje'}
        aria={aria}
        baixo={baixo}
      />
    </Cartoes>
  );
}

/* A. a grade do GitHub: 16 semanas, uma coluna por semana e uma linha por dia; quanto mais hábitos no dia, mais forte */
const SEMANAS = 16;
function Grade({ D }: { D: Dados }) {
  const seg = segundaDe(D.hoje);
  const cols = Array.from({ length: SEMANAS }, (_, i) => somarDias(seg, (i - SEMANAS + 1) * 7));
  const n = cols.flatMap(s => Array.from({ length: 7 }, (_, i) => somarDias(s, i))).filter(d => d <= D.hoje && D.feitos(d)).length;
  return (
    <Casca
      D={D}
      aria={`Constância: ${n} dias com registro nas últimas ${SEMANAS} semanas. Sequência de ${D.seq} dias.`}
      baixo={
        <View className="gap-2" importantForAccessibility="no-hide-descendants">
          {/* o mês em cima da primeira semana dele */}
          <View className="ml-5 h-4 flex-row gap-[3px]">
            {cols.map((s, i) => (
              <View key={s} className="flex-1">
                {i === 0 || deYmd(s).getMonth() !== deYmd(cols[i - 1]).getMonth() ? (
                  <Texto estilo="detalhe" tom="suave" className="absolute left-0 w-12 text-micro">
                    {nomeMes(s).slice(0, 3)}
                  </Texto>
                ) : null}
              </View>
            ))}
          </View>
          <View className="flex-row">
            <View className="w-5 justify-between py-[1px]">
              {INICIAIS.map((l, i) => (
                <Texto key={i} estilo="detalhe" tom="suave" className={cn('text-micro', i % 2 && 'opacity-0')}>
                  {l}
                </Texto>
              ))}
            </View>
            <View className="flex-1 flex-row gap-[3px]">
              {cols.map(s => (
                <View key={s} className="flex-1 gap-[3px]">
                  {Array.from({ length: 7 }, (_, i) => somarDias(s, i)).map(d => {
                    const v = nivel(D, d);
                    return (
                      <View
                        key={d}
                        className={cn(
                          'aspect-square w-full rounded-[3px]',
                          d > D.hoje ? 'bg-transparent' : v ? cn('bg-grafico-1', OPACIDADE[v]) : 'bg-muted',
                          d === D.hoje && 'border-2 border-primary',
                        )}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          </View>
          <View className="flex-row items-center justify-between">
            <Texto estilo="detalhe" tom="suave">
              {n} {n === 1 ? 'dia' : 'dias'} em {SEMANAS} semanas
            </Texto>
            <View className="flex-row items-center gap-[3px]">
              <Texto estilo="detalhe" tom="suave" className="mr-1 text-micro">
                Menos
              </Texto>
              {[0, 1, 2, 3, 4].map(v => (
                <View key={v} className={cn('h-3 w-3 rounded-[3px]', v ? cn('bg-grafico-1', OPACIDADE[v]) : 'bg-muted')} />
              ))}
              <Texto estilo="detalhe" tom="suave" className="ml-1 text-micro">
                Mais
              </Texto>
            </View>
          </View>
        </View>
      }
    />
  );
}

/* B. a semana em destaque (como os apps de idioma): os 7 dias grandes, com o ✓ no que teve registro, e a melhor sequência */
function Semana({ D }: { D: Dados }) {
  const seg = segundaDe(D.hoje);
  const dias = Array.from({ length: 7 }, (_, i) => somarDias(seg, i));
  const n = dias.filter(d => D.feitos(d)).length;
  return (
    <Casca
      D={D}
      aria={`Constância: ${n} de 7 dias nesta semana. Sequência de ${D.seq} dias, a melhor foi de ${D.melhor}.`}
      baixo={
        <View className="gap-3" importantForAccessibility="no-hide-descendants">
          <View className="flex-row justify-between">
            {dias.map((d, i) => {
              const feito = D.feitos(d) > 0;
              return (
                <View key={d} className="items-center gap-1.5">
                  <Texto estilo="rotulo" tom={d === D.hoje ? 'normal' : 'suave'} className={cn(d === D.hoje && 'font-semi')}>
                    {INICIAIS[i]}
                  </Texto>
                  <View
                    className={cn(
                      'h-9 w-9 items-center justify-center rounded-full',
                      feito ? 'bg-grafico-1' : d > D.hoje ? 'border border-border' : d === D.hoje ? 'border-2 border-primary' : 'bg-muted',
                    )}>
                    {feito ? <Icone icone={Check} tamanho={18} cor="primary-foreground" /> : null}
                  </View>
                </View>
              );
            })}
          </View>
          <View className="flex-row justify-between">
            <Texto estilo="detalhe" tom="suave">
              {n} de 7 nesta semana
            </Texto>
            <Texto estilo="detalhe" tom="suave">
              Melhor: {D.melhor} {D.melhor === 1 ? 'dia' : 'dias'}
            </Texto>
          </View>
        </View>
      }
    />
  );
}

/* C. as últimas 5 semanas em anéis (como o Fitness do iPhone): um anel por dia, que enche com a parte dos hábitos registrada */
function Mes({ D }: { D: Dados }) {
  const { cores } = useTema();
  const seg = segundaDe(D.hoje);
  const semanas = [-28, -21, -14, -7, 0].map(o => Array.from({ length: 7 }, (_, i) => somarDias(seg, o + i)));
  const n = semanas.flat().filter(d => d <= D.hoje && D.feitos(d) > 0).length;
  const R = 13,
    L = 2 * Math.PI * R;
  return (
    <Casca
      D={D}
      aria={`Constância: ${n} dias com registro nas últimas 5 semanas. Sequência de ${D.seq} dias.`}
      baixo={
        <View className="gap-1.5" importantForAccessibility="no-hide-descendants">
          <View className="flex-row">
            {INICIAIS.map((l, i) => (
              <Texto key={i} estilo="rotulo" tom="suave" className="flex-1 text-center">
                {l}
              </Texto>
            ))}
          </View>
          {semanas.map((s, j) => (
            <View key={j} className="flex-row">
              {s.map(d => {
                const p = d <= D.hoje ? Math.min(1, D.feitos(d) / D.total) : 0;
                return (
                  <View key={d} className="flex-1 items-center">
                    <View className="h-9 w-9 items-center justify-center">
                      <Svg width={34} height={34} viewBox="0 0 34 34" style={{ position: 'absolute' }}>
                        <Circle cx={17} cy={17} r={R} stroke={cores[d > D.hoje ? 'border' : 'muted']} strokeWidth={4} fill="none" />
                        {p ? <Circle cx={17} cy={17} r={R} stroke={cores['grafico-1']} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={`${p * L} ${L}`} transform="rotate(-90 17 17)" /> : null}
                      </Svg>
                      <Texto estilo="detalhe" tom={d === D.hoje ? 'destaque' : 'suave'} className={cn('text-micro', d === D.hoje && 'font-forte')}>
                        {deYmd(d).getDate()}
                      </Texto>
                    </View>
                  </View>
                );
              })}
            </View>
          ))}
          <Texto estilo="detalhe" tom="suave" className="mt-1">
            {n} {n === 1 ? 'dia' : 'dias'} em 5 semanas · anel cheio é tudo feito
          </Texto>
        </View>
      }
    />
  );
}

/* D. as barras dos últimos 30 dias: a altura é quantos hábitos você registrou; hoje na cor de destaque */
function Barras({ D }: { D: Dados }) {
  const dias = Array.from({ length: 30 }, (_, i) => somarDias(D.hoje, i - 29));
  const n = dias.filter(d => D.feitos(d)).length;
  const media = dias.reduce((s, d) => s + D.feitos(d), 0) / 30;
  return (
    <Casca
      D={D}
      aria={`Constância: ${n} dias com registro nos últimos 30 dias, média de ${media.toFixed(1)} hábitos por dia. Sequência de ${D.seq} dias.`}
      baixo={
        <View className="gap-2" importantForAccessibility="no-hide-descendants">
          <View className="h-20 flex-row items-end gap-[3px]">
            {dias.map(d => {
              const p = D.feitos(d) / D.total;
              return (
                <View
                  key={d}
                  className={cn('flex-1 rounded-full', !p ? 'bg-muted' : d === D.hoje ? 'bg-primary' : 'bg-grafico-1')}
                  style={{ height: p ? `${Math.max(14, Math.min(100, p * 100))}%` : 6 }}
                />
              );
            })}
          </View>
          <View className="flex-row justify-between">
            <Texto estilo="detalhe" tom="suave" className="text-micro">
              {curto(dias[0])}
            </Texto>
            <Texto estilo="detalhe" tom="suave" className="text-micro">
              hoje
            </Texto>
          </View>
          <Texto estilo="detalhe" tom="suave">
            {n} de 30 dias · {media.toFixed(1).replace('.', ',')} {media >= 1.95 || media < 0.95 ? 'hábitos' : 'hábito'} por dia
          </Texto>
        </View>
      }
    />
  );
}

export function ConstanciaProva({ ativos, c, atual }: { ativos: Habito[]; c: Ctx; atual: React.ReactNode }) {
  const D = dadosDe(ativos, c);
  let v = 'atual';
  try {
    v = globalThis.localStorage?.getItem('prova-constancia') ?? 'atual';
  } catch {}
  if (v === 'grade') return <Grade D={D} />;
  if (v === 'semana') return <Semana D={D} />;
  if (v === 'mes') return <Mes D={D} />;
  if (v === 'barras') return <Barras D={D} />;
  return <>{atual}</>;
}
