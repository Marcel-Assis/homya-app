/* A página do hábito (no lugar da janela longa, Gus 25/10; o padrão no documento "Páginas dedicadas"): voltar leva para onde a
   pessoa estava (Hoje ou Eu), "Editar" no alto, a capa com o número do período e até 3 seções no segmentado, a primeira sempre "o que
   faço agora" e a última o Acompanhamento. Tudo o que se faz é livre, com o progresso do dia e da semana; no Grátis, as
   análises (gráfico, média, recorde, o mês e o ano) aparecem borradas com o convite do Plus por cima (PreviaPlus), e os meses anteriores numa linha do Plus (useTravas, Gus 25/10). Treino (Hevy, Strong): Treino · Histórico · Evolução, com a página do
   exercício. Dieta (MyFitnessPal, Yazio): Hoje · Plano · Evolução. Os outros: Hoje · Histórico · Evolução. O peso e o jejum têm a
   Evolução do assunto (PaginaNumero); o de marcar, o contar, respirar e luta ficam com os dias, a sequência e o Desempenho. */
import { exemplosDoHabito } from '@/dados/regras/myaDasPaginas';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarDays, Target, Trophy } from 'lucide-react-native';

import { Anel, Barras, Bloco, Blocos, CartaoVidro, Grupo, Linha, AbasSeda, Segmentado, Texto, Vazio } from '@/components/ui';
import { tam } from '@/tema/escala';
import { marcoDeHoje, recorde } from '@/dados/regras/habitos/parar';
import { CartaoDoMarco, MarcosParar } from '@/components/eu/MarcosParar';
import { noHorario, noitesDaSemana } from '@/dados/regras/habitos/sono';
import { Tela } from '@/components/ui/Tela';
import { JanelaHabito, VerHabito } from '@/components/eu/JanelaHabito';
import { LinhaPlus, PreviaPlus, useTravas } from '@/components/eu/Plus';
import { AnaliseHabito, useSugestaoDaIA } from '@/components/eu/AnaliseHabito';
import { fraseDaPerda } from '@/dados/regras/habitos/analise';
import { Luta } from '@/components/eu/Luta';
import { Respirar } from '@/components/eu/Respirar';
import { Corridas, EvolucaoCorrida } from '@/components/eu/PaginaCorrida';
import { EvolucaoLeitura, Livros } from '@/components/eu/PaginaLeitura';
import { EvolucaoEstudo, Materias } from '@/components/eu/PaginaEstudo';
import { EvolucaoSono, SemanaDeSono } from '@/components/eu/PaginaSono';
import { EvolucaoJejum, EvolucaoNumero } from '@/components/eu/PaginaNumero';
import { Ciclos, EvolucaoAgua, EvolucaoCiclo, EvolucaoParar } from '@/components/eu/PaginaOutros';
import { useHabitos } from '@/dados/habitos';
import { useDuplas, useResumosDaDupla } from '@/dados/duplas';
import { duplaDoHabito, lados } from '@/dados/regras/habitos/dupla';
import { CartaoDupla, ComoVocesEstao, DiaADia, LinhaFazerJunto, SairDaDupla } from '@/components/eu/Dupla';
import { duracao, fmt, GPLU, GPER, inicio, sequencia, type Ctx, type Habito } from '@/dados/regras/habitos';
import { balancoDoDia, diarioDoBalanco, mediasDoBalanco } from '@/dados/regras/habitos/energia';
import { progresso } from '@/dados/regras/habitos/progresso';
import { exercicios, recordeDe, series, todosDoTreino, nomeDoExercicio, type Anotado } from '@/dados/regras/habitos/treino';
import { curto, somarDias } from '@/lib/datas';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { porItem } from '@/lib/porItem';


const DIA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const diaDe = (d: string) => `${DIA[new Date(d + 'T12:00:00').getDay()]}, ${curto(d)}`;
/* sempre em kg (era "3,4 t"; pente fino de UX, Gus 13/12/2026: a mesma medida em todo lugar) */
const peso = (kg: number) => `${fmt(Math.round(kg))} kg`;
const nf = (v: number) => Math.round(v).toLocaleString('pt-BR');

