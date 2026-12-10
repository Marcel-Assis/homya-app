/* O calendário do hábito, como no Loop e no Streaks: o mês em grade, cada dia cheio no degradê da marca quando teve registro,
   hoje com o anel na cor de destaque. ‹ › troca o mês (deslizar também). No hábito do seu jeito (o de marcar), tocar num dia
   que já passou marca ou desmarca aquele dia, com Desfazer: esqueceu de marcar ontem e não perde a sequência. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { FioDoAlto, FundoBrilho, Icone, Texto, Troca, useAviso } from '@/components/ui';
import { useHabitos } from '@/dados/habitos';
import { entradasDe, logDoPeriodo, nasceu, num, podeMarcar, type Ctx, type Habito } from '@/dados/regras/habitos';
import { fonteDe } from '@/dados/regras/habitos/analise';
import { cn } from '@/lib/cn';
import { curto, deYmd, diasNoMes, mesChave, nomeMes, somarDias, somarMeses } from '@/lib/datas';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { degradeDe } from '@/tema/tokens';
import { LinhaPlus, useTravas } from './Plus';
import { useTema } from '@/tema/TemaProvider';

/* os dias do mês com registro seu (no de marcar, também a tarefa ligada que você concluiu) */
export function diasFeitos(g: Habito, c: Ctx, k: string) {
  const ate = somarMeses(k, 1);
  if (g.kind === 'habit' || g.kind === 'tasks') return new Set(logDoPeriodo(g, k, ate, c).filter(r => r.uid === c.eu && r.v > 0).map(r => r.dia));
  return new Set(entradasDe(g, c).filter(e => e.user_id === c.eu && e.on_day >= k && e.on_day < ate && num(e.amount) > 0).map(e => e.on_day));
}

