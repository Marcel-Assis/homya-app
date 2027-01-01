/* A janela da tarefa (SHEETS.task do PWA, js/tasks.js): nova ou aberta para mudar. À vista, só o nome, as pílulas (dia, hora, repete e
   quem faz) e uma linha com as próximas vezes; o detalhe de cada escolha abre dentro da pílula dela, e o raro mora em "Mais detalhes"
   (DEC-M-255). Aberta para mudar, conclui pelo círculo ao lado do nome e salva no "Salvar" de baixo; com erro, fica aberta. A de outra
   pessoa abre para ler, concluir e marcar os passos. */
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Bell, BellPlus, Calendar, CalendarX, Check, Clock, ListTree, Circle, Hourglass, House, Plus, Repeat, ShoppingCart, SkipForward, User, UserCheck, Users, X } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { JanelaRemedio } from '@/components/tarefas/JanelaRemedio';
import { horariosDoRemedio, remedioDe } from '@/dados/regras/remedios';
import { lerHora } from '@/components/casa/Quando';
import { DIAS_FICHAS, Erro, Rotulo, alternar } from '@/components/eu/campos';
import { LinhaMais } from '@/components/eu/LinhaMais';
import { PilulasEscolha } from '@/components/ui/PilulasEscolha';
import { diasPerto } from '@/dados/regras/pilulasRapidas';
import {
  Abre,
  Botao,
  CalendarioDia,
  Campo,
  CirculoDoItem,
  Escolha,
  Fichas,
  Grupo,
  Icone,
  Janela,
  Linha,
  LinhaChave,
  PilulasProntas,
  ChaveQuemVe,
  Texto,
  type CampoRef,
  useAviso,
  EntradaDeTexto,
} from '@/components/ui';
import { useCasa } from '@/dados/casa';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
import { oferecerConvite } from '@/dados/convite';
import { useNasceSoMeu } from '@/dados/origem';
import { novoId } from '@/dados/fila';
import { comodosDe, podeProporTirar, votoDaTarefa } from '@/dados/regras/casa';
import { textoVenceu, venceu, type Passo, type Tarefa } from '@/dados/regras/hoje';
import {
  AVISOS,
  colunasDe,
  compraDoPasso,
  erroDaTarefa,
  formDe,
  marcarComTempo,
  passosDosComodos,
  podeMudar,
  proximasVezes,
  regraDe,
  rotuloRepetir,
  somarMin,
  tempoDoPasso,
  textoDoAviso,
  historicoDaTarefa,
  sugestoesDeTarefa,
  lerTarefaEscrita,
  comEscrita,
  comEscolha,
  type FormTarefa,
  type TipoRepetir,
} from '@/dados/regras/tarefas';
import { useTarefas } from '@/dados/tarefas';
import { JanelaPlanos } from '@/components/eu/Planos';
import { useJanelaPlanos, useTravas } from '@/components/eu/Plus';
import { usePerfil } from '@/dados/perfil';
import { fraseDoLimite } from '@/dados/regras/planos';
import { DoHabito } from './DoHabito';
import { irmasNaAgenda } from '@/dados/regras/habitos/agenda';
import { AbrirOProjeto } from './Etapa';
import { useNoAdicionar, type DentroDoAdicionar } from '@/components/noAdicionar';
import { useConcluirTarefa } from './LinhaBloco';
import { curto, diaFalado, diaLocal, hojeStr, hora, somarDias } from '@/lib/datas';
import { cn } from '@/lib/cn';
import { BotaoLevarParaCasa } from '@/components/casa/LevarParaCasa';
import { useTema } from '@/tema/TemaProvider';

/* alvo: { t } abre uma tarefa; { t: null } abre uma nova (no dia, se veio do Dia ou do Mês) */
export type AlvoTarefa = { t: Tarefa | null; dia?: string } | null;

export function JanelaTarefa({ alvo, aoFechar }: { alvo: AlvoTarefa; aoFechar: () => void }) {
  const { cheio } = usePerfil();
  const { dados } = useDados();
  if (!alvo) return <Janela aberta={false} titulo="" aoFechar={aoFechar} children={null} />;
  /* o remédio (opts.rem) abre a janela dele, com todos os horários juntos */
  const rem = alvo.t ? remedioDe(alvo.t) : null;
  if (rem) {
    const hs = horariosDoRemedio(dados.tarefas, rem.g);
    return <JanelaRemedio alvo={{ hs: hs.length ? hs : [alvo.t!] }} aoFechar={aoFechar} />;
  }
  /* no Grátis, até 30 tarefas por fazer: a nova abre o Plus; as que já existem abrem como sempre */
  if (!alvo.t && cheio('tasks')) return <JanelaPlanos aberta motivo={fraseDoLimite('tasks')} aoFechar={aoFechar} />;
  return <Form key={alvo.t?.id ?? `nova-${alvo.dia ?? ''}`} t={alvo.t} dia={alvo.dia} aoFechar={aoFechar} />;
}

/* a hora da tarefa (Gus 14/12/2026, DEC-M-193): só "Sem hora" ou "Escolher hora". Escolher abre ali mesmo o campo de hora, igual ao
   de todo o app (máscara 00:00, teclado de números); a pílula de cima já mostra "Às 18:30". Manhã/Tarde/Noite eram atalhos para
   08:00/14:00/20:00 e gravavam só a hora: as tarefas salvas seguem iguais */
function EscolherHora({ hora, aoHora, fechar }: { hora: string; aoHora: (h: string) => void; fechar: () => void }) {
  const [digitando, setDigitando] = useState(!!hora);
  /* o texto do campo fica aqui: a hora só vale quando está inteira ("18:30"), ou ao sair do campo ("18" vira 18:00) */
  const [txt, setTxt] = useState(lerHora(hora) ?? '');
  const certa = lerHora(hora);
  /* a hora errada ("25:00") vai ao formulário como está, para o Criar não salvar outra hora calado: o erro aparece embaixo do campo */
  const digitar = (v: string) => {
    setTxt(v);
    if (v.length === 5) aoHora(v);
  };
  const errada = txt.length === 5 && !lerHora(txt);
  return (
    <>
      <PilulasEscolha<'sem' | 'escolher'>
        rotulo="Hora"
        opcoes={[
          { v: 'sem', titulo: 'Sem hora' },
          { v: 'escolher', titulo: 'Escolher hora' },
        ]}
        valor={digitando || certa ? 'escolher' : 'sem'}
        aoEscolher={v => (v === 'sem' ? (setDigitando(false), setTxt(''), aoHora(''), fechar()) : setDigitando(true))}
      />
      {digitando || certa ? (
        <Campo
          rotulo="Que horas?"
          value={txt}
          onChangeText={digitar}
          onBlur={() => (txt ? aoHora(lerHora(txt) ?? txt) : undefined)}
          erro={errada ? 'Escreva a hora assim: 18:30.' : undefined}
          placeholder="Como 18:30"
          mascara="hora"
          autoFocus={!hora}
          returnKeyType="done"
          onSubmitEditing={() => (lerHora(txt) ? (aoHora(lerHora(txt)!), fechar()) : undefined)}
        />
      ) : null}
    </>
  );
}

