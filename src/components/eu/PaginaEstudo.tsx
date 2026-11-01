/* O estudo na página do hábito (os apps de concurso, como o Estudei, e o Forest): as Matérias, cada uma com o tempo da semana (abre a
   página dela), e a Evolução, com o tempo e as questões da semana (livres); o mês, o tempo de cada matéria, o acerto das questões e a
   parte do dia em que você mais rende são do Plus. */
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { GraduationCap } from 'lucide-react-native';

import { Bloco, Blocos, Grupo, Linha, Vazio } from '@/components/ui';
import { cfgDe, inicio, proximo, type Ctx, type Habito } from '@/dados/regras/habitos';
import { acerto, daVez, diasAteAProva, diasTexto, doEstudo, ehCiclo, ESTUDO, hm, melhorParteDoDia, minutos, questoesDe } from '@/dados/regras/habitos/estudo';
import { curto } from '@/lib/datas';
import { PreviaPlus } from './Plus';

const pct = (v: number) => `${Math.round(v * 100)}%`;
export const provaTexto = (n: number) => (n === 0 ? 'A prova é hoje' : n === 1 ? 'A prova é amanhã' : `Faltam ${n} dias para a prova`);

export function Materias({ g, c }: { g: Habito; c: Ctx }) {
  const router = useRouter();
  const x = cfgDe(g, ESTUDO),
    s0 = inicio('week', c.hoje),
    s1 = proximo('week', s0),
    vez = daVez(g, c, x),
    prova = diasAteAProva(g, c.hoje);
  if (!x.subj.length)
    return (
      <Vazio
        icone={GraduationCap}
        titulo="Nenhuma matéria ainda"
        texto="Em Editar, ponha as matérias que você estuda: cada uma ganha a página dela, com o tempo e as questões."
      />
    );
  return (
    <Grupo
      rotulo={ehCiclo(x) ? 'Ciclo de estudos' : 'Matérias'}
      nota={
        [prova != null ? `${provaTexto(prova)} (${curto(x.exam!)}).` : '', ehCiclo(x) ? 'No ciclo, a da vez é a que você estudou menos para o peso dela.' : '']
          .filter(Boolean)
          .join(' ') || undefined
      }>
      {x.subj.map(m => (
        <Linha
          key={m.id}
          titulo={m.n}
          detalhe={ehCiclo(x) ? (vez?.id === m.id ? 'a da vez' : `peso ${m.w || 1}`) : diasTexto(m.wd)}
          valor={hm(minutos(g, c, s0, s1, m.id))}
          aoTocar={() => router.navigate({ pathname: '/habito/[id]/materia/[sid]', params: { id: g.id, sid: m.id } })}
        />
      ))}
    </Grupo>
  );
}

export function EvolucaoEstudo({ g, c }: { g: Habito; c: Ctx }) {
  const x = cfgDe(g, ESTUDO),
    s0 = inicio('week', c.hoje),
    m0 = inicio('month', c.hoje),
    m1 = proximo('month', m0),
    noMes = minutos(g, c, m0, m1),
    doMes = doEstudo(g, c).filter(e => e.on_day >= m0 && e.on_day < m1),
    q = questoesDe(doMes),
    parte = melhorParteDoDia(doMes),
    qs = questoesDe(doEstudo(g, c).filter(e => e.on_day >= s0));
  return (
    <View>
      <View className="mb-6">
        <Blocos>
          <Bloco className="w-[48.25%]" rotulo="Na semana" valor={hm(minutos(g, c, s0, proximo('week', s0)))} detalhe="de estudo" />
          <Bloco className="w-[48.25%]" rotulo="Questões na semana" valor={String(qs.q)} detalhe={qs.q ? `${qs.a} certas` : 'nenhuma anotada'} quente />
        </Blocos>
      </View>
      {(<PreviaPlus titulo="O mês, cada matéria, o acerto e quando você rende mais" motivo="As análises do estudo (o mês, cada matéria, o acerto e a parte do dia) são do Homya Plus.">
        <>
          <View className="mb-6">
            <Blocos>
              <Bloco className="w-full" rotulo="No mês" valor={hm(noMes)} detalhe={`${new Set(doMes.map(e => e.on_day)).size} dias de estudo`} />
            </Blocos>
          </View>
          {x.subj.length && noMes ? (
            <Grupo rotulo="Cada matéria no mês">
              {x.subj.map(m => {
                const v = minutos(g, c, m0, m1, m.id);
                return <Linha key={m.id} titulo={m.n} detalhe={v ? pct(v / noMes) + ' do tempo' : 'sem estudo no mês'} valor={hm(v)} />;
              })}
            </Grupo>
          ) : null}
          {q.q || parte ? (
            <Grupo rotulo="Como você estuda" nota="Do mês: as questões que você anotou e a hora em que anotou cada sessão.">
              {q.q ? <Linha titulo="Acerto nas questões" detalhe={`${q.a} de ${q.q}`} valor={pct(acerto(q)!)} /> : null}
              {parte ? <Linha titulo="Você mais estuda de" valor={parte.parte} detalhe={`${hm(parte.min)} de estudo no mês`} /> : null}
            </Grupo>
          ) : null}
        </>
      </PreviaPlus>)}
    </View>
  );
}