export function CalendarioHabito({ g, c }: { g: Habito; c: Ctx }) {
  const { cores } = useTema();
  const { registrar, apagarRegistro } = useHabitos();
  const aviso = useAviso();
  const travas = useTravas();
  const [k, setK] = useState(mesChave(deYmd(c.hoje)));
  const feitos = diasFeitos(g, c, k);
  /* cheio = bateu o alvo do dia; só o anel = anotou, mas faltou (DEC-M-063). Sem alvo por dia (corrida, treino), todo dia anotado é cheio */
  const fonte = fonteDe(g, c);
  const bateu = (d: string) => !fonte || !(fonte.alvoDia > 0) || fonte.val(d, somarDias(d, 1)) >= fonte.alvoDia * 0.95;
  const temMeio = [...feitos].some(d => d < c.hoje && !bateu(d));
  const comeco = nasceu(g, c.hoje);
  const edita = g.kind === 'habit' && g.status === 'active' && podeMarcar(g, c);
  const n = diasNoMes(k);
  const vazios = deYmd(k).getDay();
  const dias = Array.from({ length: n }, (_, i) => somarDias(k, i));
  const celulas: (string | null)[] = [...Array(vazios).fill(null), ...dias];
  while (celulas.length % 7) celulas.push(null);
  const temAntes = k > mesChave(deYmd(comeco));
  /* no Grátis, os meses anteriores são do Plus: a seta para e a linha do Plus fica embaixo do calendário */
  const travado = temAntes && !!travas.histDesde && somarMeses(k, -1) < travas.histDesde;
  const temDepois = k < mesChave(deYmd(c.hoje));

  const tocar = (d: string) => {
    const meu = c.entradas.find(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day === d);
    if (meu) aviso(`${g.title}: desmarcado em ${curto(d)}`, { desfazer: apagarRegistro(meu) });
    else if (!feitos.has(d)) aviso(`${g.title}: marcado em ${curto(d)}`, { desfazer: registrar(g, 1, { dia: d }).desfazer });
  };

  return (
    <>
      <View className="mb-6 overflow-hidden rounded-[20px] bg-card p-4">
        <FioDoAlto de={degradeDe(cores, 'grafico-1')} />
        <View className="mb-2 flex-row items-center justify-between">
          <Pressable disabled={!temAntes || travado} onPress={() => setK(somarMeses(k, -1))} accessibilityRole="button" accessibilityLabel="Mês anterior" className={cn('h-11 w-11 items-center justify-center', (!temAntes || travado) && 'opacity-30')}>
            <Icone icone={ChevronLeft} tamanho={20} cor="destaque" />
          </Pressable>
          <View className="items-center">
            <Texto estilo="detalhe" className="font-semi capitalize">
              {nomeMes(k)}
            </Texto>
            <Texto estilo="detalhe" tom="suave">
              {feitos.size} {feitos.size === 1 ? 'dia' : 'dias'}
            </Texto>
          </View>
          <Pressable disabled={!temDepois} onPress={() => setK(somarMeses(k, 1))} accessibilityRole="button" accessibilityLabel="Próximo mês" className={cn('h-11 w-11 items-center justify-center', !temDepois && 'opacity-30')}>
            <Icone icone={ChevronRight} tamanho={20} cor="destaque" />
          </Pressable>
        </View>
        <View className="mb-1 flex-row" importantForAccessibility="no-hide-descendants">
          {'DSTQQSS'.split('').map((l, i) => (
            <Texto key={i} estilo="rotulo" tom="suave" className="flex-1 text-center text-micro">
              {l}
            </Texto>
          ))}
        </View>
        <Troca chave={k}>
          {Array.from({ length: celulas.length / 7 }, (_, s) => (
            <View key={s} className="flex-row">
              {celulas.slice(s * 7, s * 7 + 7).map((d, i) => {
                if (!d) return <View key={'v' + i} className="flex-1" />;
                const anotou = feitos.has(d),
                  feito = anotou && bateu(d),
                  meio = anotou && !feito,
                  hoje = d === c.hoje,
                  futuro = d > c.hoje,
                  antes = d < comeco,
                  toca = edita && !futuro && !antes;
                return (
                  <Pressable
                    key={d}
                    disabled={!toca}
                    onPress={() => tocar(d)}
                    accessibilityRole={toca ? 'checkbox' : undefined}
                    accessibilityState={toca ? { checked: anotou } : undefined}
                    accessibilityLabel={`${curto(d)}: ${feito ? 'bateu o alvo' : meio ? 'anotou, mas faltou' : futuro ? 'ainda não chegou' : 'sem registro'}`}
                    className="h-11 flex-1 items-center justify-center">
                    <View
                      className={cn('h-9 w-9 items-center justify-center overflow-hidden rounded-full', hoje && 'border-2 border-primary')}
                      style={meio && !hoje ? { borderWidth: 2, borderColor: cores['grafico-1'] } : undefined}>
                      {feito ? <FundoBrilho de={degradeDe(cores, 'grafico-1')} /> : null}
                      <Texto estilo="detalhe" className={cn(feito ? 'font-semi text-primary-foreground' : futuro || antes ? 'text-muted-foreground opacity-50' : 'text-foreground')}>
                        {Number(d.slice(8))}
                      </Texto>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </Troca>
        {temMeio ? (
          <View className="mt-2 flex-row flex-wrap items-center gap-x-4 gap-y-1">
            <View className="flex-row items-center gap-1.5">
              <View className="h-3 w-3 rounded-full" style={{ backgroundColor: cores['grafico-1'] }} />
              <Texto estilo="detalhe" tom="suave">
                bateu o alvo
              </Texto>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="h-3 w-3 rounded-full" style={{ borderWidth: 2, borderColor: cores['grafico-1'] }} />
              <Texto estilo="detalhe" tom="suave">
                anotou, mas faltou
              </Texto>
            </View>
          </View>
        ) : null}
        {edita ? (
          <Texto estilo="detalhe" tom="suave" className="mt-2">
            Esqueceu de marcar? Toque no dia.
          </Texto>
        ) : null}
      </View>
      {travado ? <LinhaPlus titulo="Os meses anteriores com o Plus" motivo={FRASE_HISTORICO} /> : null}
    </>
  );
}