/* o dia da tarefa: os próximos num toque e "Escolher dia", que abre o calendário ali mesmo (antes pulava para o "Mais detalhes") */
function EscolherDia({ dia, hoje, aoDia, fechar }: { dia: string; hoje: string; aoDia: (d: string) => void; fechar: () => void }) {
  const [calendario, setCalendario] = useState(false);
  const perto = diasPerto(hoje);
  return (
    <>
      <PilulasEscolha
        rotulo="Quando"
        opcoes={[...perto.map(d => ({ v: d.dia, titulo: d.titulo })), ...(perto.some(d => d.dia === dia) ? [] : [{ v: dia, titulo: curto(dia) }]), { v: 'escolher', titulo: 'Escolher dia' }]}
        valor={calendario ? 'escolher' : dia}
        aoEscolher={v => (v === 'escolher' ? setCalendario(true) : (fechar(), aoDia(v)))}
      />
      {calendario ? (
        <View className="mb-3">
          <CalendarioDia valor={dia} hoje={hoje} aoEscolher={d => (aoDia(d), fechar())} />
        </View>
      ) : null}
    </>
  );
}

const nomeCurto = (nome: string) => nome.split(' ')[0];
/* os atalhos de duração (T_DURS do PWA) e de "Até quando" (em dias a partir do dia da tarefa) */
const DURACOES: [number, string][] = [
  [15, '15 min'],
  [30, '30 min'],
  [60, '1 h'],
  [120, '2 h'],
];
const ATE: [number, string][] = [
  [7, '1 semana'],
  [15, '15 dias'],
  [30, '1 mês'],
  [90, '3 meses'],
];
const minDaHora = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

/* rascunho: a tarefa de uma meta (curadoria 31/10), sem a janela em volta; "Pronto" confere e devolve o formulário, e a meta cria
   junto ao tocar em "Criar meta" */
