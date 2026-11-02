/* A página de uma matéria (os apps de concurso, como o Estudei): o tempo da semana no alto, o total e as questões, e cada sessão com
   os assuntos (só o mês atual no Grátis); o acerto da matéria é do Plus. Voltar leva para o estudo. */
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { Bloco, Blocos, Capa, Grupo, Linha, Texto } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { LinhaPlus, PreviaPlus, useTravas } from '@/components/eu/Plus';
import { diaCurto } from '@/components/eu/PaginaCorrida';
import { useHabitos } from '@/dados/habitos';
import { cfgDe, inicio, num, proximo } from '@/dados/regras/habitos';
import { acerto, assuntosDe, daVez, diasTexto, ehCiclo, ESTUDO, hm, minutos, questoesDe, sessoesDaMateria } from '@/dados/regras/habitos/estudo';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { porItem } from '@/lib/porItem';

function PaginaMateria() {
  const { id, sid } = useLocalSearchParams<{ id: string; sid: string }>();
  const { ctx } = useHabitos();
  const travas = useTravas();
  const g = ctx?.habitos.find(x => x.id === id);
  if (!ctx || !g) return null;
  const voltar: [string, never] = [g.title, `/habito/${g.id}` as never];
  const x = cfgDe(g, ESTUDO),
    m = x.subj.find(s => s.id === sid);
  if (!m)
    return (
      <Tela titulo="Matéria" voltar={voltar} aba="eu">
        <Texto tom="suave">Esta matéria saiu da lista.</Texto>
      </Tela>
    );
  const s0 = inicio('week', ctx.hoje),
    semana = minutos(g, ctx, s0, proximo('week', s0), m.id),
    T = sessoesDaMateria(g, ctx, m.id),
    L = travas.histDesde ? T.filter(e => e.on_day >= travas.histDesde!) : T,
    total = L.reduce((a, e) => a + num(e.amount), 0),
    q = questoesDe(L),
    ac = acerto(q);
  return (
    <Tela titulo={m.n} voltar={voltar} aba="eu">
      <Capa className="mb-5">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          Esta semana
        </Texto>
        <Texto estilo="tituloGrande" className="mt-2 text-capa-texto">
          {hm(semana)}
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          {ehCiclo(x) ? (daVez(g, ctx, x)?.id === m.id ? 'é a da vez no ciclo' : `peso ${m.w || 1} no ciclo`) : diasTexto(m.wd)}
        </Texto>
      </Capa>
      <View className="mb-6">
        <Blocos>
          <Bloco className="w-[48.25%]" rotulo={travas.histDesde ? 'Este mês' : 'No total'} valor={hm(total)} detalhe={`${new Set(L.map(e => e.on_day)).size} dias`} />
          <Bloco className="w-[48.25%]" rotulo="Questões" valor={String(q.q)} detalhe={q.q ? `${q.a} certas` : 'nenhuma anotada'} quente />
        </Blocos>
      </View>
      {ac != null ? (
        (<View className="mb-6">
          <PreviaPlus titulo="O acerto nesta matéria" motivo="O acerto de cada matéria é do Homya Plus.">
          <View className="min-h-[150px]">
          <Grupo>
            <Linha titulo="Acerto nesta matéria" valor={`${Math.round(ac * 100)}%`} />
          </Grupo>
          </View>
        </PreviaPlus>
        </View>)
      ) : null}
      {L.length ? (
        <Grupo rotulo="Cada sessão">
          {L.map(e => (
            <Linha
              key={e.id}
              titulo={diaCurto(e.on_day)}
              detalhe={[num(e.info?.q) ? `${num(e.info?.a)} de ${num(e.info?.q)} questões` : '', assuntosDe(e).join(', ')].filter(Boolean).join(' · ') || undefined}
              valor={hm(num(e.amount))}
            />
          ))}
        </Grupo>
      ) : null}
      {T.length > L.length ? <LinhaPlus titulo={`Mais ${T.length - L.length} sessões antigas com o Plus`} motivo={FRASE_HISTORICO} /> : null}
    </Tela>
  );
}

export default porItem(PaginaMateria, 'id', 'sid');
