/* O Dia, a Semana e o Mês de Tarefas (a Agenda do PWA, js/agenda.js): o dia com o anterior e o próximo, e o mês em grade com uma marca
   nos dias que têm algo; o dia escolhido mostra a lista embaixo. Tarefa e compromisso juntos, o compromisso com o ícone do
   calendário (não se conclui), e a sessão de filme marcada, que abre o filme. A próxima vez de uma que se repete aparece no dia, sem círculo: conclui-se no dia dela. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { CalendarDays, ChevronLeft, ChevronRight, Droplet, Film, ListChecks, Moon, Plus, Repeat, UtensilsCrossed, type LucideIcon } from 'lucide-react-native';

import { Grupo, Icone, Linha, LinhaItem, Texto, useAviso } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { textoVenceu, type Compromisso, type Tarefa } from '@/dados/regras/hoje';
import { gradeDoDia, habitosNoDia, hmDe, type BlocoGrade } from '@/dados/regras/grade';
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
  const { concluir, feita } = useDados();
  const aviso = useAviso();
  const hoje = hojeStr();
  return (
    <>
      <Grupo rotulo={rotulo ?? (dia === hoje ? 'Hoje' : diaFalado(dia, hoje))}>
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

export function VistaDia({ tarefas, dia, aoDia, abrir, aoLista }: { tarefas: Tarefa[]; dia: string; aoDia: (d: string) => void; abrir: Abrir; aoLista?: () => void }) {
  const { dados, eu } = useDados();
  const hoje = hojeStr();
  const agora = useAgora(dia === hoje);
  const g = useMemo(() => {
    if (!eu) return null;
    const itens = agendaDoDia(tarefas, dados.compromissos, dia, hoje, eu, dados.filmes);
    const bebeu = (h: { id: string }) => Number(dados.entradas.find(e => e.goal_id === h.id && e.user_id === eu && e.on_day === hoje)?.amount ?? 0);
    return gradeDoDia(itens, habitosNoDia(dados.habitos, eu, dados.membros, dia, hoje, agora, bebeu), agora);
  }, [tarefas, dados.compromissos, dados.filmes, dados.habitos, dados.entradas, dados.membros, dia, hoje, eu, agora]);
  const nome = `${DIAS_SEMANA[new Date(`${dia}T12:00:00`).getDay()]}, ${curto(dia)}`;
  const criar = dia < hoje ? hoje : dia;
  return (
    <>
      <Passar titulo={nome} rotulo={['Dia anterior', 'Próximo dia']} aoPassar={n => aoDia(somarDias(dia, n))} />
      {g?.atrasadas.length ? (
        <Grupo>
          <Linha titulo={`${g.atrasadas.length} ${g.atrasadas.length === 1 ? 'atrasada' : 'atrasadas'} na lista`} aoTocar={aoLista} />
        </Grupo>
      ) : null}
      {g?.semHora.length ? <ListaDoDia itens={g.semHora} dia={dia} abrir={abrir} rotulo="Sem horário" vazio={false} /> : null}
      {g ? <GradeDasHoras g={g} agora={agora} abrir={abrir} /> : null}
      <Grupo>
        <Linha titulo="Nova tarefa" icone={Plus} aoTocar={() => abrir.tarefa(null, criar)} rotuloAcessivel="Nova tarefa neste dia" />
        <Linha titulo="Novo compromisso" icone={Plus} aoTocar={() => abrir.compromisso(null, criar)} rotuloAcessivel="Novo compromisso neste dia" />
      </Grupo>
    </>
  );
}

/* a hora de agora, em minutos, só no dia de hoje; anda a cada minuto */
function useAgora(ligado: boolean) {
  const ler = () => (ligado ? new Date().getHours() * 60 + new Date().getMinutes() : null);
  const [m, setM] = useState(ler);
  useEffect(() => {
    setM(ler());
    if (!ligado) return;
    const id = setInterval(() => setM(ler()), 60000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ligado]);
  return m;
}

/* 15 min = 20 px; a coluna das horas à esquerda e os blocos à direita, até 2 lado a lado */
const PX = 20;
const HORAS = 44;
function GradeDasHoras({ g, agora, abrir }: { g: NonNullable<ReturnType<typeof gradeDoDia>>; agora: number | null; abrir: Abrir }) {
  const [varios, setVarios] = useState<BlocoGrade[] | null>(null);
  const { concluir, feita } = useDados();
  const aviso = useAviso();
  const y = (m: number) => ((m - g.h0 * 60) / 15) * PX + 10; // 10 px no alto para a primeira hora não colar na borda
  const horas = Array.from({ length: g.h1 - g.h0 }, (_, i) => g.h0 + i);
  return (
    <>
      <View accessibilityLabel="Agenda do dia" className="mb-6 rounded-lg border border-border bg-card" style={{ height: y(g.h1 * 60) + 10 }}>
        {horas.map(h => (
          <View key={h} pointerEvents="none" className="absolute left-0 right-0 flex-row items-start" style={{ top: y(h * 60) }} importantForAccessibility="no-hide-descendants">
            <Texto estilo="rotulo" tom="suave" className="-mt-1.5 pl-2 normal-case tracking-normal" style={{ width: HORAS }}>
              {`${h}:00`}
            </Texto>
            <View className="h-px flex-1 bg-border" />
          </View>
        ))}
        <View className="absolute bottom-0 right-1 top-0" style={{ left: HORAS + 4 }}>
          {g.blocos.map(b => (
            <View key={b.id} className="absolute p-0.5" style={{ top: y(b.s), height: Math.max(2, Math.round((b.e - b.s) / 15)) * PX, left: `${(b.col * 100) / b.n}%`, width: `${100 / b.n}%` }}>
              <Bloco b={b} abrir={abrir} aoVarios={() => setVarios(b.k === 'varios' ? b.itens : null)} />
            </View>
          ))}
          {agora != null && agora >= g.h0 * 60 ? <View pointerEvents="none" className="absolute left-0 right-0 h-0.5 bg-destructive" style={{ top: y(agora) }} accessibilityLabel={`Agora, ${hmDe(agora)}`} /> : null}
        </View>
      </View>
      {varios ? (
        <Grupo rotulo="No mesmo horário">
          {varios.map(b => {
            const t = tarefaDe(b);
            return t ? (
              <LinhaItem
                key={b.id}
                titulo={b.titulo}
                detalhe={[`${hmDe(b.s)}–${hmDe(b.e)}`]}
                rotuloConcluir={`Concluir ${b.titulo}`}
                aoConcluir={() => (setVarios(v => v?.filter(x => x.id !== b.id) || null), aviso(feita(t), { desfazer: concluir(t) }))}
                aoTocar={() => tocar(b, abrir)}
              />
            ) : (
              <LinhaItem key={b.id} titulo={b.titulo} detalhe={[`${hmDe(b.s)}–${hmDe(b.e)}`]} icone={iconeDe(b)} aoTocar={() => tocar(b, abrir)} />
            );
          })}
          <Linha titulo="Fechar" aoTocar={() => setVarios(null)} />
        </Grupo>
      ) : null}
    </>
  );
}

const iconeDe = (b: BlocoGrade): LucideIcon =>
  b.k !== 'item' ? (b.k === 'sono' ? Moon : b.k === 'agua' ? Droplet : b.k === 'refeicao' ? UtensilsCrossed : ListChecks) : b.i.tipo === 'compromisso' ? CalendarDays : b.i.tipo === 'filme' ? Film : b.i.tipo === 'tarefa' && b.i.previsto ? Repeat : ListChecks;
/* a tarefa que já se conclui (hoje ou atrasada; a próxima vez de uma que se repete, não) */
const tarefaDe = (b: BlocoGrade) => (b.k === 'item' && b.i.tipo === 'tarefa' && !b.i.previsto && b.i.t.due_date <= hojeStr() ? b.i.t : null);
function tocar(b: BlocoGrade, abrir: Abrir) {
  if (b.k === 'item') return b.i.tipo === 'compromisso' ? abrir.compromisso(b.i.e) : b.i.tipo === 'filme' ? abrir.filme(b.i.id) : abrir.tarefa(b.i.t);
  if (b.k !== 'varios') abrir.habito?.(b.g.id);
}

/* um bloco: a tarefa com o círculo (concluir), o resto com o ícone; o nome e a hora, cortados ao caber */
function Bloco({ b, abrir, aoVarios }: { b: BlocoGrade; abrir: Abrir; aoVarios: () => void }) {
  const { concluir, feita } = useDados();
  const aviso = useAviso();
  const tarefa = tarefaDe(b);
  const curto = b.e - b.s <= 30;
  const det = b.k === 'item' ? `${hmDe(b.s)}–${hmDe(b.e)}` : b.k === 'varios' ? '' : b.det;
  const habito = b.k === 'sono' || b.k === 'agua' || b.k === 'refeicao';
  return (
    <View className={cn('flex-1 flex-row items-start gap-1.5 overflow-hidden rounded-md border px-2 py-1', habito ? 'border-border bg-muted' : 'border-primary bg-secondary')}>
      {tarefa ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Concluir ${b.titulo}`}
          hitSlop={8}
          onPress={() => aviso(feita(tarefa), { desfazer: concluir(tarefa) })}
          className="mt-0.5 h-4 w-4 rounded-full border-2 border-muted-foreground"
        />
      ) : (
        <View className="mt-0.5">
          <Icone icone={iconeDe(b)} tamanho={15} cor="muted-foreground" />
        </View>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel={[b.titulo, det].filter(Boolean).join(', ')} onPress={() => (b.k === 'varios' ? aoVarios() : tocar(b, abrir))} className="flex-1">
        <Texto estilo="detalhe" numberOfLines={curto ? 1 : 2} className="font-media">
          {curto && det ? `${b.titulo} · ${det}` : b.titulo}
        </Texto>
        {!curto && det ? (
          <Texto estilo="rotulo" tom="suave" numberOfLines={1} className="normal-case tracking-normal">
            {det}
          </Texto>
        ) : null}
      </Pressable>
    </View>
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