export type RascunhoTarefa = { f?: FormTarefa; inicial?: Partial<FormTarefa>; aoPronto: (f: FormTarefa) => void };
export function FormTarefaDaMeta({ rascunho }: { rascunho: RascunhoTarefa }) {
  return <Form t={null} aoFechar={() => {}} rascunho={rascunho} />;
}
/* a Tarefa dentro da janela do + (DEC-M-257): o formulário inteiro, sem outra janela por cima */
export function FormTarefaNova({ titulo, aoFechar, aoEscrever, espera }: { titulo: string; aoFechar: () => void } & DentroDoAdicionar) {
  return <Form t={null} inicial={{ titulo }} aoFechar={aoFechar} dentro={{ aoEscrever, espera }} />;
}
function Form({ t, dia, inicial, aoFechar, rascunho, dentro }: { t: Tarefa | null; dia?: string; inicial?: Partial<FormTarefa>; aoFechar: () => void; rascunho?: RascunhoTarefa; dentro?: DentroDoAdicionar }) {
  const { dados, eu, concluir, feita } = useDados();
  const concluirTarefa = useConcluirTarefa();
  const { criar, salvar, excluir, pular, marcarPasso } = useTarefas();
  const aviso = useAviso();
  const hoje = hojeStr();
  const soMeu = useNasceSoMeu();
  const [f, setF] = useState<FormTarefa>(
    () =>
      rascunho?.f ?? {
        ...formDe(t, hoje),
        ...(dia && !t ? { dia } : {}),
        /* criada a partir do Pessoal nasce "Só eu" (Gus, 06/12/2026) */
        ...(!t && soMeu ? { soEu: true } : {}),
        ...(!t ? inicial : {}),
        ...rascunho?.inicial,
      },
  );
  const [erros, setErros] = useState<ReturnType<typeof erroDaTarefa>>({});
  const campoNome = useNoAdicionar(dentro, { titulo: f.titulo });
  const [revezando, setRevezando] = useState(f.revezar.length >= 2);
  /* a linha aberta (Dia, Hora, Repete, Quem vê, Quem faz, Cômodo): uma por vez */
  const [aberta, setAberta] = useState<string | null>(null);
  const abrir = (k: string) => setAberta(x => (x === k ? null : k));
  /* o raro (cômodo, termina, avisos, até quando, passos) fica no "Mais detalhes", fechado também na tarefa aberta (DEC-M-116, DEC-M-255) */
  const [mais, setMais] = useState(false);
  const junto = dados.membros.length > 1;
  const pode = !t || !eu || podeMudar(t, eu, dados.membros);
  /* no Grátis, até 3 tarefas se repetem (Gus, 02/11): passado o limite, tocar em repetir abre o Plus e a nova entra uma vez.
     A que já se repete continua igual */
  const { cheio } = usePerfil();
  const planos = useJanelaPlanos();
  const { histDesde } = useTravas();
  const travaRepete = cheio('rotinas') && !t?.recurrence_days;
  const mudar = (p: Partial<FormTarefa>) => {
    setF(x => ({ ...x, ...p }));
    setErros({});
  };

  /* data e pessoa escritas no nome (só na nova): acendem as pílulas e valem ao salvar (nlpCommit do PWA); a escolha da pessoa vale por cima */
  const escrita = !t && eu ? lerTarefaEscrita(f.titulo, dados.membros, eu, hoje) : null;
  /* como vai ficar ao salvar: o form com o que foi escrito no nome (as pílulas mostram isso) */
  const vf = escrita ? comEscrita(f, escrita, travaRepete) : f;
  /* toda escolha (pílula, "Mais", Quem vê) usa antes o que foi escrito (limpa o nome) e vale por cima dele */
  const escolha = (p: Partial<FormTarefa>) => {
    setF(x => comEscolha(x, escrita, p, travaRepete));
    setErros({});
  };
  const gravar = () => {
    if (escrita) {
      const g = comEscrita(f, escrita, travaRepete);
      setF(g);
      return gravarCom(g);
    }
    return gravarCom(f);
  };
  const gravarCom = (f: FormTarefa) => {
    const e = erroDaTarefa(f);
    if (revezando && f.repete && !f.soEu && f.revezar.length < 2) e.revezar = 'Toque em pelo menos duas pessoas, na ordem da vez. Ou escolha uma pessoa em Quem faz.';
    setErros(e);
    /* o erro de um campo do "Mais" abre o Mais no campo dele; o de hora, dia do mês e revezar aparece embaixo das pílulas */
    if (e.fim) abrirNoMais('fim');
    else if (e.ate) abrirNoMais('ate');
    if (Object.keys(e).length) return false;
    if (rascunho && !t) return (rascunho.aoPronto(f), false);
    /* no Grátis, passado o limite, a janela do + deixa escrever e o Plus abre ao criar (a JanelaTarefa já abre o Plus antes) */
    if (!t && cheio('tasks')) return (planos.abrir(fraseDoLimite('tasks')), false);
    if (t) {
      const agora = dados.tarefas.find(x => x.id === t.id) ?? t; // a de agora: pôr dentro mexe em opts com a janela aberta
      /* a tarefa da agenda de um hábito tem uma por dia da semana: Quem vê, Quem faz e a hora valem em todas */
      const desfazer = salvar(agora, f, eu ? irmasNaAgenda(agora, dados.tarefas, dados.habitos, eu) : []);
      if (desfazer) aviso(desfazer.n ? `Tarefa salva · também nos outros ${desfazer.n === 1 ? 'dia' : `${desfazer.n} dias`} da semana` : 'Tarefa salva', { desfazer });
      return true;
    }
    const r = criar(f);
    if (!r) return false;
    const c = colunasDe(f),
      com = !f.soEu && f.quem && f.quem !== eu ? dados.membros.find(m => m.user_id === f.quem)?.display_name : null;
    aviso(`${c.title}: para ${diaFalado(c.due_date, hoje)}${c.due_time ? ` às ${c.due_time}` : ''}${f.soEu ? ' · só você vê' : com ? ` · com ${com}` : ''}`, {
      desfazer: r.desfazer,
    });
    if (f.repete && !f.soEu) oferecerConvite({ tipo: 'tarefa', titulo: c.title });
    return true;
  };
  const fechar = () => (pode && t ? gravar() && aoFechar() : aoFechar());

  /* as escolhas, iguais nas pílulas de um toque e nas linhas do "Mais"; contam a partir de vf (com o que foi escrito no nome) */
  const escolherDia = (d: string) =>
    escolha({
      dia: d,
      semana: vf.repete === 'w' ? vf.semana : [new Date(`${d}T12:00:00`).getDay()],
      diaMes: Number(d.slice(8, 10)),
    });
  const escolherHora = (h: string) => {
    const nova = lerHora(h) ?? h;
    /* mudou a hora de começar: o fim anda junto, a duração fica (tTimeChanged do PWA) */
    const dur = vf.hora && vf.fim && lerHora(vf.fim) && lerHora(nova) ? minDaHora(vf.fim) - minDaHora(vf.hora) : 0;
    escolha({
      hora: nova,
      ...(!nova ? { fim: '', aviso: null, aviso2: null } : dur > 0 && lerHora(nova) ? { fim: somarMin(lerHora(nova)!, dur) } : {}),
    });
  };
  const escolherRepete = (v: string) => {
    if (v && travaRepete) return planos.abrir(fraseDoLimite('rotinas'));
    if (!v) return escolha({ repete: '', ate: '', freq: false });
    if (v === 'd1') return escolha({ repete: 'd', cada: 1 });
    if (v === 'd') return escolha({ repete: 'd', cada: vf.cada > 1 ? vf.cada : 2 });
    escolha({ repete: v as TipoRepetir, ...(v === 'w' && !vf.semana.length ? { semana: [new Date(`${vf.dia}T12:00:00`).getDay()] } : {}) });
  };
  const escolherQuem = (v: string) => {
    if (v === 'rev') {
      setRevezando(true);
      escolha({ revezar: vf.quem ? [vf.quem] : [] });
    } else {
      setRevezando(false);
      escolha({ quem: v, revezar: [], revezarAoEntrar: false });
    }
  };
  const abrirNoMais = (k: string) => {
    setMais(true);
    setAberta(k);
  };

  if (t && !pode) return <SoLer t={t} aoFechar={aoFechar} />;

  const vezes = proximasVezes(vf);
  const temHora = !!f.hora && !!lerHora(f.hora);
  /* a tarefa como estava ao abrir: o que saiu da janela (DEC-M-255) continua à mão só em quem já usava */
  const tinha = formDe(t, hoje);
  const nomeDe = (u: string) => (u === eu ? 'você' : nomeCurto(dados.membros.find(m => m.user_id === u)?.display_name ?? 'alguém'));
  const feitaAntes = t ? historicoDaTarefa(t, dados.conclusoes, histDesde) : null;
  const diaDaUltima = feitaAntes ? diaLocal(feitaAntes.ultima.completed_at) : '';
  const resumo = [
    vezes.length ? `Próximas: ${vezes.map(d => curto(d)).join(', ')}` : '',
    junto && !f.soEu && revezando && f.repete && f.revezar.length > 1 ? `Reveza: ${f.revezar.map(nomeDe).join(', depois ')}` : '',
    feitaAntes ? `Última vez: ${nomeDe(feitaAntes.ultima.user_id)}, ${diaDaUltima === hoje ? 'hoje' : diaDaUltima === somarDias(hoje, -1) ? 'ontem' : curto(diaDaUltima)}` : '',
  ].filter(Boolean);
  const comodos = comodosDe(dados.casa);
  const corpo = (
    <>
      {/* Quem vê no alto, antes do nome (Gus 12/12/2026, DEC-M-124): era a 4ª pílula, cortada fora da tela.
          Usa antes o que foi escrito (escolha), senão "com Ana" no nome voltaria a tarefa para a casa ao salvar */}
      {junto ? (
        <ChaveQuemVe soEu={vf.soEu} aoMudar={v => escolha({ soEu: v })} notaCasa="Todos da casa veem e podem marcar como feita." notaEu="Só você vê. Não conta pontos para a casa." />
      ) : null}
      {/* aberta para mudar, como o item de compra: o círculo de concluir ao lado do nome (salva o que mudou antes) */}
      <View className="flex-row items-center gap-3">
        {t ? (
          <CirculoDoItem
            rotulo={`Concluir ${t.title}`}
            aoTocar={() => {
              if (!gravar()) return;
              aoFechar();
              const c = concluirTarefa(t);
              aviso(c.n ? `${t.title}: ${c.n} ${c.n === 1 ? 'tarefa feita' : 'tarefas feitas'}` : feita(t, f.titulo.trim() || t.title), { desfazer: c.desfazer });
            }}
          />
        ) : null}
        <View className="flex-1">
          <Campo ref={campoNome} rotulo="O quê" value={f.titulo} onChangeText={v => mudar({ titulo: v })} placeholder="Lavar a louça" maxLength={80} erro={erros.titulo} />
          {/* sem o "Entendi… Usar": o que foi escrito acende as pílulas embaixo e vale ao salvar (DEC-M-116) */}
          {!t && !f.titulo.trim() ? (
            <Texto estilo="detalhe" tom="suave" className="mb-4 mt-2 px-2">
              Pode escrever tudo: “lavar o carro sexta 18h”
            </Texto>
          ) : null}
          {/* o banco de tarefas: as que a casa mais usa, enquanto escreve (só na nova) */}
          {!t && sugestoesDeTarefa(dados.modelosTarefa, f.titulo).length ? (
            <View className="mt-2">
              <Fichas<string>
                rotulo="Sugestões"
                opcoes={sugestoesDeTarefa(dados.modelosTarefa, f.titulo).map(m => [m.id, m.title] as [string, string])}
                valor={null}
                aoTocar={id => {
                  const m = dados.modelosTarefa.find(x => x.id === id);
                  if (m) mudar({ titulo: m.title, ...(m.recurrence_days && !f.repete && !travaRepete ? { repete: 'd' as const, cada: m.recurrence_days } : {}) });
                }}
              />
            </View>
          ) : null}
        </View>
      </View>
      {t ? <DoHabito t={t} /> : null}
      {t ? <AbrirOProjeto titulo={t.title} aoSair={fechar} /> : null}

      {/* Formulários simples (Gus 12/12/2026, DEC-M-116): quando, hora, repete e quem faz já vêm escolhidos numa fileira de pílulas;
          tocar numa abre só aquela escolha. O que a pessoa escreveu no nome ("sexta 18h") acende a pílula que mudou */}
      <PilulasProntas
        itens={[
          {
            id: 'dia',
            rotulo: 'Quando',
            icone: Calendar,
            valor: diaFalado(vf.dia, hoje).replace(/^./, c => c.toUpperCase()),
            acende: vf.dia !== f.dia,
            conteudo: fechar => <EscolherDia dia={vf.dia} hoje={hoje} aoDia={escolherDia} fechar={fechar} />,
          },
          {
            id: 'hora',
            rotulo: 'Hora',
            icone: Clock,
            valor: lerHora(vf.hora) ? `Às ${lerHora(vf.hora)}` : 'Sem hora',
            acende: vf.hora !== f.hora,
            conteudo: fechar => <EscolherHora hora={vf.hora} aoHora={escolherHora} fechar={fechar} />,
          },
          {
            id: 'repete',
            rotulo: 'Repete',
            icone: Repeat,
            valor: rotuloRepetir(colunasDe(vf).recurrence_days, regraDe(colunasDe(vf))),
            acende: vf.repete !== f.repete || vf.cada !== f.cada,
            conteudo: fechar => (
              <>
              <PilulasEscolha
                rotulo="Repete"
                opcoes={[
                  { v: '', titulo: 'Não' },
                  { v: 'd1', titulo: 'Todo dia' },
                  { v: 'w', titulo: 'Toda semana' },
                  { v: 'm', titulo: 'Todo mês' },
                  { v: 'd', titulo: f.repete === 'd' && f.cada > 1 ? `A cada ${f.cada} dias` : 'A cada alguns dias' },
                ]}
                valor={f.repete === 'd' && f.cada === 1 ? 'd1' : f.repete}
                /* o ritmo que tem uma 2ª pergunta (qual dia, a cada quantos) fica aberto, com ela logo embaixo */
                aoEscolher={v => (escolherRepete(v), !v || v === 'd1' || travaRepete ? fechar() : undefined)}
              />
              {vf.repete === 'd' && vf.cada > 1 ? (
                <Fichas
                  sobreCartao
                  rotulo="A cada quantos dias"
                  opcoes={[...new Set([2, 3, 7, 15, 30, vf.cada])].sort((a, b) => a - b).map(n => [n, `${n} dias`] as [number, string])}
                  valor={vf.cada}
                  aoTocar={v => escolha({ cada: v })}
                />
              ) : vf.repete === 'w' ? (
                <Fichas
                  sobreCartao
                  rotulo="Dias da semana"
                  opcoes={DIAS_FICHAS}
                  valores={vf.semana}
                  aoTocar={d => {
                    const novo = alternar(vf.semana, d);
                    if (novo.length) escolha({ semana: novo });
                  }}
                />
              ) : vf.repete === 'm' ? (
                <Fichas
                  sobreCartao
                  rotulo="Dia do mês"
                  opcoes={[
                    [Number(vf.dia.slice(8, 10)), `Dia ${Number(vf.dia.slice(8, 10))}`],
                    ...(vf.diaMes > 0 && vf.diaMes !== Number(vf.dia.slice(8, 10)) ? [[vf.diaMes, `Dia ${vf.diaMes}`] as [number, string]] : []),
                    [-1, 'Último dia'],
                  ]}
                  valor={vf.diaMes}
                  aoTocar={v => escolha({ diaMes: v })}
                />
              ) : null}
              {vf.repete && (vf.repete !== 'd' || vf.cada > 1) ? <View className="h-3" /> : null}
              </>
            ),
          },
          junto && !f.soEu
            ? {
                id: 'quem',
                rotulo: 'Quem faz',
                icone: Users,
                valor: revezando && f.repete ? 'Revezar' : vf.quem ? (vf.quem === eu ? 'Você faz' : `${nomeCurto(dados.membros.find(m => m.user_id === vf.quem)?.display_name ?? '')} faz`) : 'Qualquer um',
                acende: vf.quem !== f.quem,
                conteudo: fechar => (
                  <>
                  <PilulasEscolha
                    rotulo="Quem faz"
                    opcoes={[
                      ...(f.repete ? [{ v: 'rev', titulo: 'Revezar' }] : []),
                      ...[...dados.membros]
                        .sort((a, b) => (a.user_id === eu ? -1 : b.user_id === eu ? 1 : 0))
                        .map(m => ({ v: m.user_id, titulo: m.user_id === eu ? 'Você' : nomeCurto(m.display_name), rosto: { nome: m.display_name, uid: m.user_id, emoji: m.avatar } })),
                      { v: '', titulo: 'Qualquer um' },
                    ]}
                    valor={revezando && f.repete ? 'rev' : f.quem}
                    aoEscolher={v => (escolherQuem(v), v === 'rev' ? undefined : fechar())}
                  />
                  {revezando && f.repete ? (
                    <View className="mb-3">
                      <Fichas
                        sobreCartao
                        rotulo="Na ordem da vez"
                        opcoes={dados.membros.map(m => {
                          const i = f.revezar.indexOf(m.user_id),
                            nome = m.user_id === eu ? 'Você' : nomeCurto(m.display_name);
                          return [m.user_id, i >= 0 ? `${i + 1}. ${nome}` : nome] as [string, string];
                        })}
                        valores={f.revezar}
                        aoTocar={u => mudar({ revezar: f.revezar.includes(u) ? f.revezar.filter(x => x !== u) : [...f.revezar, u] })}
                      />
                      {f.revezar.length < 2 ? (
                        <Texto estilo="detalhe" tom="suave" className="mt-2 px-2">
                          Toque nas pessoas na ordem da vez (pelo menos duas).
                        </Texto>
                      ) : null}
                    </View>
                  ) : null}
                  </>
                ),
              }
            : null,
        ]}
      />

      {/* embaixo das pílulas, numa frase só: quando ela volta, de quem é a vez e a última vez que foi feita */}
      {[erros.hora, erros.diaMes, erros.revezar].map(e => (e ? <Erro key={e} frase={e} /> : null))}
      {resumo.length ? (
        <View className="mb-4 px-1">
          {resumo.map(l => (
            <Texto key={l} estilo="detalhe" tom="suave">
              {l}
            </Texto>
          ))}
        </View>
      ) : null}
      {planos.janela}

      {/* os passos, só quando há; o primeiro nasce em Mais detalhes */}
      {mais || f.passos.length ? (
        <View className="mb-5">
          <Rotulo>Passos</Rotulo>
          <Passos passos={f.passos} aoMudar={passos => mudar({ passos })} quemOk={junto && !f.soEu} />
        </View>
      ) : null}
      {t ? <Dentro t={t} /> : null}

      {/* o raro. Dia, hora, repete e quem faz não se repetem aqui: mudam nas pílulas */}
      {!mais ? (
        <LinhaMais resumo={temHora ? 'Cômodo, avisos, passos' : 'Cômodo, passos'} aoTocar={() => setMais(true)} />
      ) : (
        <>
          <Grupo junto nota={!f.soEu && f.comodos.length > 1 ? 'Cada cômodo vira um passo para marcar à parte, e a tarefa fica feita no último.' : undefined}>
            {!f.soEu ? (
              <Escolha
                titulo="Cômodo"
                icone={House}
                opcoes={[['', 'Nenhum'], ...comodos.map(c => [c.id, c.n] as [string, string])]}
                valor={f.comodos[0] ?? ''}
                valores={f.comodos.length ? f.comodos : ['']}
                mostra={f.comodos.length > 1 ? `${f.comodos.length} cômodos` : f.comodos.length ? comodos.find(c => c.id === f.comodos[0])?.n : 'Nenhum'}
                aoEscolher={v => {
                  /* um ou mais (Gus, 18/10): com dois ou mais, cada cômodo vira um passo, e a tarefa fica feita no último */
                  const ord = comodos.map(c => c.id);
                  const cs = !v ? [] : (f.comodos.includes(v) ? f.comodos.filter(x => x !== v) : [...f.comodos, v]).sort((a, b) => ord.indexOf(a) - ord.indexOf(b));
                  mudar({
                    comodos: cs,
                    comodo: cs[0] ?? '',
                    passos: passosDosComodos(f.passos, cs.map(id => comodos.find(c => c.id === id)!).filter(Boolean), novoId),
                  });
                  if (!v) setAberta(null);
                }}
                aberta={aberta === 'comodo'}
                aoAbrir={() => abrir('comodo')}
              />
            ) : null}
            {/* com hora: até quando vai e o aviso no celular (v116 do PWA) */}
            {temHora ? (
              <>
                <Escolha<string>
                  titulo="Termina"
                  icone={Hourglass}
                  opcoes={[['', 'Sem fim'], ...DURACOES.map(([m, r]) => [somarMin(f.hora, m), `${r}, até ${somarMin(f.hora, m)}`] as [string, string])]}
                  valor={f.fim}
                  mostra={f.fim || 'Sem fim'}
                  aoEscolher={v => (mudar({ fim: v }), setAberta(null))}
                  aberta={aberta === 'fim'}
                  aoAbrir={() => abrir('fim')}
                  extra={
                    <Campo
                      rotulo="Ou outra hora"
                      value={DURACOES.some(([m]) => somarMin(f.hora, m) === f.fim) ? '' : f.fim}
                      onChangeText={v => mudar({ fim: lerHora(v) ?? v })}
                      placeholder="Como 19:30"
                      mascara="hora"
                      erro={erros.fim}
                    />
                  }
                />
                <Escolha<string>
                  titulo="Avisar"
                  icone={Bell}
                  /* sem escolha, o aviso sai na hora (a função push avisa toda tarefa com hora); por isso não há "Nenhum" aqui (Gus 16/11) */
                  opcoes={AVISOS.map(([m, r]) => [String(m), r] as [string, string])}
                  valor={String(f.aviso ?? 0)}
                  mostra={textoDoAviso(f.aviso ?? 0)}
                  aoEscolher={v => (mudar({ aviso: Number(v) }), setAberta(null))}
                  aberta={aberta === 'aviso'}
                  aoAbrir={() => abrir('aviso')}
                />
                {/* o segundo aviso só na tarefa que já tem um (DEC-M-255), para poder mudar ou tirar */}
                {tinha.aviso2 != null && f.aviso != null ? (
                  <Escolha<string>
                    titulo="Segundo aviso"
                    icone={BellPlus}
                    opcoes={[['', 'Nenhum'], ...AVISOS.filter(([m]) => m !== f.aviso).map(([m, r]) => [String(m), r] as [string, string])]}
                    valor={f.aviso2 == null ? '' : String(f.aviso2)}
                    mostra={textoDoAviso(f.aviso2)}
                    aoEscolher={v => (mudar({ aviso2: v === '' ? null : Number(v) }), setAberta(null))}
                    aberta={aberta === 'aviso2'}
                    aoAbrir={() => abrir('aviso2')}
                  />
                ) : null}
              </>
            ) : null}
            {f.repete ? (
              <Escolha<string>
                titulo="Até quando"
                icone={CalendarX}
                opcoes={[['', 'Sem fim'], ...ATE.map(([n, r]) => [somarDias(f.dia, n), r] as [string, string])]}
                valor={f.ate}
                mostra={f.ate ? `Até ${curto(f.ate)}` : 'Sem fim'}
                aoEscolher={v => (mudar({ ate: v }), setAberta(null))}
                aberta={aberta === 'ate'}
                aoAbrir={() => abrir('ate')}
              />
            ) : null}
          </Grupo>
          <Erro frase={erros.ate} />
          {f.repete === 'w' || f.repete === 'd' || (tinha.freq && f.repete) ? (
            <Grupo
              nota={
                f.repete === 'd'
                  ? f.depoisDeFeita
                    ? `A próxima vem ${f.cada === 1 ? '1 dia' : `${f.cada} dias`} depois do dia em que você fizer.`
                    : 'A próxima fica no dia marcado, mesmo se você fizer antes ou depois.'
                  : undefined
              }>
              {f.repete === 'w' ? <LinhaChave titulo="Uma semana sim, outra não" ligado={f.semanas === 2} aoMudar={v => mudar({ semanas: v ? 2 : 1 })} /> : null}
              {f.repete === 'd' ? <LinhaChave titulo="Contar a partir de quando fizer" ligado={f.depoisDeFeita} aoMudar={v => mudar({ depoisDeFeita: v })} /> : null}
              {/* "Pedir atenção aos poucos" só na tarefa que já usa (DEC-M-255), para poder desligar */}
              {tinha.freq && f.repete ? <LinhaChave titulo="Pedir atenção aos poucos" ligado={f.freq} aoMudar={v => mudar({ freq: v })} /> : null}
            </Grupo>
          ) : null}
          {/* levar para outra casa onde a pessoa também mora (v209, Gus 10/12/2026) */}
          {t ? (
            <View className="mb-5">
              <BotaoLevarParaCasa tipo="tarefa" id={t.id} titulo={t.title} podeMover={t.created_by === eu} aoMover={aoFechar} />
            </View>
          ) : null}
        </>
      )}

      {/* a nova tem o botão no fim; a aberta conclui pelo círculo do nome e salva pelo botão fixo de baixo */}
      {t ? null : <Botao titulo={rascunho ? 'Pronto' : 'Criar'} onPress={() => gravar() && aoFechar()} />}
      {t ? (
        <>
          <Grupo>
            <Concluir t={t} aoFeito={aoFechar} />
            {t.recurrence_days ? (
              <Linha
                icone={SkipForward}
                titulo="Pular esta vez"
                aoTocar={() => {
                  const r = pular(t);
                  if (!r) return;
                  aoFechar();
                  aviso(`${t.title}: fica para ${diaFalado(r.prox, hoje)}`, {
                    desfazer: r.desfazer,
                  });
                }}
              />
            ) : null}
          </Grupo>
          <Botao
            titulo={t.recurrence_days ? 'Excluir todas as vezes' : 'Excluir'}
            tipo="perigo"
            onPress={() => {
              aoFechar();
              aviso(`${t.title} excluída`, { desfazer: excluir(t) });
            }}
          />
        </>
      ) : null}
      </>
    );
    return rascunho || dentro ? <View>{corpo}</View> : (
      <Janela aberta titulo={t ? 'Tarefa' : 'Nova tarefa'} aoFechar={fechar} aoSalvar={t ? fechar : undefined}>
        {corpo}
      </Janela>
    );

  /* os passos de uma tarefa da outra pessoa também se marcam: grava na hora */
  function SoLer({ t, aoFechar }: { t: Tarefa; aoFechar: () => void }) {
    const quem = t.assigned_to ? dados.membros.find(m => m.user_id === t.assigned_to)?.display_name : null;
    const por = dados.membros.find(m => m.user_id === t.created_by)?.display_name ?? 'outra pessoa';
    return (
      <Janela aberta titulo="Tarefa" aoFechar={aoFechar}>
        {/* o nome grande com o círculo de concluir, e o quando embaixo com a mesma palavra da lista ("Venceu ontem", em vermelho) */}
        <View className="mb-5 flex-row items-start gap-3">
          <CirculoDoItem
            rotulo={`Concluir ${t.title}`}
            aoTocar={() => {
              aoFechar();
              aviso(feita(t), { desfazer: concluir(t) });
            }}
          />
          <View className="flex-1 pt-1.5">
            <Texto estilo="titulo">{t.title}</Texto>
            <Texto estilo="detalhe" tom={venceu(t, hoje) ? 'atrasado' : 'suave'} className="mt-1">
              {venceu(t, hoje) ? textoVenceu(t.due_date, hoje).replace(/^a/, 'A') : `Para ${diaFalado(t.due_date, hoje)}${t.due_time ? ` às ${hora(t.due_time.slice(0, 5))}` : ''}`}
            </Texto>
            <Texto estilo="detalhe" tom="suave">
              {[rotuloRepetir(t.recurrence_days, regraDe(t)), quem ? `com ${quem}` : 'qualquer pessoa'].join(' · ')}
            </Texto>
          </View>
        </View>
        {t.subtasks?.length ? (
          <>
            <Rotulo>Passos</Rotulo>
            <View className="mb-5 overflow-hidden rounded-[20px] bg-card">
              {t.subtasks.map((p, i, todos) => (
                <LinhaPasso key={p.id} p={p} ultima={i === todos.length - 1} aoMarcar={() => marcarPasso(t, p.id)} />
              ))}
            </View>
          </>
        ) : null}
        <Grupo>
          <Concluir t={t} aoFeito={aoFechar} />
        </Grupo>
        <Texto estilo="detalhe" tom="suave" className="px-2">
          {`Quem criou muda esta tarefa: ${por}.`}
        </Texto>
        <TirarDaLista t={t} aoSair={aoFechar} />
      </Janela>
    );
  }
}