type Secao = 'hoje' | 'meio' | 'evolucao';

function PaginaHabito() {
  const { id, de } = useLocalSearchParams<{ id: string; de?: string }>();
  const router = useRouter();
  const { ctx } = useHabitos();
  const { duplas } = useDuplas();
  useResumosDaDupla();
  const travas = useTravas();
  const [sec, setSec] = useState<Secao>('hoje');
  const [editar, setEditar] = useState<'editar' | 'pausar' | null>(null);
  const [calma, setCalma] = useState(false);
  const [luta, setLuta] = useState<Habito | null>(null);
  const g = ctx?.habitos.find(x => x.id === id);
  const deHoje = de === 'hoje';
  const voltar: [string, '/' | '/eu' | '/resumo'] = deHoje ? ['Hoje', '/'] : de === 'semana' || de === 'resumo' ? ['Resumo', '/resumo'] : ['Pessoal', '/eu'];
  if (!ctx) return null;
  if (!g)
    return (
      <Tela titulo="Hábito" voltar={voltar} aba={deHoje ? 'index' : 'eu'}>
        <Vazio icone={Target} titulo="Não existe mais" texto="Este hábito foi excluído." />
      </Tela>
    );
  const P = progresso(g, ctx);
  /* feito junto com alguém da casa (DEC-M-121): o cartão da dupla fica no lugar da capa */
  const dupla = duplaDoHabito(g, duplas);
  const juntos = dupla?.status === 'active' && ctx.membros.some(m => m.user_id === lados(dupla, ctx.eu).outro) ? dupla : null;
  const seq = sequencia(g, ctx).n;
  const per = String(g.period || 'week');
  const editarBtn =
    g.status === 'done' ? (
      <View />
    ) : (
      <Pressable accessibilityRole="button" accessibilityLabel={`Editar ${g.title}`} onPress={() => setEditar('editar')} className="min-h-toque justify-center px-2">
        <Texto estilo="botao" tom="destaque">
          Editar
        </Texto>
      </Pressable>
    );
  const abrirEx = (ex: string) => router.navigate({ pathname: '/habito/[id]/[ex]', params: { id: g.id, ex } });
  const meio = g.kind === 'diet' ? 'Plano' : g.kind === 'run' ? 'Corridas' : g.kind === 'read' ? 'Livros' : g.kind === 'study' ? 'Matérias' : g.kind === 'sleep' ? 'Semana' : g.kind === 'cycle' ? 'Ciclos' : g.kind === 'quit' ? 'Recaídas' : 'Histórico';
  const sair = () => (router.canGoBack() ? router.back() : router.navigate(voltar[1]));
  const ver = (so: Parameters<typeof VerHabito>[0]['so'], extra?: Partial<Parameters<typeof VerHabito>[0]>) => (
    <VerHabito
      g={g}
      c={ctx}
      so={so}
      aoEditar={() => setEditar('editar')}
      aoPausar={() => setEditar('pausar')}
      aoFechar={sair}
      aoRespirar={() => setCalma(true)}
      aoLutar={() => setLuta(g)}
      {...extra}
    />
  );
  /* a capa: "1,3 L de 2 L" e o resto embaixo ("hoje"); no ciclo, o dia e a duração embaixo */
  const capa = partesDaCapa(g.kind, String(P.val), P.de ? String(P.de) : '');
  /* a dieta conta as refeições da semana na capa ("19 de 28 refeições na semana"), mesmo com o período do dia */
  const rotuloCapa = (P.anel && g.kind === 'fast') || g.kind === 'cycle' || g.kind === 'number' ? 'Agora' : g.kind === 'quit' ? 'Até agora' : per === 'day' && g.kind !== 'diet' ? 'Hoje' : per === 'month' ? 'Este mês' : 'Esta semana';
  /* o jejum em andamento: o anel é o desse jejum (as horas), não os dias da semana (Codex, #364) */
  let pctCapa = P.anel && g.kind === 'fast' ? P.anel.pct : P.pct;
  /* o sono (DEC-M-063): "0 de 7 noites, faltam 7" numa quarta, ao lado de "média 7h06", se contradizia. A capa mostra a média
     da semana contra o alvo e as noites no alvo só entre as que já passaram */
  const sonoCapa = g.kind === 'sleep' ? capaDoSono(g, ctx) : null;
  if (sonoCapa) pctCapa = sonoCapa.pct;
  const detalheCapa = [
    /* sem o primeiro número, "— de 75 kg" não se lê: o alvo vai para o detalhe */
    capa.de && P.val === '—' ? `meta ${capa.de}` : '',
    capa.resto && capa.resto.toLowerCase() !== rotuloCapa.toLowerCase() ? capa.resto : '',
    P.falta,
    g.kind === 'quit' ? `recorde ${recorde(g, ctx)} dias` : '',
    seq ? `${seq} ${seq === 1 ? (GPER[per] || GPER.week)[0].toLowerCase() : GPLU[per] || 'semanas'} seguid${seq === 1 ? 'a' : 'as'}` : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Tela titulo={g.title} voltar={voltar} aba={deHoje ? 'index' : 'eu'} direita={editarBtn} mya={exemplosDoHabito(g.kind)}>
      {/* as abas sublinhadas logo abaixo do título (Homya Seda, DEC-M-022) */}
      <View className="mb-5">
        <AbasSeda
          rotulo="Seções do hábito"
          opcoes={[
            ['hoje', 'Registrar'],
            ['meio', meio],
            ['evolucao', 'Evolução'],
          ]}
          valor={sec}
          aoMudar={setSec}
        />
      </View>
      {/* a capa na Seda (varredura, Gus 04/12: "espaço desnecessário"): o número à esquerda e o anel do quanto falta à direita,
          sem repetir o que o número já diz ("de 365" e "faltam 345 para 365 dias"; "Hoje" e "hoje"); o recorde do parar entra aqui */}
      {juntos ? <CartaoDupla g={g} c={ctx} d={juntos} aoAnotar={() => setSec('hoje')} /> : null}
      {juntos ? null : (
      <CartaoVidro estilo={{ marginBottom: tam(16) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: tam(16) }}>
          <View style={{ flex: 1 }}>
            <Texto estilo="rotulo" tom="suave">
              {rotuloCapa}
            </Texto>
            <Texto estilo="numero" className="mt-1">
              {sonoCapa ? sonoCapa.valor : capa.de && P.val !== '—' ? `${P.val} de ${capa.de}` : String(P.val)}
            </Texto>
            {sonoCapa || detalheCapa ? (
              <Texto estilo="detalhe" tom="suave" className="mt-1">
                {sonoCapa ? sonoCapa.detalhe : detalheCapa}
              </Texto>
            ) : null}
          </View>
          {P.alvo > 0 && g.kind !== 'number' ? <Anel pct={pctCapa} meio={`${Math.min(100, Math.round(pctCapa * 100))}%`} rotulo={`${rotuloCapa}: ${Math.round(pctCapa * 100)}%`} tamanho={tam(64)} /> : null}
        </View>
      </CartaoVidro>
      )}
      {/* Parar de: os marcos no caminho e, no dia de um, o cartão com Compartilhar (DEC-M-212) */}
      {g.kind === 'quit' ? <MarcosParar g={g} c={ctx} /> : null}
      {g.kind === 'quit' && marcoDeHoje(g, ctx) ? <CartaoDoMarco g={g} c={ctx} m={marcoDeHoje(g, ctx)!} /> : null}
      {juntos || dupla?.partner === ctx.eu ? null : <LinhaFazerJunto g={g} c={ctx} />}

      {sec === 'hoje' ? (
        <View>
          {ver(['registrar'], { aoExercicio: g.kind === 'gym' ? abrirEx : undefined, ...(g.kind === 'diet' ? { parte: 'hoje' as const } : {}) })}
          {g.kind === 'gym' ? <NumerosDoTreino g={g} c={ctx} /> : null}
          {juntos ? <DiaADia g={g} c={ctx} d={juntos} /> : null}
          {dupla && (juntos || dupla.created_by === ctx.eu) ? <SairDaDupla c={ctx} d={dupla} /> : null}
          {/* zona 7: o raro, no fim do que se faz */}
          {ver(['acoes'])}
        </View>
      ) : sec === 'meio' ? (
        g.kind === 'diet' ? (
          ver(['registrar'], { parte: 'plano' })
        ) : g.kind === 'read' ? (
          <Livros g={g} />
        ) : g.kind === 'study' ? (
          <Materias g={g} c={ctx} />
        ) : g.kind === 'sleep' ? (
          <SemanaDeSono g={g} c={ctx} />
        ) : g.kind === 'cycle' ? (
          <Ciclos g={g} c={ctx} desde={travas.histDesde} />
        ) : g.kind === 'run' ? (
          <Corridas g={g} c={ctx} desde={travas.histDesde} />
        ) : g.kind === 'gym' ? (
          <Sessoes g={g} c={ctx} desde={travas.histDesde} />
        ) : (
          <Historico g={g} c={ctx} ver={ver} />
        )
      ) : (
        <View>
          {juntos ? <ComoVocesEstao g={g} c={ctx} d={juntos} /> : null}
          <Evolucao g={g} c={ctx} ver={ver} abrirEx={abrirEx} />
        </View>
      )}

      {editar ? <JanelaHabito alvo={{ id: g.id }} inicio={editar} aoFechar={() => setEditar(null)} /> : null}
      <Respirar aberta={calma} g={g} aoFechar={() => setCalma(false)} />
      <Luta g={luta} aoFechar={() => setLuta(null)} />
    </Tela>
  );
}

