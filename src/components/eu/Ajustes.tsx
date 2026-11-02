/* Ajustes (SHEETS.prefs do PWA) e Aparência. "O que você usa": desligar uma parte some com ela só para você, em todos os aparelhos;
   o que já existe continua guardado e volta ao ligar. Notificações: a chave deste aparelho (dados/avisos.ts); na web, o site segue com as dele.
   Agenda no celular (SHEETS.agendalink): o link para assinar no Calendário do iPhone e no Google Agenda, na página Agenda no celular.
   Compras: compartilhar os preços das notas (set_share_prices), ligado por padrão. O que avisar: as categorias, quantos por dia, o
   silêncio, o resumo da manhã e avisar a casa quando você conclui (pushCatsHtml e morningHtml do PWA), na página O que avisar. Cada uma é uma rota em app/(abas)/eu/ajustes. */
import { EscolherPaleta } from '@/components/EscolherPaleta';
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import { Bell, BellRing, Calendar, CalendarPlus, ChartColumn, Check, Copy, Eye, Palette, Pause, Receipt, RefreshCw, Sun, Trash2, Trophy, Wallet } from 'lucide-react-native';

import { Botao, Grupo, Icone, Linha, LinhaChave, Segmentado, Texto, useAviso, Divisoria } from '@/components/ui';
import { useAvisos } from '@/dados/avisos';
import { CATEGORIAS_AVISO, linkAgenda, SILENCIOS, useCompartilharPrecos, usePrefsAvisos } from '@/dados/equipe';
import { useDados } from '@/dados/dados';
import { useHabitos } from '@/dados/habitos';
import { usePerfil } from '@/dados/perfil';
import { pausaDeAgora, PAUSA_MAX } from '@/dados/regras/pontos';
import { curto, hojeStr, somarDias } from '@/lib/datas';
import { useTema, type PrefModo } from '@/tema/TemaProvider';
import { PALETAS } from '@/tema/tokens';
import { useValoresNoWidget } from '@/widgets/preferencia';
import { IconeDoApp } from './IconeDoApp';
import { JanelaExcluir } from './Conta';

const MODOS: [PrefModo, string][] = [
  ['auto', 'Automático'],
  ['claro', 'Claro'],
  ['escuro', 'Escuro'],
];

export function Ajustes() {
  const router = useRouter();
  const { ocultos, ocultar, pausas } = usePerfil();
  const agora = pausaDeAgora(pausas, hojeStr());
  const on = (k: string) => !ocultos.includes(k);
  const [excluir, setExcluir] = useState(false);
  const [valores, setValores] = useValoresNoWidget();
  const { prefModo, paleta } = useTema();
  const nomeDaAparencia = `${PALETAS.find(x => x.id === paleta)?.nome ?? ''} · ${prefModo === 'auto' ? 'Automático' : prefModo === 'claro' ? 'Claro' : 'Escuro'}`;
  return (
    <>
      {/* Gus 01/11: a Aparência mora nos Ajustes (antes era uma linha do Seu perfil) */}
      <Grupo junto>
        <Linha titulo="Aparência" icone={Palette} valor={nomeDaAparencia} aoTocar={() => router.push('/eu/aparencia')} />
      </Grupo>
      <Grupo junto rotulo="O que você usa" nota="Desligado, some só para você, em todos os aparelhos. O que já existe fica guardado e volta ao ligar.">
        <LinhaChave titulo="Dinheiro" icone={Wallet} ligado={on('bills')} aoMudar={v => ocultar('bills', v)} />
        <LinhaChave titulo="Hábitos" icone={ChartColumn} ligado={on('goals')} aoMudar={v => ocultar('goals', v)} />
        <LinhaChave titulo="Pontos e ranking" icone={Trophy} ligado={on('game')} aoMudar={v => ocultar('game', v)} />
      </Grupo>
      <Grupo nota="Viagem, doença ou uns dias de folga: a sua sequência não quebra e os seus hábitos saem do Hoje até a volta.">
        <Linha titulo="Pausar por uns dias" icone={Pause} valor={agora ? `Até ${curto(agora[1])}` : undefined} aoTocar={() => router.push('/eu/ajustes/pausa')} />
      </Grupo>
      <Notificacoes aoAvisos={() => router.push('/eu/ajustes/avisos')} />
      <Grupo rotulo="Agenda" nota="Os compromissos da casa no Google Agenda ou no Calendário do iPhone.">
        <Linha titulo="Agenda no celular" icone={Calendar} aoTocar={() => router.push('/eu/ajustes/agenda')} />
      </Grupo>
      {/* os widgets da tela inicial (só no app da loja): a tela inicial fica à vista, então o valor de Dinheiro vem escondido */}
      {Platform.OS !== 'web' ? (
        <Grupo rotulo="Widgets" nota="Para pôr um widget, toque e segure a tela inicial do celular e procure o Homya. Desligado, o widget Dinheiro mostra R$ ••• no lugar do valor.">
          <LinhaChave titulo="Mostrar valores no widget" icone={Eye} ligado={valores} aoMudar={setValores} />
        </Grupo>
      ) : null}
      <Precos />
      {/* excluir o cadastro: no fim dos Ajustes, longe do menu do perfil (Gus 02/11); as lojas pedem que exista dentro do app */}
      <Grupo>
        <Linha icone={Trash2} titulo="Excluir cadastro" perigo aoTocar={() => setExcluir(true)} />
      </Grupo>
      <JanelaExcluir aberta={excluir} aoFechar={() => setExcluir(false)} />
    </>
  );
}