/* não concorda com a tarefa de outra pessoa: propor tirar da lista (a casa vota; a votação aberta aparece no lugar do botão) */
function TirarDaLista({ t, aoSair }: { t: Tarefa; aoSair: () => void }) {
  const { ctx, proporTirar } = useCasa();
  const aviso = useAviso();
  const [enviando, setEnviando] = useState(false);
  if (!ctx) return null;
  const v = votoDaTarefa(ctx, t);
  if (v)
    return (
      <Texto estilo="detalhe" tom="atencao" className="mt-2 px-2">
        A casa está votando se tira esta tarefa da lista.
      </Texto>
    );
  if (!podeProporTirar(ctx, t)) return null;
  return (
    <Botao
      titulo="Propor tirar a tarefa"
      tipo="texto"
      className="mt-2 self-start"
      enviando={enviando}
      onPress={async () => {
        setEnviando(true);
        const r = await proporTirar(t);
        setEnviando(false);
        if (!r.msg) return;
        if (r.saiu) aoSair();
        aviso(r.msg, r.desfazer ? { desfazer: r.desfazer } : undefined);
      }}
    />
  );
}

/* Concluir por outra pessoa (ou a dois) ou num dia que passou (até anteontem, como o PWA): uma linha que abre as duas escolhas. O
   concluir de sempre é o círculo ao lado do nome. O cronômetro, o temporizador e "quanto tempo levou" saíram (DEC-M-255). */