/* a Evolução (DEC-M-063): a análise (como você está, o que a gente percebeu e a ideia da semana) e os números do assunto são do
   Plus; o calendário, o que a pessoa fez, fica livre. No Grátis, o calendário vem primeiro e a análise de verdade fica embaixo,
   apagada, com a faixa dizendo o que já está pronto com os dados da pessoa. */
function Evolucao({ g, c, ver, abrirEx }: { g: Habito; c: Ctx; ver: (so: ['calendario']) => React.ReactNode; abrirEx: (ex: string) => void }) {
  const travas = useTravas();
  const ctx = c;
  const ia = useSugestaoDaIA(g);
  const analise = (
    <PreviaPlus titulo={`A análise de ${g.title.toLowerCase()}`} motivo="As análises dos hábitos (como você está, o que ajuda e o que atrapalha) são do Homya Plus." perda={fraseDaPerda(g, c, !!ia)} altura={travas.graficos ? 520 : undefined}>
      <View>
        <AnaliseHabito g={g} c={c} />
        {g.kind === 'gym' ? <EvolucaoTreino g={g} c={ctx} aoEx={abrirEx} /> : g.kind === 'diet' ? <EvolucaoDieta g={g} c={ctx} desde={travas.histDesde} /> : g.kind === 'run' ? <EvolucaoCorrida g={g} c={ctx} /> : g.kind === 'read' ? <EvolucaoLeitura g={g} c={ctx} /> : g.kind === 'study' ? <EvolucaoEstudo g={g} c={ctx} /> : g.kind === 'sleep' ? <EvolucaoSono g={g} c={ctx} /> : g.kind === 'water' ? <EvolucaoAgua g={g} c={ctx} /> : g.kind === 'quit' ? <EvolucaoParar g={g} c={ctx} /> : g.kind === 'cycle' ? <EvolucaoCiclo g={g} c={ctx} /> : g.kind === 'number' ? <EvolucaoNumero g={g} c={ctx} /> : g.kind === 'fast' ? <EvolucaoJejum g={g} c={ctx} /> : <NumerosDaSemana g={g} c={ctx} />}
      </View>
    </PreviaPlus>
  );
  return travas.graficos ? (
    <View>
      {ver(['calendario'])}
      {analise}
    </View>
  ) : (
    <View>
      {analise}
      {ver(['calendario'])}
    </View>
  );
}

