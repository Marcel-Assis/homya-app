/* Boas-vindas de quem ainda não tem casa (renderOnboarding do PWA): uma pergunta por tela, com a barra de progresso e o voltar.
   Na Homya Seda (lote 8, Gus 04/12/2026) e, desde 05/12/2026, no fluxo inspirado no Bevel (Gus aprovou os prints da thread
   "Criar boas-vindas inspiradas no Bevel"; prints em project-files/boas-vindas-bevel):
   "Prazer, Bia!" (o nome da Apple ou do Google; sem ele, o apelido é perguntado) · com quem mora · nome da casa · as tarefas da casa
   (dias e horário tocando na linha; revezando ou cada um pega) · o que resolver primeiro · "Montando a casa" (a casa é criada aqui,
   de verdade) · avisos explicados antes do pedido do celular · o convite · "Como conheceu" (opcional) · "Tudo pronto".
   Os exemplos nunca usam o nome de ninguém (Gus: "a pessoa pode ter outro nome"). As regras moram em dados/regras/boasvindas.ts;
   criar e gravar, em dados/boasvindas.ts. */
import { useEffect, useRef, useState } from 'react';
import * as Linking from 'expo-linking';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bell,
  CalendarDays,
  Check,
  ChartPie,
  ChevronLeft,
  Flag,
  Gift,
  Heart,
  House,
  KeyRound,
  ListChecks,
  PiggyBank,
  Plus,
  Repeat2,
  Share2,
  ShoppingCart,
  Sparkles,
  Target,
  User,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';

import { Simbolo } from '@/components/Logo';
import { Barra, Botao, BotaoSeda, Campo, Fichas, FundoLuz, Grupo, Icone, IconeTile, JanelaSeda, Linha, Texto, vibrar } from '@/components/ui';
import { useSeda, useTema } from '@/tema/TemaProvider';
import { tam } from '@/tema/escala';
import { useAvisos } from '@/dados/avisos';
import { abrirPresente, comecarCasa, gravarComoConheceu } from '@/dados/boasvindas';
import { PLAN_IA } from '@/dados/regras/planos';
import { curto } from '@/lib/datas';
import { conviteGuardado, esquecerConvite } from '@/dados/conviteLink';
import { conviteDoLink } from '@/dados/regras/link';
import {
  COM_QUEM,
  DIVISOES,
  etapaDasBoasVindas,
  metasNaPergunta,
  NOMES_CASA,
  NOMES_SOZINHO,
  nomeDoCadastro,
  nomePronto,
  ORIGENS,
  passosDe,
  quandoDaTarefa,
  TAREFAS_PRONTAS,
  TODO_DIA,
  type Caminho,
  type ComQuem,
  type Divisao,
  type Meta,
  type Origem,
  type TarefaPronta,
} from '@/dados/regras/boasvindas';
import { useSessao } from '@/dados/sessao';
import { medir } from '@/dados/uso';
import { lerHora } from '@/components/casa/Quando';
import { CaraDaCasa } from './CaraDaCasa';

const IC_QUEM: Record<ComQuem, LucideIcon> = { alone: User, couple: Heart, family: House, shared: Users };
const IC_META: Record<Meta, LucideIcon> = {
  lembrar: ListChecks,
  dividir: Users,
  mercado: ShoppingCart,
  contas: Wallet,
  gastos: ChartPie,
  juntar: PiggyBank,
  cuidar: Target,
  agenda: CalendarDays,
  grande: Flag,
};
/* depois das perguntas: a casa é criada no "Montando" e as telas seguintes já são da casa nova */
type Fase = 'perguntas' | 'montando' | 'avisos' | 'convite' | 'conheceu' | 'presente' | 'pronto';
const DIAS: [number, string][] = [
  [1, 'Seg'],
  [2, 'Ter'],
  [3, 'Qua'],
  [4, 'Qui'],
  [5, 'Sex'],
  [6, 'Sáb'],
  [0, 'Dom'],
];
const HORAS: [string, string][] = [['', 'Sem hora'], ...['07:00', '08:00', '12:00', '18:00', '19:00', '20:00', '21:00', '22:00'].map(h => [h, h] as [string, string])];

