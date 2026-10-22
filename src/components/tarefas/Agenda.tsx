/* O Dia e o Mês de Tarefas (a Agenda do PWA, js/agenda.js): o dia com o anterior e o próximo, e o mês em grade com uma marca
   nos dias que têm algo; o dia escolhido mostra a lista embaixo. Tarefa e compromisso juntos, o compromisso com o ícone do
   calendário (não se conclui), e a sessão de filme marcada, que abre o filme. A próxima vez de uma que se repete aparece no dia, sem círculo: conclui-se no dia dela. */
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { CalendarDays, ChevronLeft, ChevronRight, Film, Plus, Repeat } from 'lucide-react-native';

import { Grupo, Icone, Linha, LinhaItem, Texto, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { textoVenceu, type Compromisso, type Tarefa } from '@/dados/regras/hoje';
import { agendaDoDia, caiNoDia, gradeDoMes, type ItemAgenda } from '@/dados/regras/tarefas';
import { cn } from '@/lib/cn';
import { DIAS_SEMANA, curto, diaFalado, hojeStr, hora, nomeMes, somarDias, somarMeses } from '@/lib/datas';

type Abrir = { tarefa: (t: Tarefa | null, dia?: string) => void; compromisso: (e: Compromisso | null, dia?: string) => void; filme: (id: string) => void };

/* anterior · nome · próximo, com os botões sempre à vista */
function Passar({ titulo, rotulo, aoPassar }: { titulo: string; rotulo: [string, string]; aoPassar: (n: -1 | 1) => void }) {
  return (
    <View className="mb-4 flex-row items-center">
      <Pressable accessibilityRole="button" accessibilityLabel={rotulo[0]} onPress={() => aoPassar(-1)} className="min-h-toque min-w-toque items-center justify-center">
        <Icone icone={ChevronLeft} tamanho={22} />
      </Pressable>
      <Texto estilo="titulo" className="flex-1 text-center" accessibilityRole="header">
        {titulo}
      </Texto>
      <Pressable accessibilityRole="button" accessibilityLabel={rotulo[1]} onPress={() => aoPassar(1)} className="min-h-toque min-w-toque items-center justify-center">
        <Icone icone={ChevronRight} tamanho={22} />
      </Pressable>
    </View>
  );
}

function ListaDoDia({ itens, dia, abrir }: { itens: ItemAgenda[]; dia: string; abrir: Abrir }) {
  const { concluir } = useDados();
  const aviso = useAviso();
  const hoje = hojeStr();
  return (
    <>
      <Grupo rotulo={dia === hoje ? 'Hoje' : diaFalado(dia, hoje)}>
        {itens.length ? (
          itens.map(i =>
            i.tipo === 'compromisso' ? (
              <LinhaItem key={i.id} titulo={i.titulo} detalhe={[i.hora ? hora(i.hora) : 'o dia todo', 'compromisso']} icone={CalendarDays} aoTocar={() => abrir.compromisso(i.e)} />
            ) : i.tipo === 'filme' ? (
              <LinhaItem key={i.id} titulo={i.titulo} detalhe={[i.fim ? `${i.hora}–${i.fim}` : (i.hora ?? ''), 'filme']} icone={Film} aoTocar={() => abrir.filme(i.id)} rotuloTocar={`Filme ${i.titulo}`} />
            ) : i.previsto ? (
              <LinhaItem key={i.id} titulo={i.titulo} detalhe={[i.hora ? hora(i.hora) : '', `próxima vez`].filter(Boolean)} icone={Repeat} aoTocar={() => abrir.tarefa(i.t)} />
            ) : (
              <LinhaItem
                key={i.id}
                titulo={i.titulo}
                detalhe={[i.atrasado ? textoVenceu(i.t.due_date, hoje) : i.hora ? hora(i.hora) : ''].filter(Boolean)}
                estado={i.atrasado ? 'atrasado' : 'normal'}
                rotuloConcluir={`Concluir ${i.titulo}`}
                aoConcluir={() => aviso(`Feita: ${i.titulo}`, { desfazer: concluir(i.t) })}
                aoTocar={() => abrir.tarefa(i.t)}
              />
            ),
          )
        ) : (
          <Texto tom="suave" className="px-4 py-3">
            Nada neste dia.
          </Texto>
        )}
        {/* criar no dia: as linhas com + no fim do grupo, como em todo o app (antes eram dois botões soltos) */}
        <Linha titulo="Nova tarefa" icone={Plus} aoTocar={() => abrir.tarefa(null, dia < hoje ? hoje : dia)} rotuloAcessivel="Nova tarefa neste dia" />
        <Linha titulo="Novo compromisso" icone={Plus} aoTocar={() => abrir.compromisso(null, dia < hoje ? hoje : dia)} rotuloAcessivel="Novo compromisso neste dia" />
      </Grupo>
    </>
  );
}

export function VistaDia({ tarefas, dia, aoDia, abrir }: { tarefas: Tarefa[]; dia: string; aoDia: (d: string) => void; abrir: Abrir }) {
  const { dados, eu } = useDados();
  const hoje = hojeStr();
  const itens = useMemo(() => (eu ? agendaDoDia(tarefas, dados.compromissos, dia, hoje, eu, dados.filmes) : []), [tarefas, dados.compromissos, dados.filmes, dia, hoje, eu]);
  const nome = `${DIAS_SEMANA[new Date(`${dia}T12:00:00`).getDay()]}, ${curto(dia)}`;
  return (
    <>
      <Passar titulo={nome} rotulo={['Dia anterior', 'Próximo dia']} aoPassar={n => aoDia(somarDias(dia, n))} />
      <ListaDoDia itens={itens} dia={dia} abrir={abrir} />
    </>
  );
}

const INICIAIS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
export function VistaMes({ tarefas, dia, aoDia, abrir }: { tarefas: Tarefa[]; dia: string; aoDia: (d: string) => void; abrir: Abrir }) {
  const { dados, eu } = useDados();
  const hoje = hojeStr();
  const mes = `${dia.slice(0, 7)}-01`;
  const grade = useMemo(() => gradeDoMes(mes), [mes]);
  /* a marca do dia: tem tarefa (ou a próxima vez de uma) ou compromisso */
  const tem = useMemo(() => {
    const abertas = tarefas.filter(t => t.status === 'open');
    return new Set(
      grade.filter((d): d is string => !!d && (d < hoje ? abertas.some(t => t.due_date === d) : abertas.some(t => (d === hoje ? t.due_date <= d : caiNoDia(t, d)))) || (!!d && !!eu && agendaDoDia([], dados.compromissos, d, hoje, eu, dados.filmes).length > 0)),
    );
  }, [grade, tarefas, dados.compromissos, dados.filmes, hoje, eu]);
  const itens = useMemo(() => (eu ? agendaDoDia(tarefas, dados.compromissos, dia, hoje, eu, dados.filmes) : []), [tarefas, dados.compromissos, dados.filmes, dia, hoje, eu]);
  const ir = (n: -1 | 1) => {
    const m = somarMeses(mes, n);
    aoDia(m.slice(0, 7) === hoje.slice(0, 7) ? hoje : m);
  };
  return (
    <>
      <Passar titulo={`${nomeMes(mes)} ${mes.slice(0, 4)}`} rotulo={['Mês anterior', 'Próximo mês']} aoPassar={ir} />
      <View className="mb-6 rounded-lg border border-border bg-card px-1 py-2">
        <View className="flex-row">
          {INICIAIS.map((l, i) => (
            <Texto key={i} estilo="rotulo" tom="suave" className="flex-1 text-center" importantForAccessibility="no">
              {l}
            </Texto>
          ))}
        </View>
        {Array.from({ length: grade.length / 7 }, (_, s) => (
          <View key={s} className="flex-row">
            {grade.slice(s * 7, s * 7 + 7).map((d, i) =>
              d ? (
                <Pressable
                  key={d}
                  accessibilityRole="button"
                  accessibilityState={{ selected: d === dia }}
                  accessibilityLabel={`${diaFalado(d, hoje)}${tem.has(d) ? ', tem algo' : ''}`}
                  onPress={() => aoDia(d)}
                  className="min-h-toque flex-1 items-center justify-center py-1">
                  <View className={cn('h-9 w-9 items-center justify-center rounded-full', d === dia && 'bg-foreground')}>
                    <Texto className={cn(d === dia ? 'font-forte text-background' : d === hoje ? 'font-forte' : d < hoje ? 'text-muted-foreground' : '')}>{String(Number(d.slice(8)))}</Texto>
                  </View>
                  <View className={cn('mt-0.5 h-1.5 w-1.5 rounded-full', tem.has(d) ? 'bg-foreground' : 'bg-transparent')} />
                </Pressable>
              ) : (
                <View key={`v${i}`} className="flex-1" />
              ),
            )}
          </View>
        ))}
      </View>
      <ListaDoDia itens={itens} dia={dia} abrir={abrir} />
    </>
  );
}
