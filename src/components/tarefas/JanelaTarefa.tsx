/* A janela da tarefa (SHEETS.task do PWA, js/tasks.js): nova ou aberta para mudar. Campos na ordem o quê → quando → repete →
   quem → quem vê → cômodo → passos; o botão principal no fim dos campos e Excluir embaixo, com Desfazer. Aberta para mudar, salva
   ao fechar ("Salvar" no lugar do X); com erro, fica aberta. A de outra pessoa abre para ler, concluir e marcar os passos. */
import { useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Bell, BellPlus, Calendar, CalendarX, Check, Clock, History, ListTree, Circle, Hourglass, House, Pause, Play, Plus, Repeat, ShoppingCart, Timer, User, Users, X } from 'lucide-react-native';

import { Avatar } from '@/components/Avatar';
import { JanelaRemedio } from '@/components/tarefas/JanelaRemedio';
import { horariosDoRemedio, remedioDe } from '@/dados/regras/remedios';
import { LinhasDiaHora, lerHora } from '@/components/casa/Quando';
import { DIAS_FICHAS, Erro, Rotulo, alternar } from '@/components/eu/campos';
import { LinhaMais } from '@/components/eu/LinhaMais';
import { PilulasEscolha } from '@/components/ui/PilulasEscolha';
import { diasPerto } from '@/dados/regras/pilulasRapidas';
import {
  Abre,
  Botao,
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
  Segmentado,
  SetaQueGira,
  Texto,
  type CampoRef,
  useAviso,
  EntradaDeTexto,
} from '@/components/ui';
import { acabou, continuar, iniciar, minutosDe, parar, pausar, segundosNaTarefa, tempoMedio, textoDoTempo, useCronometro } from '@/dados/cronometro';
import { useCasa } from '@/dados/casa';
import { useCompras } from '@/dados/compras';
import { useDados } from '@/dados/dados';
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
import { useConcluirTarefa } from './LinhaBloco';
import { curto, diaFalado, diaLocal, hojeStr, hora, somarDias } from '@/lib/datas';
import { cn } from '@/lib/cn';
import { BotaoLevarParaCasa } from '@/components/casa/LevarParaCasa';
import { useTema } from '@/tema/TemaProvider';

/* alvo: { t } abre uma tarefa; { t: null } abre uma nova (no dia, se veio do Dia ou do Mês) */
/* titulo e soEu: o que veio da janela rápida do + pelo "Mais detalhes" (DEC-M-205) */
export type AlvoTarefa = { t: Tarefa | null; dia?: string; titulo?: string; soEu?: boolean } | null;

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
  return <Form key={alvo.t?.id ?? `nova-${alvo.dia ?? ''}`} t={alvo.t} dia={alvo.dia} titulo={alvo.titulo} soEu={alvo.soEu} aoFechar={aoFechar} />;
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