/* Pausar por uns dias (SHEETS.away do PWA, como pausar os anéis do Apple Fitness): de hoje até a data, a sequência fica guardada
   (set_away) e os seus hábitos ativos pausam até lá (voltam sozinhos no dia seguinte). Até 30 dias; "Voltar agora" encerra */
export function PausarDias({ aoFim }: { aoFim: () => void }) {
  const { pausas, pausarDias } = usePerfil();
  const { ctx, pausar } = useHabitos();
  const aviso = useAviso();
  const hoje = hojeStr(),
    agora = pausaDeAgora(pausas, hoje);
  const meus = (ctx?.habitos || []).filter(g => g.created_by === ctx?.eu);
  const por = (n: number) => {
    const ate = somarDias(hoje, n - 1),
      hs = meus.filter(g => g.status === 'active');
    const volta = [pausarDias(ate), ...hs.map(g => pausar(g, n))];
    aoFim();
    aviso(`Pausado até ${curto(ate)}. A sequência${hs.length ? ' e os seus hábitos ficam guardados' : ' fica guardada'}.`, { desfazer: () => volta.forEach(f => f()) });
  };
  const voltar = () => {
    if (!agora) return;
    meus.filter(g => g.status === 'paused' && (u => u && u[0] === agora[0] && u[1] === agora[1])(g.cfg?.pauses?.at(-1))).forEach(g => pausar(g, null));
    pausarDias(null);
    aoFim();
    aviso('Pausa encerrada: a sequência e os hábitos voltaram');
  };
  if (agora)
    return (
      <View>
        <Texto estilo="detalhe" tom="suave" className="mb-6 px-2">{`Pausado até ${curto(agora[1])}. A sequência e os seus hábitos voltam sozinhos no dia seguinte.`}</Texto>
        <Botao titulo="Voltar agora" onPress={voltar} />
      </View>
    );
  const op = (n: number, t: string) => <Linha key={n} titulo={t} aoTocar={() => por(n)} />;
  return (
    <Grupo rotulo="Por quanto tempo" nota={`De hoje até no máximo ${curto(somarDias(hoje, PAUSA_MAX - 1))}. As tarefas da casa continuam com a casa.`}>
      {op(3, '3 dias')}
      {op(7, '1 semana')}
      {op(14, '2 semanas')}
      {op(PAUSA_MAX, `${PAUSA_MAX} dias`)}
    </Grupo>
  );
}

function Precos() {
  const { on, mudar } = useCompartilharPrecos();
  if (on == null) return null;
  return (
    <Grupo
      rotulo="Compras"
      nota={
        on
          ? 'Ao ler uma nota fiscal, o preço de cada item fica guardado para aquele mercado, sem o seu nome nem o da casa. Assim quem compra na mesma cidade pode comparar preços.'
          : 'Os preços das suas notas ficam só nas compras da casa.'
      }>
      <LinhaChave titulo="Compartilhar os preços das notas" icone={Receipt} ligado={on} aoMudar={mudar} />
    </Grupo>
  );
}