/* o Histórico dos outros hábitos: os registros do mês atual (todos com o Plus) */
function Historico({ g, c, ver }: { g: Habito; c: Ctx; ver: (so: ['registros'], extra: { desde: string | null }) => React.ReactNode }) {
  const travas = useTravas();
  const tem = c.entradas.some(e => e.goal_id === g.id);
  if (!tem) return <Vazio icone={CalendarDays} titulo="Nenhum registro ainda" texto="Registre em Hoje: cada vez aparece aqui, com Desfazer." />;
  return <View>{ver(['registros'], { desde: travas.histDesde })}</View>;
}

/* os números da semana, livres: em quantos dias registrou e a sequência de agora */
function NumerosDaSemana({ g, c }: { g: Habito; c: Ctx }) {
  const sem = inicio('week', c.hoje);
  const dias = new Set(c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day >= sem).map(e => e.on_day)).size;
  const per = String(g.period || 'week'),
    seq = sequencia(g, c).n;
  return (
    <View>
      <Blocos>
        <Bloco className="w-[48.25%]" rotulo="Dias na semana" valor={String(dias)} detalhe="com registro" />
        {/* sem sequência, o zero desanima (DEC-M-063): no lugar, o que falta para começar uma */}
        <Bloco className="w-[48.25%]" rotulo="Sequência" valor={seq ? String(seq) : '—'} detalhe={seq ? (seq === 1 ? (GPER[per] || GPER.week)[0].toLowerCase() : GPLU[per] || 'semanas') : `bata o alvo ${(GPER[per] || GPER.week)[1]} para começar`} quente />
      </Blocos>
    </View>
  );
}

