/* A Semana e o Mês de Tarefas (a Agenda do PWA, js/agenda.js; o Dia saiu em 16/11: o dia em linha do tempo é o Hoje): a semana em lista, e o mês em grade com uma marca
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

type Abrir = { tarefa: (t: Tarefa | null, dia?: string) => void; compromisso: (e: Compromisso | null, dia?: string) => void; filme: (id: string) => void; habito?: (id: string) => void };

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

function ListaDoDia({ itens, dia, abrir, rotulo, vazio = true }: { itens: ItemAgenda[]; dia: string; abrir: Abrir; rotulo?: string; vazio?: boolean }) {
  const { concluir, feita, dados, eu } = useDados();
  const aviso = useAviso();
  const hoje = hojeStr();
  /* de quem é a vez, como na lista de Tarefas (DEC-M-258) */
  const vez = (t: Tarefa) => {
    if (!t.assigned_to || dados.membros.length < 2) return '';
    if (t.assigned_to === eu) return 'sua vez';
    const nome = dados.membros.find(m => m.user_id === t.assigned_to)?.display_name;
    return nome ? `vez de ${nome}` : '';
  };
  return (
    <>
      <Grupo rotulo={rotulo ?? (dia === hoje ? 'Hoje' : diaFalado(dia, hoje))}>
        {itens.length ? (
          itens.map(i =>
            i.tipo === 'compromisso' ? (
              <LinhaItem key={i.id} titulo={i.titulo} detalhe={[i.hora ? hora(i.hora) : 'o dia todo', 'compromisso']} icone={CalendarDays} aoTocar={() => abrir.compromisso(i.e)} />
            ) : i.tipo === 'filme' ? (
              <LinhaItem key={i.id} titulo={i.titulo} detalhe={[i.fim ? `${i.hora}–${i.fim}` : (i.hora ?? ''), 'sessão']} icone={Film} aoTocar={() => abrir.filme(i.id)} rotuloTocar={`Sessão de ${i.titulo}`} />
            ) : i.previsto ? (
              <LinhaItem key={i.id} titulo={i.titulo} detalhe={[i.hora ? hora(i.hora) : '', `próxima vez`].filter(Boolean)} icone={Repeat} aoTocar={() => abrir.tarefa(i.t)} />
            ) : (
              <LinhaItem
                key={i.id}
                titulo={i.titulo}
                detalhe={[i.atrasado ? textoVenceu(i.t.due_date, hoje) : i.hora ? hora(i.hora) : '', vez(i.t)].filter(Boolean)}
                estado={i.atrasado ? 'atrasado' : 'normal'}
                rotuloConcluir={`Concluir ${i.titulo}`}
                aoConcluir={() => aviso(feita(i.t), { desfazer: concluir(i.t) })}
                aoTocar={() => abrir.tarefa(i.t)}
              />
            ),
          )
        ) : vazio ? (
          <Texto tom="suave" className="px-4 py-3">
            Nada neste dia.
          </Texto>
        ) : null}
        {/* criar no dia: as linhas com + no fim do grupo, como em todo o app (antes eram dois botões soltos) */}
        {vazio ? <Linha titulo="Nova tarefa" icone={Plus} aoTocar={() => abrir.tarefa(null, dia < hoje ? hoje : dia)} rotuloAcessivel="Nova tarefa neste dia" /> : null}
        {vazio ? <Linha titulo="Novo compromisso" icone={Plus} aoTocar={() => abrir.compromisso(null, dia < hoje ? hoje : dia)} rotuloAcessivel="Novo compromisso neste dia" /> : null}
      </Grupo>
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
      <View className="mb-6 rounded-[20px] bg-card px-1 py-2">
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
                  <View className={cn('h-9 w-9 items-center justify-center rounded-full', d === dia && 'bg-primary')}>
                    <Texto className={cn(d === dia ? 'font-forte text-primary-foreground' : d === hoje ? 'font-forte' : d < hoje ? 'text-muted-foreground' : '')}>{String(Number(d.slice(8)))}</Texto>
                  </View>
                  <View className={cn('mt-0.5 h-1.5 w-1.5 rounded-full', tem.has(d) ? 'bg-primary' : 'bg-transparent')} />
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

/* a Semana (Gus 25/10, "Páginas dedicadas": a agenda com a semana e o mês), como a lista do Calendário do iPhone: os 7 dias a
   partir do dia escolhido (hoje, ao abrir), cada um com o que tem; o que venceu fica só em Hoje; os dias seguidos sem nada viram
   uma linha só, que abre o Dia para marcar algo */
export function VistaSemana({ tarefas, dia, aoDia, abrir, aoAbrirDia }: { tarefas: Tarefa[]; dia: string; aoDia: (d: string) => void; abrir: Abrir; aoAbrirDia: (d: string) => void }) {
  const { dados, eu } = useDados();
  const hoje = hojeStr();
  const dias = useMemo(() => Array.from({ length: 7 }, (_, i) => somarDias(dia, i)), [dia]);
  const itens = useMemo(
    () => dias.map(d => (eu ? agendaDoDia(tarefas, dados.compromissos, d, hoje, eu, dados.filmes).filter(i => d === hoje || !(i.tipo === 'tarefa' && i.atrasado)) : [])),
    [dias, tarefas, dados.compromissos, dados.filmes, hoje, eu],
  );
  const fim = dias[6];
  const titulo = dia.slice(5, 7) === fim.slice(5, 7) ? `${Number(dia.slice(8))} a ${Number(fim.slice(8))} de ${nomeMes(dia)}` : `${curto(dia)} a ${curto(fim)}`;
  const nome = (d: string) => (d === hoje ? 'Hoje' : d === somarDias(hoje, 1) ? 'Amanhã' : `${DIAS_SEMANA[new Date(`${d}T12:00:00`).getDay()]}, ${curto(d)}`);
  /* os dias seguidos sem nada juntos: [primeiro, último] */
  const blocos: ({ k: 'dia'; d: string; i: number } | { k: 'livre'; de: string; ate: string })[] = [];
  dias.forEach((d, i) => {
    const ult = blocos[blocos.length - 1];
    if (itens[i].length) blocos.push({ k: 'dia', d, i });
    else if (ult?.k === 'livre') ult.ate = d;
    else blocos.push({ k: 'livre', de: d, ate: d });
  });
  return (
    <>
      <Passar titulo={titulo} rotulo={['Semana anterior', 'Próxima semana']} aoPassar={n => aoDia(somarDias(dia, n * 7))} />
      {blocos.map(b =>
        b.k === 'dia' ? (
          <ListaDoDia key={b.d} itens={itens[b.i]} dia={b.d} abrir={abrir} rotulo={nome(b.d)} vazio={false} />
        ) : (
          <Grupo key={b.de}>
            <Linha
              titulo={b.de === b.ate ? nome(b.de) : `${nome(b.de)} a ${nome(b.ate).split(',')[0].toLowerCase()}`}
              valor="nada marcado"
              aoTocar={() => aoAbrirDia(b.de)}
              rotuloAcessivel={`${nome(b.de)}${b.de === b.ate ? '' : ` a ${nome(b.ate)}`}, nada marcado. Abrir o dia`}
            />
          </Grupo>
        ),
      )}
    </>
  );
}