/* o link é pedido ao abrir a página; Trocar o link desliga o antigo (para quando ele foi parar com alguém de fora) */
export function Agenda() {
  const aviso = useAviso();
  const [url, setUrl] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const pegar = async (novo: boolean) => {
    setBuscando(true);
    setErro(null);
    const r = await linkAgenda(novo);
    setBuscando(false);
    if ('erro' in r) return setErro(r.erro);
    setUrl(r.url);
    if (novo) aviso('Link trocado: o antigo parou de funcionar');
  };
  useEffect(() => {
    pegar(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const copiar = async () => {
    if (!url) return;
    await Clipboard.setStringAsync(url);
    aviso('Link copiado. Cole no Google Agenda ou abra no Calendário do iPhone.');
  };
  return (
    <>
      <Texto estilo="detalhe" tom="suave" className="mb-4 px-2">
        Os compromissos, as tarefas com horário e o dia do mercado (da casa e os seus Só eu) aparecem no Google Agenda ou no Calendário do iPhone, e se atualizam sozinhos.
      </Texto>
      <View className="mb-4 rounded-[20px] bg-card px-4 py-3" accessible accessibilityLabel={url ? `Seu link: ${url}` : 'Preparando o seu link'}>
        <Texto estilo="detalhe" tom={erro ? 'atrasado' : url ? 'normal' : 'suave'} selectable numberOfLines={3}>
          {erro ?? url ?? (buscando ? 'Preparando o seu link…' : '')}
        </Texto>
      </View>
      <Grupo nota="No Google Agenda (no computador): Outras agendas › + › Do URL, e cole o link. O iPhone relê de hora em hora; o Google pode levar até um dia.">
        <Linha titulo="Copiar o link" icone={Copy} aoTocar={url ? copiar : undefined} />
        <Linha titulo="Abrir no Calendário" icone={CalendarPlus} aoTocar={url ? () => Linking.openURL(url).catch(copiar) : undefined} />
      </Grupo>
      <Grupo nota="O link é só seu: quem tiver ele vê a agenda da casa. Se ele foi parar com alguém de fora, troque: o antigo para de funcionar.">
        <Linha titulo="Trocar o link" icone={RefreshCw} perigo aoTocar={url && !buscando ? () => pegar(true) : undefined} />
      </Grupo>
    </>
  );
}

/* a mesma regra do site: o que chega, o limite do dia e o silêncio da noite valem para todos os aparelhos */
const NOTA_AVISOS = 'Lembretes, contas que vencem e o que a casa fez. O que chega e o silêncio da noite são os mesmos do site. Desligar vale só para este celular.';

function Notificacoes({ aoAvisos }: { aoAvisos: () => void }) {
  const { estado, mudar, abrirAjustesDoCelular } = useAvisos();
  /* o que avisar vale para a conta (o site e os celulares), então fica à vista mesmo com este aparelho pelo site */
  const oQue = <Linha titulo="O que avisar" icone={BellRing} aoTocar={aoAvisos} />;
  if (estado === 'carregando') return null;
  if (estado === 'indisponivel')
    return (
      <Grupo nota="Neste aparelho os avisos chegam pelo site, no homya.app. No app instalado da loja, eles chegam aqui.">
        <Linha titulo="Notificações" icone={Bell} valor="Pelo site" />
        {oQue}
      </Grupo>
    );
  if (estado === 'bloqueado')
    return (
      <Grupo nota="As notificações do Homya estão desligadas nos ajustes do celular. Toque para abrir e ligar.">
        <Linha titulo="Notificações" icone={Bell} valor="Desligadas no celular" aoTocar={abrirAjustesDoCelular} />
        {oQue}
      </Grupo>
    );
  return (
    <Grupo nota={NOTA_AVISOS}>
      <LinhaChave titulo="Notificações" icone={Bell} ligado={estado === 'ligado'} aoMudar={mudar} />
      {oQue}
    </Grupo>
  );
}

const CAPS: [string, string][] = [
  ['2', 'Poucos'],
  ['4', 'Normal'],
  ['6', 'Mais'],
];

/* O que avisar: as mesmas escolhas do site (get_prefs), para a conta toda */
export function OQueAvisar() {
  const { dados } = useDados();
  const { p, ligada, categoria, limites, manha, concluir } = usePrefsAvisos();
  if (!p) return null;
  const ligadas = CATEGORIAS_AVISO.filter(([k]) => ligada(k));
  return (
    <>
      <Grupo
        rotulo="O que avisar"
        nota={ligadas.length ? ligadas.map(([, l, d]) => `${l}: ${d}.`).join(' ') : 'Só o que é direto para você: tarefa que passaram para você, horário marcado e mural da casa.'}>
        {CATEGORIAS_AVISO.map(([k, l]) => (
          <LinhaChave key={k} titulo={l} ligado={ligada(k)} aoMudar={v => categoria(k, v)} />
        ))}
      </Grupo>
      <Divisoria titulo="Quantos avisos por dia" />
      <View className="mb-6">
        <Segmentado rotulo="Quantos avisos por dia" opcoes={CAPS} valor={String(p.cap)} aoMudar={v => limites(Number(v), p.de, p.ate)} />
      </View>
      <Divisoria titulo="Silêncio" />
      <View className="mb-2">
        <Segmentado
          rotulo="Silêncio"
          opcoes={SILENCIOS.map(([a, b]) => [`${a}-${b}`, `${a}h às ${b}h`] as [string, string])}
          valor={`${p.de}-${p.ate}`}
          aoMudar={v => {
            const [a, b] = v.split('-').map(Number);
            limites(p.cap, a, b);
          }}
        />
      </View>
      <Texto estilo="detalhe" tom="suave" className="mb-6 px-4">
        {`No máximo ${p.cap} por dia e nada das ${p.de}h às ${p.ate}h. Não contam o que é direto para você e os lembretes que você mesmo ligou (água, pomodoro).`}
      </Texto>
      <Grupo
        rotulo="Resumo da manhã"
        nota={p.manha ? `Um aviso por dia, às ${p.ate}h30, com o que tem para hoje. Sem nada para o dia, não avisa.` : 'Um aviso por dia de manhã, com as tarefas, as contas que vencem e o mercado.'}>
        <LinhaChave titulo="Resumo da manhã" icone={Sun} ligado={p.manha} aoMudar={manha} />
      </Grupo>
      {dados.membros.length > 1 ? (
        <Grupo
          rotulo="A casa"
          nota={p.notifyDone ? 'Quem mora com você recebe um resumo do que você concluiu no celular. O desafio cumprido avisa na hora.' : 'Suas conclusões aparecem só no app (no sino), sem notificação no celular dos outros.'}>
          <LinhaChave titulo="Avisar quando eu concluir uma tarefa" ligado={p.notifyDone} aoMudar={concluir} />
        </Grupo>
      ) : null}
    </>
  );
}

/* Aparência: o tema (Gus 22/10): Automático, Claro ou Escuro, numa lista com o ✓, como nos Ajustes do iPhone, e o ícone do app
   (IconeDoApp, Gus 26/10), com a cor de destaque no meio (EscolherPaleta: Índigo, Verde ou Rosa). Um tema só (Gus 01/11): Pôr do sol e Noite calma saíram. As cores para daltonismo seguem desligadas (TemaProvider). */
export function Aparencia() {
  const { prefModo, setPrefModo } = useTema();
  return (
    <>
      <Grupo junto rotulo="Tema" nota="Automático segue o celular. Fica só neste aparelho.">
        {MODOS.map(([id, nome]) => (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ checked: prefModo === id }}
            accessibilityLabel={nome}
            onPress={() => setPrefModo(id)}
            className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:bg-accent">
            <Texto className="flex-1">{nome}</Texto>
            {prefModo === id ? <Icone icone={Check} cor="destaque" /> : null}
          </Pressable>
        ))}
      </Grupo>
      <Grupo rotulo="Cor de destaque" nota="Muda os botões, os ícones, os gráficos e o brilho do alto. Fica só neste aparelho.">
        <EscolherPaleta />
      </Grupo>
      <IconeDoApp />
    </>
  );
}