/* embaixo do treino de hoje: o volume da semana e o último treino */
function NumerosDoTreino({ g, c }: { g: Habito; c: Ctx }) {
  const T = todosDoTreino(g, c);
  const semana = T.filter(x => x.dia >= inicio('week', c.hoje));
  const ult = T.map(x => x.dia).sort().at(-1);
  return (
    <View>
      <Blocos>
        <Bloco className="w-[48.25%]" rotulo="Volume na semana" valor={semana.length ? peso(semana.reduce((t, x) => t + x.vol, 0)) : '—'} detalhe={semana.length ? `${semana.reduce((t, x) => t + x.s.length, 0)} séries` : 'nenhum treino ainda'} />
        <Bloco className="w-[48.25%]" rotulo="Último treino" valor={ult ? curto(ult) : '—'} detalhe={ult ? `${new Set(T.map(x => x.dia)).size} treinos no total` : 'nenhum ainda'} quente />
      </Blocos>
    </View>
  );
}

/* o histórico do treino, como no Hevy: cada dia, os exercícios com as séries e o volume (só o mês atual no Grátis) */
function Sessoes({ g, c, desde }: { g: Habito; c: Ctx; desde: string | null }) {
  const porDia = new Map<string, Anotado[]>();
  const T = todosDoTreino(g, c);
  T.filter(x => !desde || x.dia >= desde).forEach(x => porDia.set(x.dia, [...(porDia.get(x.dia) ?? []), x]));
  const dias = [...porDia.keys()].sort().reverse();
  const antigos = desde ? new Set(T.filter(x => x.dia < desde).map(x => x.dia)).size : 0;
  if (!dias.length && !antigos) return <Vazio icone={Target} titulo="Nenhum treino ainda" texto="Anote as séries em Registrar: cada dia aparece aqui." />;
  return (
    <View>
      {dias.map(d => {
        const L = porDia.get(d)!;
        return (
          <Grupo key={d} rotulo={`${diaDe(d)} · ${peso(L.reduce((t, x) => t + x.vol, 0))}`}>
            {L.map(x => (
              <Linha key={x.id} titulo={nomeDoExercicio(g, x.ex)} detalhe={series(x)} />
            ))}
          </Grupo>
        );
      })}
      {antigos ? <LinhaPlus titulo={`Mais ${antigos} ${antigos === 1 ? 'treino antigo' : 'treinos antigos'} com o Plus`} motivo={FRASE_HISTORICO} /> : null}
    </View>
  );
}

