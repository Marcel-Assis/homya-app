/* O sono na página do hábito (Sleep Cycle, Rise, o Saúde do iPhone): a Semana, noite a noite, com o horário e se ficou no plano, e a
   Evolução, com a média e as noites no horário da semana (livres); a dívida de sono, a regularidade do deitar e a média de cada
   dia da semana são do Plus. */
import { View } from 'react-native';
import { Check, Moon } from 'lucide-react-native';

import { Bloco, Blocos, Grupo, Icone, Linha, Vazio } from '@/components/ui';
import { duracao, inicio, num, proximo, type Ctx, type Habito } from '@/dados/regras/habitos';
import { dividaDeSono, mediaDeSono, mediaPorDiaDaSemana, noHorario, noitesDaSemana, noitesEntre, variacaoDoDeitar } from '@/dados/regras/habitos/sono';
import { somarDias } from '@/lib/datas';
import { diaCurto } from './PaginaCorrida';
import { PreviaPlus } from './Plus';

export function SemanaDeSono({ g, c }: { g: Habito; c: Ctx }) {
  const L = noitesDaSemana(g, c);
  if (!L.some(x => x.n))
    return <Vazio icone={Moon} titulo="Nenhuma noite nesta semana" texto="De manhã, anote a noite em Esta noite: cada uma aparece aqui, com o horário." />;
  const ns = L.flatMap(x => (x.n ? [x.n] : []));
  return (
    <Grupo rotulo="Esta semana" nota={`Média de ${duracao(mediaDeSono(ns))} por noite. O ✓ é a noite no horário: deitou até 30 min depois e dormiu o alvo.`}>
      {L.map(({ dia, n, plano }) => (
        <Linha
          key={dia}
          titulo={diaCurto(dia)}
          detalhe={n ? (n.bed && n.wake ? `${n.bed} até ${n.wake}` : 'sem o horário') : plano ? 'não anotada' : 'fora do plano'}
          valor={n ? duracao(n.h) : '—'}
          direita={n && noHorario(g, n) ? <Icone icone={Check} cor="success" tamanho={18} /> : undefined}
        />
      ))}
    </Grupo>
  );
}

export function EvolucaoSono({ g, c }: { g: Habito; c: Ctx }) {
  const s0 = inicio('week', c.hoje),
    sem = noitesEntre(g, c, s0, proximo('week', s0)),
    ult30 = noitesEntre(g, c, somarDias(c.hoje, -29), somarDias(c.hoje, 1)),
    divida = dividaDeSono(g, c),
    reg = variacaoDoDeitar(g, ult30),
    dias = mediaPorDiaDaSemana(ult30),
    T = num(g.target);
  return (
    <View>
      <View className="mb-6">
        <Blocos>
          <Bloco className="w-[48.25%]" rotulo="Média da semana" valor={sem.length ? duracao(mediaDeSono(sem)) : '—'} detalhe={`alvo: ${duracao(T)}`} />
          <Bloco
            className="w-[48.25%]"
            rotulo="No horário"
            valor={`${sem.filter(n => noHorario(g, n)).length} de ${sem.length}`}
            detalhe="noites da semana"
            quente
          />
        </Blocos>
      </View>
      {ult30.length ? (<PreviaPlus titulo="A dívida de sono, a regularidade e cada dia da semana" motivo="A dívida de sono, a regularidade e a média de cada dia são do Homya Plus.">
        <>
          <Grupo rotulo="Seu ritmo" nota="A dívida soma o que faltou para o alvo nos últimos 14 dias; a noite a mais não paga a que faltou.">
            <Linha titulo="Dívida de sono" valor={divida ? duracao(divida) : 'nenhuma'} detalhe="nos últimos 14 dias" />
            {reg ? <Linha titulo="Hora de deitar" valor={`± ${reg.min} min`} detalhe={`em média às ${reg.deitar}`} /> : null}
          </Grupo>
          <Grupo rotulo="Cada dia da semana" nota="A média dos últimos 30 dias, pelo dia em que você acordou.">
            {dias.map(d => (
              <Linha key={d.d} titulo={d.nome} valor={d.h != null ? duracao(d.h) : '—'} />
            ))}
          </Grupo>
        </>
      </PreviaPlus>) : null}
    </View>
  );
}