/* o ✓ sobre as cores da Seda (o Icone só conhece os tokens do Suave): o mesmo traço de 2 px e a mesma escala (tam) do Icone */
function CheckSeda({ tamanho, cor }: { tamanho: number; cor: string }) {
  const t = tam(tamanho);
  return <Check size={t} color={cor} strokeWidth={(2 * 24) / t} />;
}

/* a opção grande, de uma linha só: ícone, nome, a frase de baixo e o ✓ quando escolhida */
function Opcao({ icone, titulo, sub, sel, varias, aoTocar }: { icone?: LucideIcon; titulo: string; sub?: string; sel?: boolean; varias?: boolean; aoTocar: () => void }) {
  return (
    <Pressable
      accessibilityRole={varias ? 'checkbox' : 'button'}
      accessibilityState={varias ? { checked: !!sel } : { selected: !!sel }}
      onPress={aoTocar}
      className="min-h-[56px] flex-row items-center gap-3 px-4 py-3 active:bg-accent">
      {icone ? <IconeTile icone={icone} /> : null}
      <View className="flex-1">
        <Texto className="font-media" numberOfLines={2}>
          {titulo}
        </Texto>
        {sub ? (
          <Texto estilo="detalhe" tom="suave">
            {sub}
          </Texto>
        ) : null}
      </View>
      {sel ? <Icone icone={Check} cor="destaque" tamanho={22} /> : null}
    </Pressable>
  );
}