/* a evolução do treino (Strong): os treinos e o volume do mês e os recordes de cada exercício, do Plus (o da semana fica em Treino) */
function EvolucaoTreino({ g, c, aoEx }: { g: Habito; c: Ctx; aoEx: (ex: string) => void }) {
  const T = todosDoTreino(g, c).filter(x => x.dia >= inicio('month', c.hoje));
  return (
    <PreviaPlus titulo="Os treinos do mês e os recordes" motivo="As análises do treino (o mês, o volume e os recordes) são do Homya Plus.">
    <View>
      <View>
        <Blocos>
          <Bloco className="w-[48.25%]" rotulo="Treinos no mês" valor={String(new Set(T.map(x => x.dia)).size)} detalhe={`${T.reduce((t, x) => t + x.s.length, 0)} séries`} />
          <Bloco className="w-[48.25%]" rotulo="Volume no mês" valor={peso(T.reduce((t, x) => t + x.vol, 0))} detalhe="peso × repetições" quente />
        </Blocos>
      </View>
      <Grupo rotulo="Recordes" nota="O maior peso de cada exercício. Toque para ver as séries e cada vez que foi feito.">
        {exercicios(g).map(x => {
          const r = recordeDe(g, c, x.id);
          return <Linha key={x.id} icone={Trophy} titulo={x.n} valor={r ? `${fmt(r)} kg` : '—'} aoTocar={() => aoEx(x.id)} />;
        })}
      </Grupo>
    </View>
    </PreviaPlus>
  );
}

/* a evolução da dieta (Gus, 02/11: "o histórico de calorias do dia, a média de ingestão e gasto"): o que comeu e gastou hoje (livre),
   as médias e o gráfico de 7 ou 30 dias contra a meta (Plus, na prévia borrada) e o diário do mês atual com o que gastou (livre) */
function EvolucaoDieta({ g, c, desde }: { g: Habito; c: Ctx; desde: string | null }) {
  const [per, setPer] = useState<'7' | '30'>('7');
  const hoje = balancoDoDia(g, c);
  const D = diarioDoBalanco(g, c, desde);
  const antigos = desde ? diarioDoBalanco(g, c, null).length - D.length : 0;
  const n = Number(per),
    dias = Array.from({ length: n }, (_, i) => somarDias(c.hoje, i - n + 1)),
    B = dias.map(dia => ({ dia, ...balancoDoDia(g, c, dia) })),
    M = mediasDoBalanco(B),
    comMeta = B.filter(x => x.meta && x.comeu > 0),
    saldo = comMeta.length ? Math.round(comMeta.reduce((t, x) => t + (x.resta || 0), 0) / comMeta.length) : null;
  return (
    <View>
      <View>
        <Blocos>
          <Bloco className="w-[48.25%]" rotulo="Comeu hoje" valor={`${nf(hoje.comeu)} kcal`} detalhe="das refeições e de fora" />
          <Bloco className="w-[48.25%]" rotulo="Gastou hoje" valor={`${nf(hoje.gasto.total)} kcal`} detalhe={hoje.gasto.escrito ? 'do que você anotou' : hoje.gasto.total ? 'estimado pelo peso' : 'treino, corrida e luta'} quente />
        </Blocos>
      </View>
      <View className="mb-4">
        <Segmentado
          rotulo="Período"
          opcoes={[
            ['7', '7 dias'],
            ['30', '30 dias'],
          ]}
          valor={per}
          aoMudar={setPer}
        />
      </View>
      <PreviaPlus titulo="As médias e o gráfico das calorias" motivo="As médias de comer e gastar e o gráfico dos dias são do Homya Plus.">
        <View>
          <Blocos>
            <Bloco className="w-[48.25%]" rotulo="Comeu por dia" valor={`${nf(M.comeu)} kcal`} detalhe={`média de ${M.dias} ${M.dias === 1 ? 'dia anotado' : 'dias anotados'}`} />
            <Bloco className="w-[48.25%]" rotulo="Gastou por treino" valor={`${nf(M.gastou)} kcal`} detalhe={`média de ${M.treinos} ${M.treinos === 1 ? 'dia de treino' : 'dias de treino'}`} quente />
            {saldo != null ? (
              <Bloco className="w-full" rotulo="Saldo médio" valor={saldo >= 0 ? `${nf(saldo)} kcal abaixo` : `${nf(-saldo)} kcal acima`} detalhe="da meta, já com o que gastou" />
            ) : null}
          </Blocos>
        </View>
        <View className="mb-6 rounded-[20px] bg-card p-4">
          <Barras
            rotulo={`Calorias por dia, ${n} dias`}
            itens={B.map(x => ({
              rotulo: n === 7 ? DIA[new Date(x.dia + 'T12:00:00').getDay()].charAt(0) : x.dia === c.hoje || new Date(x.dia + 'T12:00:00').getDate() % 5 === 0 ? String(new Date(x.dia + 'T12:00:00').getDate()) : '',
              v: x.comeu,
              dica: `${diaDe(x.dia)}: comeu ${nf(x.comeu)} kcal${x.gasto.total ? `, gastou ${nf(x.gasto.total)}` : ''}${x.resta != null && x.comeu ? `, ${x.resta >= 0 ? `restaram ${nf(x.resta)}` : `passou ${nf(-x.resta)}`}` : ''}`,
            }))}
            media={M.comeu || undefined}
            alvo={hoje.meta || undefined}
            aviso={hoje.meta ? 'A linha cheia é a meta; a tracejada, a sua média. Toque num dia.' : 'A tracejada é a sua média. Toque num dia.'}
          />
        </View>
      </PreviaPlus>
      {D.length ? (
        <Grupo rotulo={desde ? 'Diário deste mês' : 'Diário'}>
          {D.map(x => (
            <Linha
              key={x.dia}
              titulo={diaDe(x.dia)}
              detalhe={[`${x.ref} ${x.ref === 1 ? 'refeição' : 'refeições'}`, x.gasto.total ? `gastou ${nf(x.gasto.total)}` : ''].filter(Boolean).join(' · ')}
              valor={`${nf(x.comeu)} kcal`}
            />
          ))}
        </Grupo>
      ) : (
        <Vazio icone={CalendarDays} titulo="Nada anotado ainda" texto="Marque as refeições em Hoje: cada dia aparece aqui, com as kcal." />
      )}
      {antigos > 0 ? <LinhaPlus titulo={`Mais ${antigos} ${antigos === 1 ? 'dia antigo' : 'dias antigos'} com o Plus`} motivo={FRASE_HISTORICO} /> : null}
    </View>
  );
}