function Concluir({ t, aoFeito }: { t: Tarefa; aoFeito: () => void }) {
  const { dados, eu, feita } = useDados();
  const aviso = useAviso();
  const [abrir, setAbrir] = useState(false);
  const [por, setPor] = useState<string[]>(eu ? [eu] : []);
  const [dia, setDia] = useState(hojeStr());
  const junto = dados.membros.length > 1 && !t.private;
  const concluirTarefa = useConcluirTarefa();
  const feito = () => {
    const c = concluirTarefa(t, { por, dia });
    aoFeito();
    const quem = por.length === 1 && por[0] !== eu ? ` por ${nomeCurto(dados.membros.find(m => m.user_id === por[0])?.display_name ?? '')}` : '';
    aviso(c.n ? `${t.title}: ${c.n} ${c.n === 1 ? 'tarefa feita' : 'tarefas feitas'}` : quem ? `Feita${quem}: ${t.title}` : feita(t), { desfazer: c.desfazer });
  };
  return (
    <>
      <Linha icone={UserCheck} titulo={junto ? 'Marcar quem fez e quando' : 'Marcar o dia em que fez'} aoTocar={() => setAbrir(v => !v)} rotuloAcessivel={junto ? 'Marcar como feita por outra pessoa ou em outro dia' : 'Marcar como feita em outro dia'} />
      {abrir ? (
        <Abre>
          <View className="px-4 pb-4 pt-2">
            {junto ? (
              <>
                <Rotulo>Quem fez</Rotulo>
                <Fichas
                  sobreCartao
                  rotulo="Quem fez"
                  opcoes={dados.membros.map(m => [m.user_id, m.user_id === eu ? 'Você' : nomeCurto(m.display_name)] as [string, string])}
                  valores={por}
                  aoTocar={u => setPor(p => (p.includes(u) ? (p.length > 1 ? p.filter(x => x !== u) : p) : [...p, u]))}
                />
                {por.length > 1 ? (
                  <Texto estilo="detalhe" tom="suave" className="mt-2 px-2">
                    Os pontos se dividem entre quem fez.
                  </Texto>
                ) : null}
                <View className="h-4" />
              </>
            ) : null}
            <Rotulo>Que dia</Rotulo>
            <Fichas
              sobreCartao
              rotulo="Que dia"
              opcoes={[
                [hojeStr(), 'Hoje'],
                [somarDias(hojeStr(), -1), 'Ontem'],
                [somarDias(hojeStr(), -2), 'Anteontem'],
              ]}
              valor={dia}
              aoTocar={setDia}
            />
            <View className="h-4" />
            <Botao titulo="Marcar como feita" tipo="contorno" onPress={feito} />
          </View>
        </Abre>
      ) : null}
    </>
  );
}