/* a linha da tarefa da casa: a faixa da cor à esquerda, o nome e quando (o toque abre dias e horário) e o check à direita */
function LinhaTarefa({ t, cor, aoEditar, aoMarcar }: { t: TarefaPronta; cor: string; aoEditar: () => void; aoMarcar: () => void }) {
  const { cores } = useSeda();
  return (
    <View className="min-h-[56px] flex-row items-center">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t.titulo}, ${quandoDaTarefa(t)}. Mudar dias e horário`}
        onPress={aoEditar}
        className="min-h-[56px] flex-1 flex-row items-center gap-3 py-2 pl-4 active:bg-accent">
        <View style={{ width: 4, alignSelf: 'stretch', borderRadius: 4, backgroundColor: t.marcada ? cor : cores.barra }} />
        <View className="flex-1">
          <Texto className="font-media" tom={t.marcada ? 'normal' : 'suave'} numberOfLines={1}>
            {t.titulo}
          </Texto>
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {quandoDaTarefa(t)}
          </Texto>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: t.marcada }}
        accessibilityLabel={t.titulo}
        onPress={aoMarcar}
        className="min-h-[56px] w-14 items-center justify-center">
        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: t.marcada ? cores.acao : 'transparent',
            borderWidth: t.marcada ? 0 : 2,
            borderColor: cores['texto-suave'],
          }}>
          {t.marcada ? <CheckSeda tamanho={16} cor={cores['acao-texto']} /> : null}
        </View>
      </Pressable>
    </View>
  );
}

/* a janela de uma tarefa: o nome (na nova), os dias da semana e o horário */
function EditarTarefa({ t, aoFechar, aoMudar }: { t: TarefaPronta | null; aoFechar: () => void; aoMudar: (t: TarefaPronta) => void }) {
  const { cores } = useSeda();
  const [titulo, setTitulo] = useState('');
  const [semana, setSemana] = useState<number[]>([]);
  const [hora, setHora] = useState('');
  const [outra, setOutra] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [erroHora, setErroHora] = useState<string | null>(null);
  useEffect(() => {
    if (!t) return;
    setTitulo(t.titulo);
    setSemana(t.semana);
    setHora(t.hora);
    setOutra(HORAS.some(h => h[0] === t.hora) ? '' : t.hora);
    setErro(null);
    setErroHora(null);
  }, [t]);
  if (!t) return null;
  const nova = !t.titulo;
  const pronto = () => {
    if (!titulo.trim()) return setErro('Dê um nome à tarefa.');
    const h = outra.trim() ? lerHora(outra) : hora;
    if (h === null) return setErroHora('Escreva a hora como 20:30.');
    aoMudar({ ...t, titulo: titulo.trim().slice(0, 60), semana: semana.length ? semana : TODO_DIA, hora: h, marcada: true });
  };
  return (
    <JanelaSeda aberta titulo={nova ? 'Outra tarefa' : t.titulo} aoFechar={aoFechar}>
      {nova ? <Campo rotulo="Nome da tarefa" value={titulo} onChangeText={x => (setTitulo(x), setErro(null))} placeholder="Como: limpar a geladeira" maxLength={60} autoFocus erro={erro} /> : null}
      <View>
        <View className="mb-2 flex-row items-center justify-between">
          <Texto estilo="detalhe" tom="suave">
            {semana.length === 7 ? 'Dias: todo dia' : `Dias: ${quandoDaTarefa({ semana, hora: '' }) || 'escolha pelo menos um'}`}
          </Texto>
          <Botao titulo={semana.length === 7 ? 'Limpar' : 'Todo dia'} tipo="texto" pequeno onPress={() => setSemana(semana.length === 7 ? [] : TODO_DIA)} />
        </View>
        {/* os 7 dias numa linha só, do mesmo tamanho (cabem em qualquer celular: 7 × 44 px) */}
        <View className="flex-row justify-between">
          {DIAS.map(([d, l]) => {
            const sel = semana.includes(d);
            return (
              <Pressable
                key={d}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: sel }}
                accessibilityLabel={l}
                onPress={() => setSemana(x => (x.includes(d) ? x.filter(y => y !== d) : [...x, d]))}
                style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: sel ? cores.acao : cores.borda, backgroundColor: sel ? cores.acao : 'transparent' }}>
                <Texto estilo="detalhe" className="font-semi" style={{ color: sel ? cores['acao-texto'] : cores.texto }}>
                  {l}
                </Texto>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View>
        <Texto estilo="detalhe" tom="suave" className="mb-2">
          Horário
        </Texto>
        <View style={{ minHeight: 48 }}>
          <Fichas rotulo="Horário" opcoes={HORAS} valor={outra.trim() ? null : hora} aoTocar={h => (setHora(h), setOutra(''), setErroHora(null))} sobreCartao />
        </View>
        <View className="mt-4">
          <Campo rotulo="Ou escreva a hora" value={outra} onChangeText={x => (setOutra(x), setErroHora(null))} placeholder="Como 20:30" mascara="hora" erro={erroHora} />
        </View>
      </View>
      <BotaoSeda titulo="Pronto" onPress={pronto} />
    </JanelaSeda>
  );
}

export function BoasVindas() {
  const insets = useSafeAreaInsets();
  const { modo, corDaCasa } = useTema();
  const { cores } = useSeda();
  const { sessao, escolherCasa, recarregar, sair } = useSessao();
  const avisos = useAvisos();
  const nomeCadastro = nomeDoCadastro(sessao?.user.user_metadata);
  const [caminho, setCaminho] = useState<Caminho | null>(null);
  const [i, setI] = useState(0); // o passo dentro do caminho
  const [apelido, setApelido] = useState(nomeCadastro);
  const [quem, setQuem] = useState<ComQuem | null>(null);
  const [nome, setNome] = useState('');
  const [codigo, setCodigo] = useState('');
  const [metas, setMetas] = useState<Meta[]>([]);
  const [tarefas, setTarefas] = useState<TarefaPronta[]>(TAREFAS_PRONTAS);
  const [divisao, setDivisao] = useState<Divisao>('revezar');
  const [editando, setEditando] = useState<TarefaPronta | null>(null);
  const [erro, setErro] = useState<{ campo?: string; msg: string } | null>(null);
  const [fase, setFase] = useState<Fase>('perguntas');
  const [criada, setCriada] = useState<{ id: string; nome: string; codigo: string | null } | null>(null);
  const [montou, setMontou] = useState(0); // quantas linhas do "Montando" já estão feitas
  const [conheceu, setConheceu] = useState<Origem | null>(null);
  const [ligando, setLigando] = useState(false);
  /* o presente de 14 dias (v202): só quem cria a casa, no app da loja; null = não ganhou (ou já usou), pula a tela */
  const [presente, setPresente] = useState<{ ate: string } | null>(null);

  /* chegou por um link de convite: abre em "Recebi um convite", já com o código, no passo do apelido (se a pessoa ainda não escolheu) */
  const doLink = conviteDoLink(Linking.useLinkingURL());
  const [convite, setConvite] = useState<string | null>(null);
  useEffect(() => {
    if (doLink) setConvite(doLink);
    else conviteGuardado().then(c => c && setConvite(c));
  }, [doLink]);
  const temNome = !!nomeCadastro;
  useEffect(() => {
    if (!convite || caminho) return;
    setCodigo(convite);
    setCaminho('entrar');
    setI(temNome ? 0 : 1);
  }, [convite]); // eslint-disable-line react-hooks/exhaustive-deps

  const sozinho = quem === 'alone';
  const passos = caminho ? passosDe(caminho, sozinho, temNome) : [];
  const passo = passos[i];
  const ultimo = i === passos.length - 1;

  /* cada etapa vista conta uma vez no painel (evento "bv", aba Funil): mostra onde as pessoas param */
  const etapa = etapaDasBoasVindas(fase, caminho, passo);
  const etapasVistas = useRef(new Set<string>());
  useEffect(() => {
    if (etapasVistas.current.has(etapa)) return;
    etapasVistas.current.add(etapa);
    medir('bv', { e: etapa, c: caminho ?? undefined });
  }, [etapa, caminho]);

  /* as linhas do "Montando a casa", na ordem em que ficam prontas */
  const marcadas = tarefas.filter(t => t.marcada);
  const linhasMontando =
    caminho === 'entrar'
      ? ['Entrando na casa', 'Trazendo as tarefas e as contas', 'Deixando tudo do seu jeito']
      : [
          'Casa criada',
          ...(marcadas.length ? [`${marcadas.length === 1 ? '1 tarefa' : `${marcadas.length} tarefas`}${!sozinho && divisao === 'revezar' ? ' com revezamento' : ' da casa'}`] : []),
          'Contas do mês prontas para preencher',
          ...(metas.includes('mercado') ? ['5 itens comuns na lista de compras'] : []),
        ];
  useEffect(() => {
    if (fase !== 'montando' || !criada || montou >= linhasMontando.length) return;
    const t = setTimeout(() => setMontou(n => n + 1), 450);
    return () => clearTimeout(t);
  }, [fase, criada, montou, linhasMontando.length]);
  /* os avisos já ligados (ou que este aparelho não tem) pulam a tela */
  const pulaAvisos = avisos.estado === 'ligado' || avisos.estado === 'indisponivel' || avisos.estado === 'instalar' || avisos.estado === 'bloqueado';
  const depoisDosAvisos = (): Fase => (caminho === 'criar' && !sozinho ? 'convite' : 'conheceu');
  useEffect(() => {
    if (fase !== 'montando' || !criada || montou < linhasMontando.length) return;
    const t = setTimeout(() => setFase(pulaAvisos ? depoisDosAvisos() : 'avisos'), 600);
    return () => clearTimeout(t);
  }, [fase, criada, montou]); // eslint-disable-line react-hooks/exhaustive-deps

  const voltar = () => {
    if (fase !== 'perguntas') return;
    setErro(null);
    if (i === 0) setCaminho(null);
    else setI(i - 1);
  };
  const criar = async () => {
    if (!caminho || !sessao) return;
    setFase('montando');
    setMontou(0);
    const r = await comecarCasa(
      caminho,
      { apelido, nome: sozinho && !nome.trim() ? nomePronto(true) : nome, codigo },
      { quem, metas: [...metas, ...(!sozinho && marcadas.length ? (['dividir'] as Meta[]) : [])], res: {}, tarefas, divisao },
      sessao.user.id,
    );
    if ('erro' in r) {
      setFase('perguntas');
      if (r.campo === 'codigo') setI(0);
      return setErro({ campo: r.campo, msg: r.erro });
    }
    if (caminho === 'entrar') esquecerConvite();
    else void abrirPresente(Platform.OS === 'web').then(setPresente);
    setCriada(r);
  };
  const terminar = async () => {
    if (!criada) return;
    if (conheceu) gravarComoConheceu(conheceu, criada.id);
    escolherCasa(criada.id);
    await recarregar();
  };
  const seguir = () => {
    if (passo === 'codigo' && !codigo.trim()) return setErro({ campo: 'codigo', msg: 'Digite o código de convite que você recebeu.' });
    if (passo === 'apelido' && !apelido.trim()) return setErro({ campo: 'apelido', msg: 'Escreva como quer ser chamado(a).' });
    if (passo === 'quem' && !quem) return setErro({ msg: 'Escolha uma opção para continuar.' });
    if (passo === 'casa' && !nome.trim()) return setErro({ campo: 'nome', msg: 'Dê um nome à casa: toque numa sugestão ou invente um.' });
    setErro(null);
    if (ultimo) return void criar();
    setI(i + 1);
  };
  const escolherQuem = (q: ComQuem) => {
    setQuem(q);
    setErro(null);
    /* a casa ganha um nome pronto, que se troca depois em Casa */
    if (!nome.trim() || NOMES_CASA.includes(nome) || NOMES_SOZINHO.includes(nome)) setNome(nomePronto(q === 'alone'));
    setI(i + 1);
  };
  const erroDo = (c: string) => (erro?.campo === c ? erro.msg : null);
  const corDaTarefa = (k: number) => cores[(['cat-casa', 'cat-limpeza', 'cat-compras', 'cat-servicos'] as const)[k % 4]];
  const link = criada?.codigo ? `https://homya.app/?convite=${encodeURIComponent(criada.codigo)}` : null;
  const mandarConvite = async () => {
    if (!link || !criada) return;
    const r = await Share.share({ message: `Entra na nossa casa “${criada.nome}” no Homya, para dividirmos as tarefas, as contas e as compras: ${link}`, url: link, title: 'Convite para o Homya' }).catch(() => null);
    if (r && r.action !== Share.dismissedAction) medir('invite', { de: 'boasvindas' }, criada.id); // a casa ainda não está escolhida na sessão
  };
  const ligarAvisos = async () => {
    setLigando(true);
    await avisos.mudar(true).catch(() => null);
    setLigando(false);
    setFase(depoisDosAvisos());
  };

  let corpo: React.ReactNode;
  let pergunta = '';
  let sub = '';
  let rodape: React.ReactNode = null;
  let topo: 'logo' | 'barra' | 'nada' = 'barra';
  if (fase === 'montando') {
    topo = 'nada';
    pergunta = caminho === 'entrar' ? 'Entrando na casa…' : `Montando a casa ${sozinho && !nome.trim() ? '' : nome.trim()}…`.replace('  ', ' ');
    sub = 'Leva só um instante.';
    corpo = (
      <Grupo>
        {linhasMontando.map((l, k) => (
          <Linha key={l} titulo={l} direita={<Icone icone={k < montou ? Check : Sparkles} cor={k < montou ? 'success' : 'muted-foreground'} tamanho={20} />} />
        ))}
      </Grupo>
    );
  } else if (fase === 'avisos') {
    topo = 'nada';
    pergunta = sozinho ? 'Lembrete na hora certa.' : 'Lembrete na sua vez, aviso quando alguém pagar.';
    sub = 'Só o que importa para a casa, sem enxurrada. Você escolhe o que recebe em Ajustes.';
    corpo = (
      <Grupo rotulo="Como chega no celular">
        <Linha icone={Bell} titulo="Hoje é a sua vez do lixo" detalhe="Tirar às 19h" />
        {sozinho ? null : <Linha icone={Wallet} titulo="A conta de luz foi paga" detalhe="A sua parte já entrou no acerto" />}
        <Linha icone={CalendarDays} titulo="A internet vence amanhã" detalhe="Quem paga é você" />
      </Grupo>
    );
    rodape = (
      <>
        <Botao titulo="Ligar avisos" onPress={ligarAvisos} enviando={ligando} />
        <Botao titulo="Agora não" tipo="texto" onPress={() => setFase(depoisDosAvisos())} className="mt-1" />
      </>
    );
  } else if (fase === 'convite') {
    topo = 'nada';
    pergunta = 'Chame quem mora com você.';
    sub = 'O revezamento funciona com a casa toda. Quem entrar já vê a vez de cada um, as contas e a lista.';
    corpo = (
      <Grupo nota={link ? 'O convite também fica em Casa › Convidar.' : 'O convite fica em Casa › Convidar.'}>
        <View className="items-center px-4 py-5">
          <Texto estilo="detalhe" tom="suave">{`Código da casa ${criada?.nome ?? ''}`}</Texto>
          <Texto estilo="chamada" className="mt-1" selectable accessibilityLabel={`Código ${criada?.codigo?.split('').join(' ') ?? ''}`} style={{ letterSpacing: 4 }}>
            {criada?.codigo ?? '…'}
          </Texto>
        </View>
      </Grupo>
    );
    rodape = (
      <>
        <Botao titulo="Mandar o convite" icone={Share2} onPress={() => void mandarConvite().then(() => setFase('conheceu'))} disabled={!link} />
        <Botao titulo="Faço isso depois" tipo="texto" onPress={() => setFase('conheceu')} className="mt-1" />
      </>
    );
  } else if (fase === 'conheceu') {
    topo = 'nada';
    pergunta = 'Como você conheceu o Homya?';
    sub = 'Ajuda a gente a chegar em mais casas. É opcional.';
    corpo = (
      <Grupo>
        {ORIGENS.map(([v, l]) => (
          <Opcao key={v} titulo={l} sel={conheceu === v} aoTocar={() => setConheceu(c => (c === v ? null : v))} />
        ))}
      </Grupo>
    );
    rodape = (
      <>
        <Botao titulo="Continuar" onPress={() => (vibrar('sucesso'), setFase(presente ? 'presente' : 'pronto'))} disabled={!conheceu} />
        <Botao titulo="Pular" tipo="texto" onPress={() => (setConheceu(null), vibrar('sucesso'), setFase(presente ? 'presente' : 'pronto'))} className="mt-1" />
      </>
    );
  } else if (fase === 'presente' && presente) {
    /* print 2 do plano do Plus (ok do Gus 06/12/2026 21:35Z): o que acontece em cada dia, sem cartão e sem cobrança */
    topo = 'nada';
    pergunta = sozinho ? 'Você ganhou 14 dias de Homya Plus.' : 'A casa de vocês ganhou 14 dias de Homya Plus.';
    sub = 'Sem cartão e sem cobrança. Use tudo: as finanças da casa, as tarefas que se repetem sozinhas e a IA.';
    corpo = (
      <Grupo rotulo="Presente de boas-vindas">
        <Linha icone={Gift} titulo="Hoje" detalhe={`Tudo do Plus liberado${sozinho ? '' : ' para a casa toda'}, com ${PLAN_IA.teste} pedidos à IA`} />
        <Linha icone={CalendarDays} titulo={curto(presente.ate.slice(0, 10))} detalhe="Volta ao Grátis sem cobrar nada. Nada do que você criou é apagado." />
      </Grupo>
    );
    rodape = <Botao titulo="Continuar" onPress={() => setFase('pronto')} />;
  } else if (fase === 'pronto') {
    topo = 'nada';
    pergunta = caminho === 'entrar' ? `Tudo pronto. Bem-vindo(a) à casa ${criada?.nome ?? ''}.` : sozinho ? 'Tudo pronto.' : `Tudo pronto. Bem-vindos à casa ${criada?.nome ?? ''}.`;
    sub = 'Este é o seu Homya. Dá para mudar tudo depois.';
    corpo = (
      <Grupo rotulo="Onde fica cada coisa">
        <Linha icone={Repeat2} titulo={sozinho ? 'Tarefas da casa' : 'Tarefas e a vez de cada um'} valor="na Casa" />
        <Linha icone={Wallet} titulo="Contas do mês" valor="em Finanças" />
        <Linha icone={ShoppingCart} titulo="Lista de compras" valor="em Compras" />
        <Linha icone={Sparkles} titulo="Pedir ao Homya" valor="no campo do alto" />
      </Grupo>
    );
    rodape = <Botao titulo="Começar" onPress={() => void terminar()} />;
  } else if (!caminho) {
    topo = 'logo';
    pergunta = nomeCadastro ? `Prazer, ${nomeCadastro}!` : 'Oi! Vamos montar a sua casa.';
    sub = 'Em poucas perguntas o Homya monta a casa do jeito de vocês. Dá para mudar tudo depois.';
    corpo = (
      <>
        <Grupo rotulo="O que vem agora">
          <Linha icone={Users} titulo="Com quem você mora" />
          <Linha icone={House} titulo="O nome da casa" />
          <Linha icone={Repeat2} titulo="As tarefas da casa e quem faz" />
          <Linha icone={ListChecks} titulo="O que você quer resolver primeiro" />
          <Linha icone={UserPlus} titulo="Chamar quem mora com você" />
        </Grupo>
        {sessao?.user.email ? (
          <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
            {`Cadastro: ${sessao.user.email}`}
          </Texto>
        ) : null}
      </>
    );
    rodape = (
      <>
        <Botao titulo="Vamos lá" onPress={() => (setCaminho('criar'), setI(0))} />
        <Botao titulo="Recebi um convite" tipo="texto" icone={KeyRound} onPress={() => (setCaminho('entrar'), setI(0))} className="mt-1" />
        <Botao titulo="Sair do Homya" tipo="texto" onPress={sair} />
      </>
    );
  } else if (passo === 'codigo') {
    pergunta = 'Qual é o código do convite?';
    sub = 'Está na mensagem de quem te convidou.';
    corpo = (
      <Campo
        rotulo="Código de convite"
        placeholder="ABC123"
        value={codigo}
        onChangeText={t => (setCodigo(t), setErro(null))}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={9}
        returnKeyType="next"
        onSubmitEditing={seguir}
        erro={erroDo('codigo')}
      />
    );
  } else if (passo === 'apelido') {
    pergunta = 'Como quer ser chamado(a)?';
    sub = caminho === 'entrar' ? 'É assim que a casa vai ver você.' : 'Dá para trocar o nome e a foto depois, na sua foto, no alto.';
    corpo = (
      <Campo
        rotulo="Seu apelido"
        value={apelido}
        onChangeText={t => (setApelido(t), setErro(null))}
        maxLength={20}
        autoCapitalize="words"
        returnKeyType={ultimo ? 'go' : 'next'}
        onSubmitEditing={seguir}
        erro={erroDo('apelido')}
      />
    );
  } else if (passo === 'quem') {
    pergunta = 'Com quem você mora?';
    sub = 'Sozinho(a), o Homya fica só seu. Dá para convidar alguém depois.';
    corpo = (
      <Grupo nota="Dá para mudar depois, em Casa.">
        {COM_QUEM.map(([v, l, s]) => (
          <Opcao key={v} icone={IC_QUEM[v]} titulo={l} sub={s} sel={quem === v} aoTocar={() => escolherQuem(v)} />
        ))}
      </Grupo>
    );
  } else if (passo === 'casa') {
    pergunta = 'Como se chama a casa?';
    sub = 'Deixamos uma ideia pronta. Toque para trocar.';
    corpo = (
      <>
        <Campo rotulo="Nome da casa" value={nome} onChangeText={t => (setNome(t), setErro(null))} maxLength={30} returnKeyType="next" onSubmitEditing={seguir} erro={erroDo('nome')} />
        <Fichas rotulo="Ideias de nome" opcoes={NOMES_CASA.map(n => [n, n] as [string, string])} valor={nome} aoTocar={n => (setNome(n), setErro(null))} className="mb-6" />
      </>
    );
  } else if (passo === 'cor') {
    pergunta = 'Deixe com a cara da casa';
    sub = 'A Mya, o campo e a luz do fundo seguem a cor. Dá para trocar depois em Aparência.';
    corpo = <CaraDaCasa />;
  } else if (passo === 'tarefas') {
    pergunta = 'Quais tarefas a casa tem toda semana?';
    sub = 'As mais comuns já vêm marcadas. Toque no nome para mudar os dias e o horário.';
    corpo = (
      <>
        <Grupo junto>
          {tarefas.map((t, k) => (
            <LinhaTarefa
              key={t.id}
              t={t}
              cor={corDaTarefa(k)}
              aoEditar={() => setEditando(t)}
              aoMarcar={() => setTarefas(L => L.map(x => (x.id === t.id ? { ...x, marcada: !x.marcada } : x)))}
            />
          ))}
          <Linha icone={Plus} titulo="Outra tarefa" aoTocar={() => setEditando({ id: `nova-${Date.now()}`, titulo: '', semana: [6], hora: '', marcada: true })} />
        </Grupo>
        {sozinho ? null : (
          <View className="mb-6">
            <Texto estilo="detalhe" tom="suave" className="mb-2 px-2">
              Como dividir
            </Texto>
            <Fichas rotulo="Como dividir" opcoes={DIVISOES} valor={divisao} aoTocar={setDivisao} />
            <Texto estilo="detalhe" tom="suave" className="mt-2 px-2">
              {divisao === 'revezar' ? 'Começa com você; quem entrar na casa entra na vez.' : 'As tarefas ficam sem dono: quem fizer marca.'}
            </Texto>
          </View>
        )}
        <EditarTarefa
          t={editando}
          aoFechar={() => setEditando(null)}
          aoMudar={t => {
            setTarefas(L => (L.some(x => x.id === t.id) ? L.map(x => (x.id === t.id ? t : x)) : [...L, t]));
            setEditando(null);
          }}
        />
      </>
    );
  } else {
    pergunta = 'O que você quer resolver agora?';
    sub = 'Escolha quantas quiser. O Homya liga o que ajuda nisso; o resto continua no menu.';
    corpo = (
      <Grupo>
        {metasNaPergunta(sozinho).map(([v, l]) => (
          <Opcao key={v} icone={IC_META[v]} titulo={l} varias sel={metas.includes(v)} aoTocar={() => setMetas(m => (m.includes(v) ? m.filter(x => x !== v) : [...m, v]))} />
        ))}
      </Grupo>
    );
  }

  if (fase === 'perguntas' && caminho)
    rodape = <Botao titulo={ultimo ? (caminho === 'entrar' ? 'Entrar na casa' : sozinho ? 'Começar' : 'Criar casa') : 'Continuar'} onPress={seguir} />;
  if (passo === 'quem' && fase === 'perguntas') rodape = null;

  return (
    <KeyboardAvoidingView behavior="padding" className="flex-1 bg-background">
      <FundoLuz modo={modo} cor={corDaCasa} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, paddingHorizontal: 16, flexGrow: 1 }}>
        <View className="mb-6 min-h-toque flex-row items-center gap-3">
          {topo === 'barra' && caminho ? (
            <>
              <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={voltar} className="min-h-toque min-w-[44px] justify-center">
                <Icone icone={ChevronLeft} tamanho={24} />
              </Pressable>
              <View className="flex-1">
                <Barra pct={(i + 1) / passos.length} rotulo={`Passo ${i + 1} de ${passos.length}`} />
              </View>
              <Texto estilo="detalhe" tom="suave">{`${i + 1} de ${passos.length}`}</Texto>
            </>
          ) : topo === 'logo' ? (
            <View className="mt-14">
              <Simbolo tamanho={56} />
            </View>
          ) : (
            <View className="mt-10" />
          )}
        </View>
        {fase === 'pronto' ? (
          <View className="mb-6 items-center">
            <View style={{ width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: cores['ok-fundo'] }}>
              <CheckSeda tamanho={38} cor={cores.ok} />
            </View>
          </View>
        ) : null}
        <Texto estilo="chamada" accessibilityRole="header" className={topo === 'logo' ? 'mb-2 mt-8' : 'mb-2'}>
          {pergunta}
        </Texto>
        {sub ? (
          <Texto estilo="detalhe" tom="suave" className="mb-6">
            {sub}
          </Texto>
        ) : (
          <View className="mb-6" />
        )}
        {corpo}
        {erro && !erro.campo ? (
          <Texto estilo="detalhe" tom="atrasado" className="mb-3 px-2" accessibilityLiveRegion="polite">
            {erro.msg}
          </Texto>
        ) : null}
        <View className="mt-auto">{rodape}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