/* a capa do sono: a média das noites da semana, o que falta por noite para o alvo e as noites no alvo entre as que já passaram */
function capaDoSono(g: Habito, c: Ctx) {
  const ns = noitesDaSemana(g, c).filter(x => x.plano),
    anot = ns.filter(x => x.n).map(x => x.n!.h),
    alvo = Number(g.target) || 8;
  if (!anot.length) return { valor: 'Nenhuma noite anotada', detalhe: `alvo de ${duracao(alvo)} por noite · anote de manhã`, pct: 0 };
  const m = anot.reduce((a, x) => a + x, 0) / anot.length,
    falta = Math.round((alvo - m) * 60),
    no = ns.filter(x => x.n && noHorario(g, x.n)).length;
  return {
    valor: `${duracao(m)} por noite`,
    detalhe: [`alvo de ${duracao(alvo)}`, falta > 0 ? `faltam ${falta} min por noite` : 'no alvo', `noites no alvo: ${no} de ${ns.length} até agora`].join(' · '),
    pct: Math.min(1, m / alvo),
  };
}

/* divide o "de" do progresso entre o número com a unidade (vai no alto) e o resto (vai embaixo); a palavra que já está no valor sai */
function partesDaCapa(kind: string, val: string, de: string) {
  if (!de) return { de: '', resto: '' };
  if (kind === 'cycle') return { de: '', resto: `ciclo de ${de}` };
  const m = /^([~\d.,]+(?:\s?(?:L|ml|km|h|kg)\b)?)\s*(.*)$/.exec(de);
  if (!m) return { de: '', resto: de };
  const resto = m[2] && val.includes(m[2].split(' ')[0]) ? m[2].split(' ').slice(1).join(' ') : m[2];
  return { de: m[1], resto };
}

export default porItem(PaginaHabito, 'id');
