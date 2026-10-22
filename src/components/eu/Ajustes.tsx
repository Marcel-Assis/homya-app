/* Ajustes (SHEETS.prefs do PWA) e Aparência. "O que você usa": desligar uma parte some com ela só para você, em todos os aparelhos;
   o que já existe continua guardado e volta ao ligar. Notificações: a chave deste aparelho (dados/avisos.ts); na web, o site segue com as dele.
   Agenda no celular (SHEETS.agendalink): o link para assinar no Calendário do iPhone e no Google Agenda, numa página da própria janela.
   Compras: compartilhar os preços das notas (set_share_prices), ligado por padrão. */
import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Bell, Calendar, CalendarPlus, ChartColumn, Check, Copy, Pause, Receipt, RefreshCw, Trophy, Wallet } from 'lucide-react-native';

import { Botao, Grupo, Icone, Janela, Linha, LinhaChave, Texto, useAviso } from '@/components/ui';
import { useAvisos } from '@/dados/avisos';
import { linkAgenda, useCompartilharPrecos } from '@/dados/equipe';
import { useHabitos } from '@/dados/habitos';
import { usePerfil } from '@/dados/perfil';
import { pausaDeAgora, PAUSA_MAX } from '@/dados/regras/pontos';
import { curto, hojeStr, somarDias } from '@/lib/datas';
import { useTema, type PrefModo } from '@/tema/TemaProvider';

const MODOS: [PrefModo, string][] = [
  ['auto', 'Automático'],
  ['claro', 'Claro'],
  ['escuro', 'Escuro'],
];

export function JanelaAjustes({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { ocultos, ocultar, pausas } = usePerfil();
  const [pag, setPag] = useState<'ajustes' | 'agenda' | 'pausa'>('ajustes');
  const agora = pausaDeAgora(pausas, hojeStr());
  const on = (k: string) => !ocultos.includes(k);
  const fechar = () => (setPag('ajustes'), aoFechar());
  return (
    <Janela
      aberta={aberta}
      titulo={pag === 'agenda' ? 'Agenda no celular' : pag === 'pausa' ? 'Pausar por uns dias' : 'Ajustes'}
      aoFechar={fechar}
      aoVoltar={pag !== 'ajustes' ? () => setPag('ajustes') : undefined}>
      {pag === 'agenda' ? (
        <Agenda />
      ) : pag === 'pausa' ? (
        <PausarDias aoFim={() => setPag('ajustes')} />
      ) : (
        <>
          <Grupo rotulo="O que você usa" nota="Desligado, some só para você, em todos os aparelhos. O que já existe fica guardado e volta ao ligar.">
            <LinhaChave titulo="Dinheiro" icone={Wallet} ligado={on('bills')} aoMudar={v => ocultar('bills', v)} />
            <LinhaChave titulo="Hábitos" icone={ChartColumn} ligado={on('goals')} aoMudar={v => ocultar('goals', v)} />
            <LinhaChave titulo="Pontos e ranking" icone={Trophy} ligado={on('game')} aoMudar={v => ocultar('game', v)} />
          </Grupo>
          <Grupo nota="Viagem, doença ou uns dias de folga: a sua sequência não quebra e os seus hábitos saem do Hoje até a volta.">
            <Linha titulo="Pausar por uns dias" icone={Pause} valor={agora ? `Até ${curto(agora[1])}` : undefined} aoTocar={() => setPag('pausa')} />
          </Grupo>
          <Notificacoes />
          <Grupo rotulo="Agenda" nota="Os compromissos da casa no Google Agenda ou no Calendário do iPhone.">
            <Linha titulo="Agenda no celular" icone={Calendar} aoTocar={() => setPag('agenda')} />
          </Grupo>
          <Precos />
        </>
      )}
    </Janela>
  );
}

/* Pausar por uns dias (SHEETS.away do PWA, como pausar os anéis do Apple Fitness): de hoje até a data, a sequência fica guardada
   (set_away) e os seus hábitos ativos pausam até lá (voltam sozinhos no dia seguinte). Até 30 dias; "Voltar agora" encerra */
function PausarDias({ aoFim }: { aoFim: () => void }) {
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
function Agenda() {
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
      <View className="mb-4 rounded-lg border border-border bg-card px-4 py-3" accessible accessibilityLabel={url ? `Seu link: ${url}` : 'Preparando o seu link'}>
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

function Notificacoes() {
  const { estado, mudar, abrirAjustesDoCelular } = useAvisos();
  if (estado === 'carregando') return null;
  if (estado === 'indisponivel')
    return (
      <Grupo nota="Neste aparelho os avisos chegam pelo site, no homya.app. No app instalado da loja, eles chegam aqui.">
        <Linha titulo="Notificações" icone={Bell} valor="Pelo site" />
      </Grupo>
    );
  if (estado === 'bloqueado')
    return (
      <Grupo nota="As notificações do Homya estão desligadas nos ajustes do celular. Toque para abrir e ligar.">
        <Linha titulo="Notificações" icone={Bell} valor="Desligadas no celular" aoTocar={abrirAjustesDoCelular} />
      </Grupo>
    );
  return (
    <Grupo nota={NOTA_AVISOS}>
      <LinhaChave titulo="Notificações" icone={Bell} ligado={estado === 'ligado'} aoMudar={mudar} />
    </Grupo>
  );
}

/* Aparência: por enquanto só o tema (Gus 22/10): Automático, Claro ou Escuro, numa lista com o ✓, como nos Ajustes do iPhone.
   A paleta fica no Índigo e as cores para daltonismo desligadas (TemaProvider); voltam quando a escolha for liberada. */
export function JanelaAparencia({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { prefModo, setPrefModo } = useTema();
  return (
    <Janela aberta={aberta} titulo="Aparência" aoFechar={aoFechar}>
      <Grupo rotulo="Tema" nota="Automático segue o celular. Fica só neste aparelho.">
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
    </Janela>
  );
}