/* o passo que foi para a lista de Compras leva a ligação embaixo do nome (.lk do PWA); o carrinho na linha o põe lá */
function LinhaPasso({ p, ultima, aoMarcar, aoTirar, aoComprar, aoQuem }: { p: Passo; ultima?: boolean; aoMarcar: () => void; aoTirar?: () => void; aoComprar?: () => void; aoQuem?: () => void }) {
  const { dados, eu } = useDados();
  const quem = p.u ? dados.membros.find(m => m.user_id === p.u) : undefined;
  /* a última linha sem a linha fina embaixo: por propriedade, não por "last:" (no aparelho o NativeWind não sabe qual é a última
     e aplicava o "last:" em todas, e todas as linhas finas sumiam) */
  return (
    <View className={cn('min-h-toque flex-row items-center pl-2 pr-1', !ultima && 'border-b border-border')}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: p.done }}
        accessibilityLabel={p.t}
        onPress={aoMarcar}
        className="min-h-toque flex-1 flex-row items-center gap-3 px-2 py-2">
        <Icone icone={p.done ? Check : Circle} tamanho={20} cor={p.done ? 'success' : 'muted-foreground'} />
        <View className="flex-1">
          <Texto className={p.done ? 'text-muted-foreground line-through' : undefined}>{p.t}</Texto>
          {tempoDoPasso(p) ? (
            <Texto estilo="detalhe" tom="suave">
              {`Levou ${tempoDoPasso(p)}`}
            </Texto>
          ) : null}
          {p.shop ? (
            <View className="flex-row items-center gap-1">
              <Icone icone={ShoppingCart} tamanho={13} cor="muted-foreground" />
              <Texto estilo="detalhe" tom="suave">
                Na lista de Compras
              </Texto>
            </View>
          ) : null}
        </View>
      </Pressable>
      {/* quem faz este passo (subWhoHtml do PWA, o dia da faxina): tocar troca, de ninguém para cada morador e de volta */}
      {aoQuem ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={quem ? `Quem faz: ${quem.user_id === eu ? 'você' : quem.display_name}. Tocar para trocar` : `Escolher quem faz ${p.t}`}
          onPress={aoQuem}
          className="min-h-toque min-w-toque items-center justify-center">
          {quem ? <Avatar nome={quem.display_name} tamanho={26} foto={quem.photo} emoji={quem.avatar} /> : <Icone icone={User} tamanho={18} cor="muted-foreground" />}
        </Pressable>
      ) : quem ? (
        <View accessibilityLabel={`Quem faz: ${quem.user_id === eu ? 'você' : quem.display_name}`} className="min-w-toque items-center justify-center">
          <Avatar nome={quem.display_name} tamanho={26} foto={quem.photo} emoji={quem.avatar} />
        </View>
      ) : null}
      {aoComprar && !p.shop && !p.done ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Pôr ${p.t} na lista de Compras`}
          onPress={aoComprar}
          className="min-h-toque min-w-toque items-center justify-center">
          <Icone icone={ShoppingCart} tamanho={18} cor="muted-foreground" />
        </Pressable>
      ) : null}
      {aoTirar ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Tirar o passo ${p.t}`} onPress={aoTirar} className="min-h-toque min-w-toque items-center justify-center">
          <Icone icone={X} tamanho={18} cor="muted-foreground" />
        </Pressable>
      ) : null}
    </View>
  );
}