const HORAS = ['08:00', '12:00', '18:00', '20:00'];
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
function Form({ t, dia, titulo, soEu, aoFechar, rascunho }: { t: Tarefa | null; dia?: string; titulo?: string; soEu?: boolean; aoFechar: () => void; rascunho?: RascunhoTarefa }) {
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
        ...(!t && titulo ? { titulo } : {}),
        ...(!t && soEu != null ? { soEu } : {}),
        ...rascunho?.inicial,
      },
  );
  const [erros, setErros] = useState<ReturnType<typeof erroDaTarefa>>({});
  const [revezando, setRevezando] = useState(f.revezar.length >= 2);
  /* a linha aberta (Dia, Hora, Repete, Quem vê, Quem faz, Cômodo): uma por vez */
  const [aberta, setAberta] = useState<string | null>(null);
  const abrir = (k: string) => setAberta(x => (x === k ? null : k));
  /* o resto (termina, avisos, cômodo, passos; o Quem vê está na chave do alto, DEC-M-124) fica no "Mais detalhes", fechado também na tarefa aberta (DEC-M-116) */
  const [mais, setMais] = useState(false);
  const junto = dados.membros.length > 1;
  const pode = !t || !eu || podeMudar(t, eu, dados.membros);
  /* no Grátis, até 3 tarefas se repetem (Gus, 02/11): passado o limite, tocar em repetir abre o Plus e a nova entra uma vez.
     A que já se repete continua igual */
  const { cheio } = usePerfil();
  const planos = useJanelaPlanos();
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
    /* a hora errada também aparece embaixo do campo de hora do "Mais", que abre sozinho */
    if (e.hora) abrirNoMais('hora');
    if (Object.keys(e).length) return false;
    if (rascunho && !t) return (rascunho.aoPronto(f), false);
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
    setAberta(null);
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
    setAberta(null);
  };
  /* "Escolher dia" abre o calendário dentro do "Mais" */
  const abrirNoMais = (k: string) => {
    setMais(true);
    setAberta(k);
  };

  if (t && !pode) return <SoLer t={t} aoFechar={aoFechar} />;

  const vezes = proximasVezes(f);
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
          <Campo rotulo="O quê" value={f.titulo} onChangeText={v => mudar({ titulo: v })} placeholder="Lavar a louça" maxLength={80} erro={erros.titulo} />
          {/* sem o "Entendi… Usar": o que foi escrito acende as pílulas embaixo e vale ao salvar (DEC-M-116) */}
          {!t && !f.titulo.trim() ? (
            <Texto estilo="detalhe" tom="suave" className="mt-2 px-2">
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
        nota={!t ? 'Toque numa pílula para mudar.' : undefined}
        itens={[
          {
            id: 'dia',
            rotulo: 'Quando',
            icone: Calendar,
            valor: diaFalado(vf.dia, hoje).replace(/^./, c => c.toUpperCase()),
            acende: vf.dia !== f.dia,
            conteudo: fechar => (
              <PilulasEscolha
                rotulo="Quando"
                opcoes={[
                  ...diasPerto(hoje).map(d => ({ v: d.dia, titulo: d.titulo })),
                  ...(diasPerto(hoje).some(d => d.dia === f.dia) ? [] : [{ v: f.dia, titulo: curto(f.dia) }]),
                  { v: 'escolher', titulo: 'Escolher dia' },
                ]}
                valor={f.dia}
                aoEscolher={v => (fechar(), v === 'escolher' ? abrirNoMais('dia') : escolherDia(v))}
              />
            ),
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
                aoEscolher={v => (fechar(), escolherRepete(v))}
              />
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
                    aoEscolher={v => (fechar(), escolherQuem(v))}
                  />
                ),
              }
            : null,
        ]}
      />

      {/* quando, quem e onde em linhas, como nos Ajustes do iPhone (Gus 22/10): o valor à direita, as opções abrem ali mesmo.
          Desde o redesenho etapa 2 moram no "Mais", com o detalhe (dia no calendário, outra hora, termina e os avisos) */}
      {mais ? (
      <Grupo junto>
        <LinhasDiaHora
          dia={f.dia}
          hora={f.hora}
          aoDia={escolherDia}
          aoHora={escolherHora}
          horas={HORAS}
          erro={erros.hora}
          semHora
          aberta={aberta}
          aoAbrir={setAberta}
        />
        {/* com hora: até quando vai e os avisos no celular (v116 do PWA) */}
        {f.hora && lerHora(f.hora) ? (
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
            <View className="ml-16 h-px bg-border" />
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
            {f.aviso != null ? (
              <>
                <View className="ml-16 h-px bg-border" />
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
              </>
            ) : null}
          </>
        ) : null}
        {/* Repete simples (Gus, 06/12/2026: "deixar simplificado pro usuário entender"): os ritmos comuns direto na lista;
            "A cada alguns dias" abre os números embaixo */}
        <Escolha<string>
          titulo="Repete"
          icone={Repeat}
          opcoes={[
            ['', 'Não'],
            ['d1', 'Todo dia'],
            ['w', 'Toda semana'],
            ['m', 'Todo mês'],
            ['d', 'A cada alguns dias'],
          ]}
          valor={f.repete === 'd' && f.cada === 1 ? 'd1' : f.repete}
          mostra={f.repete === 'd' && f.cada > 1 ? `A cada ${f.cada} dias` : f.repete === 'w' && (f.semanas || 1) > 1 ? 'A cada 2 semanas' : undefined}
          aoEscolher={escolherRepete}
          aberta={aberta === 'repete'}
          aoAbrir={() => abrir('repete')}
        />
      </Grupo>
      ) : null}
      {planos.janela}
      {f.repete === 'd' ? (
        <>
          {f.cada > 1 ? (
            <>
              <Fichas
                rotulo="A cada quantos dias"
                opcoes={[...new Set([2, 3, 7, 15, 30, f.cada])].sort((a, b) => a - b).map(n => [n, `A cada ${n} dias`] as [number, string])}
                valor={f.cada}
                aoTocar={v => mudar({ cada: v })}
              />
              <View className="h-3" />
            </>
          ) : null}
          <Grupo
            nota={
              f.depoisDeFeita
                ? `A próxima vem ${f.cada === 1 ? '1 dia' : `${f.cada} dias`} depois do dia em que você fizer.`
                : 'A próxima fica no dia marcado, mesmo se você fizer antes ou depois.'
            }>
            <LinhaChave titulo="Contar a partir de quando fizer" ligado={f.depoisDeFeita} aoMudar={v => mudar({ depoisDeFeita: v })} />
          </Grupo>
          {/* todo dia com hora, na nova: mais horários no mesmo dia (o remédio de 12 em 12 h) */}
          {!t && f.cada === 1 && lerHora(f.hora) ? (
            <>
              <View className="h-3" />
              <Grupo nota={f.horarios.length ? `Vira ${1 + f.horarios.length} tarefas por dia, uma em cada horário, cada uma com o seu aviso.` : undefined}>
                {f.horarios.map((h, i) => (
                  <View key={i} className="flex-row items-center gap-2 px-4 py-1">
                    <View className="flex-1">
                      <Campo
                        rotulo={`E às (${i + 2}º horário)`}
                        value={h}
                        onChangeText={v =>
                          mudar({
                            horarios: f.horarios.map((x, j) => (j === i ? (lerHora(v) ?? v) : x)),
                          })
                        }
                        mascara="hora"
                        placeholder="Como 20:00"
                      />
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Tirar o horário ${h}`}
                      onPress={() =>
                        mudar({
                          horarios: f.horarios.filter((_, j) => j !== i),
                        })
                      }
                      className="min-h-toque min-w-toque items-center justify-center">
                      <Icone icone={X} tamanho={18} cor="muted-foreground" />
                    </Pressable>
                  </View>
                ))}
                {f.horarios.length < 5 ? (
                  <Linha
                    icone={Plus}
                    titulo="Outro horário no mesmo dia"
                    aoTocar={() =>
                      mudar({
                        horarios: [...f.horarios, somarMin('00:00', (minDaHora(f.horarios.at(-1) || f.hora) + 12 * 60) % (24 * 60))],
                      })
                    }
                  />
                ) : null}
              </Grupo>
            </>
          ) : null}
        </>
      ) : f.repete === 'w' ? (
        <>
          <Fichas
            rotulo="Dias da semana"
            opcoes={DIAS_FICHAS}
            valores={f.semana}
            aoTocar={d => {
              const novo = alternar(f.semana, d);
              if (novo.length) mudar({ semana: novo });
            }}
          />
          <View className="h-3" />
          {/* de quanto em quanto tempo volta, em palavras do dia a dia (Gus 02/11: "A cada 1 semana | 2 semanas" confundia) */}
          <Segmentado<string>
            rotulo="Toda semana ou a cada 2 semanas"
            opcoes={[
              ['1', 'Toda semana'],
              ['2', 'A cada 2 semanas'],
            ]}
            valor={String(f.semanas || 1)}
            aoMudar={v => mudar({ semanas: Number(v) })}
          />
        </>
      ) : f.repete === 'm' ? (
        <>
          <Fichas
            rotulo="Dia do mês"
            opcoes={[
              [Number(f.dia.slice(8, 10)), `Dia ${Number(f.dia.slice(8, 10))}`],
              ...(f.diaMes > 0 && f.diaMes !== Number(f.dia.slice(8, 10)) ? [[f.diaMes, `Dia ${f.diaMes}`] as [number, string]] : []),
              [-1, 'Último dia'],
            ]}
            valor={f.diaMes}
            aoTocar={v => mudar({ diaMes: v })}
          />
          <Erro frase={erros.diaMes} />
        </>
      ) : null}
      {vezes.length ? (
        <Texto estilo="detalhe" tom="suave" className="mb-1 mt-2 px-2">
          {`${rotuloRepetir(colunasDe(f).recurrence_days, regraDe(colunasDe(f)))}. Próximas: ${vezes.map(d => curto(d)).join(', ')}.`}
        </Texto>
      ) : null}
      {f.repete ? (
        <>
          <View className="h-3" />
          <Grupo
            nota={
              f.freq
                ? 'Em vez de “atrasada”, a tarefa vai pedindo atenção aos poucos. Bom para o que não tem dia certo, como a faxina.'
                : f.ate
                  ? `Repete até ${curto(f.ate)} e depois para sozinha.`
                  : undefined
            }>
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
            <LinhaChave titulo="Pedir atenção aos poucos" ligado={f.freq} aoMudar={v => mudar({ freq: v })} />
          </Grupo>
          <Erro frase={erros.ate} />
        </>
      ) : null}

      {/* o Quem vê mora na chave do alto (DEC-M-124); Quem faz e Cômodo aqui, só quando a casa vê */}
      {!mais ? (
        <LinhaMais
          resumo={junto ? 'Cômodo, avisos, até quando, passos' : 'Avisos, até quando, passos'}
          aoTocar={() => setMais(true)}
        />
      ) : null}
      {mais ? (
      <Grupo nota={!f.soEu && f.comodos.length > 1 ? 'Cada cômodo vira um passo para marcar à parte, e a tarefa fica feita no último.' : undefined}>
        {junto && !f.soEu ? (
          <Escolha
            titulo="Quem faz"
            icone={User}
            opcoes={[
              ['', 'Qualquer pessoa'],
              ...dados.membros.map(m => [m.user_id, m.user_id === eu ? 'Você' : nomeCurto(m.display_name)] as [string, string]),
              ...(f.repete ? [['rev', 'Revezar'] as [string, string]] : []),
            ]}
            valor={revezando && f.repete ? 'rev' : f.quem}
            aoEscolher={escolherQuem}
            aberta={aberta === 'faz'}
            aoAbrir={() => abrir('faz')}
          />
        ) : null}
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
      </Grupo>
      ) : null}
      {junto && !f.soEu && revezando && f.repete ? (
        <>
          <Fichas
            rotulo="Na ordem da vez"
            opcoes={dados.membros.map(m => {
              const i = f.revezar.indexOf(m.user_id),
                nome = m.user_id === eu ? 'Você' : nomeCurto(m.display_name);
              return [m.user_id, i >= 0 ? `${i + 1}. ${nome}` : nome] as [string, string];
            })}
            valores={f.revezar}
            aoTocar={u =>
              mudar({
                revezar: f.revezar.includes(u) ? f.revezar.filter(x => x !== u) : [...f.revezar, u],
              })
            }
          />
          <Erro frase={erros.revezar} />
          {!erros.revezar ? (
            <Texto estilo="detalhe" tom="suave" className="mt-2 px-2">
              {f.revezar.length < 2
                ? 'Toque nas pessoas na ordem da vez (pelo menos duas).'
                : `Cada vez é de uma pessoa: ${f.revezar.map(u => (u === eu ? 'você' : nomeCurto(dados.membros.find(m => m.user_id === u)?.display_name ?? ''))).join(', depois ')}.`}
            </Texto>
          ) : null}
        </>
      ) : null}

      {mais || f.passos.length ? (
        <>
          <View className="h-5" />
          <Rotulo>Passos</Rotulo>
          <Passos passos={f.passos} tarefa={t?.id ?? null} aoMudar={passos => mudar({ passos })} quemOk={junto && !f.soEu} />
        </>
      ) : null}
      {t ? <Dentro t={t} /> : null}

      <View className="h-6" />
      {/* a nova tem o botão no fim; a aberta salva pelo "Salvar" do alto, e aqui fica o Concluir com o tempo e quem fez */}
      {t ? <Historico t={t} /> : null}
      {t ? null : <Botao titulo={rascunho ? 'Pronto' : 'Criar'} onPress={() => gravar() && aoFechar()} />}
      {t ? (
        <>
          <Concluir t={t} aoFeito={aoFechar} contorno />
          {t.recurrence_days ? (
            <Botao
              titulo="Pular esta vez"
              tipo="texto"
              className="mt-2"
              onPress={() => {
                const r = pular(t);
                if (!r) return;
                aoFechar();
                aviso(`${t.title}: fica para ${diaFalado(r.prox, hoje)}`, {
                  desfazer: r.desfazer,
                });
              }}
            />
          ) : null}
          {/* levar para outra casa onde a pessoa também mora (v209, Gus 10/12/2026) */}
          <BotaoLevarParaCasa tipo="tarefa" id={t.id} titulo={t.title} podeMover={t.created_by === eu} aoMover={aoFechar} />
          <Botao
            titulo={t.recurrence_days ? 'Excluir todas as vezes' : 'Excluir'}
            tipo="perigo"
            className="mt-2"
            onPress={() => {
              aoFechar();
              aviso(`${t.title} excluída`, { desfazer: excluir(t) });
            }}
          />
        </>
      ) : null}
      </>
    );
    return rascunho ? <View>{corpo}</View> : (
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
        <Concluir t={t} aoFeito={aoFechar} contorno />
        <Texto estilo="detalhe" tom="suave" className="mt-4 px-2">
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

/* Concluir: o toque de sempre e, abrindo "Quem fez, que dia e quanto tempo", concluir por outra pessoa (ou a dois), num dia que
   passou (até anteontem, como o PWA) e com o tempo que levou. O cronômetro mora aqui: começa, pausa e, ao concluir, dá os minutos. */
const TEMPOS: [number, string][] = [
  [5, '5 min'],
  [15, '15 min'],
  [30, '30 min'],
  [60, '1 h'],
];
function Concluir({ t, aoFeito, contorno }: { t: Tarefa; aoFeito: () => void; contorno?: boolean }) {
  const { dados, eu, feita } = useDados();
  const aviso = useAviso();
  const crono = useCronometro(true);
  const [tempo, setTempo] = useState(false);
  const media = tempoMedio(dados.conclusoes, t.title);
  const meu = crono?.tarefa === t.id ? crono : null;
  const [abrir, setAbrir] = useState(false);
  const [por, setPor] = useState<string[]>(eu ? [eu] : []);
  const [dia, setDia] = useState(hojeStr());
  const [min, setMin] = useState(0);
  const [outro, setOutro] = useState('');
  const junto = dados.membros.length > 1 && !t.private;
  const minutos = min || Number(outro) || (meu ? minutosDe(meu) : 0);
  const concluirTarefa = useConcluirTarefa();
  const feito = () => {
    const c = concluirTarefa(t, { por, dia, minutos: minutos || undefined });
    const desfazer = c.desfazer;
    if (meu) parar();
    aoFeito();
    const quem = por.length === 1 && por[0] !== eu ? ` por ${nomeCurto(dados.membros.find(m => m.user_id === por[0])?.display_name ?? '')}` : '';
    aviso(c.n ? `${t.title}: ${c.n} ${c.n === 1 ? 'tarefa feita' : 'tarefas feitas'}` : quem || minutos ? `Feita${quem}: ${t.title}${minutos ? ` · ${minutos} min` : ''}` : feita(t), {
      desfazer,
    });
  };
  return (
    <>
      {meu ? (
        <View className="mb-3 flex-row items-center gap-3 rounded-[20px] bg-card px-4 py-2">
          <View className="flex-1">
            <Texto estilo="numero" accessibilityLabel={`${meu.alvo ? 'Temporizador, falta' : 'Cronômetro'}: ${textoDoTempo(meu)}`}>
              {textoDoTempo(meu)}
            </Texto>
            {meu.alvo ? (
              <Texto estilo="detalhe" tom="suave">
                {acabou(meu) ? 'Tempo acabou' : `Temporizador de ${Math.round(meu.alvo / 60000)} min`}
              </Texto>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={meu.inicio ? 'Pausar o cronômetro' : 'Continuar o cronômetro'}
            onPress={() => (meu.inicio ? pausar() : continuar())}
            className="min-h-toque min-w-toque items-center justify-center">
            <Icone icone={meu.inicio ? Pause : Play} tamanho={22} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Parar o cronômetro sem concluir"
            onPress={parar}
            className="min-h-toque min-w-toque items-center justify-center">
            <Icone icone={X} tamanho={20} cor="muted-foreground" />
          </Pressable>
        </View>
      ) : null}
      <Botao titulo={meu ? `Concluir · ${minutosDe(meu)} min` : 'Concluir'} tipo={contorno ? 'contorno' : 'principal'} onPress={feito} />
      {!meu ? (
        <View className="mt-2 flex-row gap-2">
          <Botao titulo="Cronômetro" tipo="texto" icone={Play} className="flex-1" onPress={() => iniciar(t.id, t.title)} accessibilityLabel="Começar cronômetro" />
          <Botao titulo="Temporizador" tipo="texto" icone={Timer} className="flex-1" onPress={() => setTempo(v => !v)} accessibilityLabel="Escolher o temporizador" />
        </View>
      ) : null}
      {!meu && tempo ? (
        <View className="mb-2 mt-1">
          <Fichas
            rotulo="Temporizador de quantos minutos"
            opcoes={[
              ...(media && ![10, 15, 25, 30].includes(media) ? [[media, `${media} min (média)`] as [number, string]] : []),
              [10, '10 min'],
              [15, '15 min'],
              [25, '25 min'],
              [30, '30 min'],
            ]}
            aoTocar={m => {
              setTempo(false);
              iniciar(t.id, t.title, m);
            }}
          />
          <Texto estilo="detalhe" tom="suave" className="mt-2 px-2">
            Conta para trás e avisa no fim.
          </Texto>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: abrir }}
        onPress={() => setAbrir(v => !v)}
        className="mt-1 min-h-toque flex-row items-center justify-center gap-2">
        <Texto estilo="detalhe" tom="suave">
          {junto ? 'Quem fez, que dia e quanto tempo' : 'Que dia e quanto tempo'}
        </Texto>
        <SetaQueGira aberta={abrir} tamanho={16} />
      </Pressable>
      {abrir ? (
        <Abre>
          <View className="mb-2 mt-2">
            {junto ? (
              <>
                <Rotulo>Quem fez</Rotulo>
                <Fichas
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
                <View className="h-5" />
              </>
            ) : null}
            <Rotulo>Que dia</Rotulo>
            <Fichas
              rotulo="Que dia"
              opcoes={[
                [hojeStr(), 'Hoje'],
                [somarDias(hojeStr(), -1), 'Ontem'],
                [somarDias(hojeStr(), -2), 'Anteontem'],
              ]}
              valor={dia}
              aoTocar={setDia}
            />
            <View className="h-5" />
            <Rotulo>Quanto tempo levou</Rotulo>
            <Fichas
              rotulo="Quanto tempo levou"
              opcoes={TEMPOS}
              valor={min || null}
              aoTocar={v => {
                setMin(v === min ? 0 : v);
                setOutro('');
              }}
            />
            <View className="h-3" />
            <Campo
              rotulo="Ou outro, em minutos"
              value={outro}
              onChangeText={v => {
                setOutro(v.replace(/\D/g, '').slice(0, 3));
                setMin(0);
              }}
              keyboardType="number-pad"
              placeholder="45"
            />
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
   a mãe e o Tirar. Grava na hora, com Desfazer */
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
        <View className="h-5" />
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
  if (agora.private && !kids.length && !podem.length) return null;
  return (
    <>
      <View className="h-5" />
      <Rotulo>Tarefas dentro</Rotulo>
      <Grupo nota={kids.length ? 'Cada uma continua nos dias dela e aparece aqui dentro no Hoje e em Tarefas.' : 'Junte tarefas que fazem parte desta, como “Arrumar a casa”: lixo, louça, roupa.'}>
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

/* quantas vezes foi feita e a última, com quem e quando */
function Historico({ t }: { t: Tarefa }) {
  const { dados, eu } = useDados();
  const { histDesde } = useTravas();
  const h = historicoDaTarefa(t, dados.conclusoes, histDesde);
  if (!h) return null;
  const hoje = hojeStr(), d = diaLocal(h.ultima.completed_at);
  const quem = h.ultima.user_id === eu ? 'você' : (dados.membros.find(m => m.user_id === h.ultima.user_id)?.display_name.split(' ')[0] ?? 'alguém');
  return (
    <Grupo>
      <Linha icone={History} titulo={`Feita ${h.n} ${h.n === 1 ? 'vez' : 'vezes'}${histDesde ? ' este mês' : ''}`} valor={`última: ${quem}, ${d === hoje ? 'hoje' : d === somarDias(hoje, -1) ? 'ontem' : curto(d)}`} />
    </Grupo>
  );
}

/* quemOk: morando junto e da casa, cada passo pode ter quem faz */
function Passos({ passos, tarefa, aoMudar, quemOk }: { passos: Passo[]; tarefa: string | null; aoMudar: (p: Passo[]) => void; quemOk?: boolean }) {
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
          aoMarcar={() => aoMudar(marcarComTempo(passos, p.id, tarefa ? segundosNaTarefa(tarefa) : null))}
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