/* a lista de passos no formulário: marcar, tirar e o campo do próximo (Enter ou +), que continua aberto */
/* tarefas dentro (kidsPageHtml do PWA): na mãe, as de dentro (cada uma nos dias dela) e "Pôr uma tarefa dentro"; na de dentro,
   a mãe e o Tirar. Grava na hora, com Desfazer. Só aparece em quem já usa (DEC-M-255): a tarefa solta não oferece juntar outras */
function Dentro({ t }: { t: Tarefa }) {
  const { dados, eu } = useDados();
  const { porDentro, tirarDeDentro } = useTarefas();
  const aviso = useAviso();
  const [aberta, setAberta] = useState(false);
  const agora = dados.tarefas.find(x => x.id === t.id) ?? t;
  const o = regraDe(agora);
  const mae = typeof o.in === 'string' ? dados.tarefas.find(x => x.id === o.in && x.status === 'open') : undefined;
  if (mae)
    return (
      <>
        <Rotulo>Dentro de</Rotulo>
        <Grupo>
          <Linha icone={ListTree} titulo={mae.title} valor="Tirar" aoTocar={() => aviso(`${agora.title}: saiu de ${mae.title}`, { desfazer: tirarDeDentro(agora) })} rotuloAcessivel={`Tirar de dentro de ${mae.title}`} />
        </Grupo>
      </>
    );
  const kids = dados.tarefas.filter(x => x.status === 'open' && regraDe(x).in === agora.id);
  /* kidCanAdd do PWA: aberta, sem ser mãe nem estar em outra, e a só sua só de quem criou */
  const podem = dados.tarefas.filter(
    x => x.status === 'open' && x.id !== agora.id && !regraDe(x).b && !regraDe(x).in && (!x.private || x.created_by === eu) && !(agora.private && !x.private),
  );
  if (!kids.length) return null;
  return (
    <>
      <Rotulo>Tarefas dentro</Rotulo>
      <Grupo nota="Cada uma continua nos dias dela e aparece aqui dentro no Hoje e em Tarefas.">
        {kids.map(k => (
          <Linha key={k.id} titulo={k.title} detalhe={diaFalado(k.due_date, hojeStr())} valor="Tirar" aoTocar={() => aviso(`${k.title}: saiu de ${agora.title}`, { desfazer: tirarDeDentro(k) })} rotuloAcessivel={`Tirar ${k.title} de dentro`} />
        ))}
        {podem.length && kids.length < 20 ? (
          <Escolha<string>
            titulo="Pôr uma tarefa dentro"
            icone={Plus}
            opcoes={podem.slice(0, 30).map(x => [x.id, x.title] as [string, string])}
            valor={null}
            mostra=""
            aoEscolher={id => {
              const k = dados.tarefas.find(x => x.id === id);
              if (k) aviso(`${k.title}: dentro de ${agora.title}`, { desfazer: porDentro(k, agora) });
              setAberta(false);
            }}
            aberta={aberta}
            aoAbrir={() => setAberta(v => !v)}
          />
        ) : null}
      </Grupo>
    </>
  );
}

/* quemOk: morando junto e da casa, cada passo pode ter quem faz */
function Passos({ passos, aoMudar, quemOk }: { passos: Passo[]; aoMudar: (p: Passo[]) => void; quemOk?: boolean }) {
  const { cores } = useTema();
  const { dados } = useDados();
  const ids = dados.membros.map(m => m.user_id);
  const proximoQuem = (u?: string) => ids[u ? ids.indexOf(u) + 1 : 0] || undefined; // depois do último volta para ninguém
  const { anotarItem } = useCompras();
  const aviso = useAviso();
  const campo = useRef<CampoRef>(null);
  /* põe na lista (o mesmo item já lá conta como posto) e marca o passo; o Desfazer tira dos dois */
  const comprar = (p: Passo) => {
    const nome = compraDoPasso(p),
      r = anotarItem(nome);
    if (!r.ja && !r.desfazer) return;
    aoMudar(passos.map(x => (x.id === p.id ? { ...x, shop: true } : x)));
    aviso(`${nome} na lista de Compras`, {
      desfazer: () => {
        r.desfazer?.();
        aoMudar(passos.map(x => (x.id === p.id ? { ...x, shop: undefined } : x)));
      },
    });
  };
  const [texto, setTexto] = useState('');
  const pôr = () => {
    const t = texto.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!t) return;
    aoMudar([...passos, { id: novoId().slice(0, 8), t, done: false }]);
    setTexto('');
    campo.current?.focus();
  };
  return (
    <View className="overflow-hidden rounded-[20px] bg-card">
      {passos.map(p => (
        <LinhaPasso
          key={p.id}
          p={p}
          aoMarcar={() => aoMudar(marcarComTempo(passos, p.id, null))}
          aoTirar={() => aoMudar(passos.filter(x => x.id !== p.id))}
          aoComprar={() => comprar(p)}
          aoQuem={quemOk ? () => aoMudar(passos.map(x => (x.id === p.id ? { ...x, u: proximoQuem(x.u) } : x))) : undefined}
        />
      ))}
      <View className="min-h-toque flex-row items-center pl-4 pr-1">
        <EntradaDeTexto
          ref={campo}
          value={texto}
          onChangeText={setTexto}
          onSubmitEditing={pôr}
          submitBehavior="submit"
          returnKeyType="done"
          placeholder={passos.length ? 'Mais um passo' : 'Ex.: separar a roupa'}
          placeholderTextColor={cores.exemplo}
          accessibilityLabel="Novo passo"
          className="min-h-toque min-w-0 flex-1 font-regular text-campo text-foreground"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Adicionar passo"
          disabled={!texto.trim()}
          onPress={pôr}
          className="min-h-toque min-w-toque items-center justify-center disabled:opacity-40">
          <Icone icone={Plus} tamanho={22} cor="destaque" />
        </Pressable>
      </View>
    </View>
  );
}
