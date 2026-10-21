/* Ajustes (SHEETS.prefs do PWA) e Aparência. "O que você usa": desligar uma parte some com ela só para você, em todos os aparelhos;
   o que já existe continua guardado e volta ao ligar. Notificações: a chave deste aparelho (dados/avisos.ts); na web, o site segue com as dele.
   Agenda no celular (SHEETS.agendalink): o link para assinar no Calendário do iPhone e no Google Agenda, numa página da própria janela.
   Compras: compartilhar os preços das notas (set_share_prices), ligado por padrão. */
import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Bell, Calendar, CalendarPlus, ChartColumn, Check, Copy, Moon, Receipt, RefreshCw, Trophy, Wallet } from 'lucide-react-native';

import { EscolherPaleta } from '@/components/EscolherPaleta';
import { Grupo, Icone, Janela, Linha, LinhaChave, Segmentado, Texto, useAviso } from '@/components/ui';
import { useAvisos } from '@/dados/avisos';
import { linkAgenda, useCompartilharPrecos } from '@/dados/equipe';
import { usePerfil } from '@/dados/perfil';
import { useTema, type PrefModo } from '@/tema/TemaProvider';
import { DALTONISMO } from '@/tema/tokens';

const MODOS: [PrefModo, string][] = [
  ['auto', 'Automático'],
  ['claro', 'Claro'],
  ['escuro', 'Escuro'],
];

export function JanelaAjustes({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { ocultos, ocultar } = usePerfil();
  const [pag, setPag] = useState<'ajustes' | 'agenda'>('ajustes');
  const on = (k: string) => !ocultos.includes(k);
  const fechar = () => (setPag('ajustes'), aoFechar());
  return (
    <Janela aberta={aberta} titulo={pag === 'agenda' ? 'Agenda no celular' : 'Ajustes'} aoFechar={fechar} aoVoltar={pag === 'agenda' ? () => setPag('ajustes') : undefined}>
      {pag === 'agenda' ? (
        <Agenda />
      ) : (
        <>
          <Grupo rotulo="O que você usa" nota="Desligado, some só para você, em todos os aparelhos. O que já existe fica guardado e volta ao ligar.">
            <LinhaChave titulo="Dinheiro" icone={Wallet} ligado={on('bills')} aoMudar={v => ocultar('bills', v)} />
            <LinhaChave titulo="Hábitos" icone={ChartColumn} ligado={on('goals')} aoMudar={v => ocultar('goals', v)} />
            <LinhaChave titulo="Pontos e ranking" icone={Trophy} ligado={on('game')} aoMudar={v => ocultar('game', v)} />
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
        Os compromissos, as tarefas com horário e o dia do mercado (da casa e os seus Só eu) aparecem no Google Agenda ou no Calendário do
        iPhone, e se atualizam sozinhos.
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

function Exemplo({ titulo, estado, tom }: { titulo: string; estado: string; tom: 'feito' | 'atencao' | 'atrasado' }) {
  return (
    <View className="min-h-toque flex-row items-center gap-3 px-4 py-3">
      <Texto className="flex-1" numberOfLines={1}>
        {titulo}
      </Texto>
      <Texto estilo="detalhe" tom={tom}>
        {estado}
      </Texto>
    </View>
  );
}

export function JanelaAparencia({ aberta, aoFechar }: { aberta: boolean; aoFechar: () => void }) {
  const { prefModo, setPrefModo, cvd, setCvd } = useTema();
  return (
    <Janela aberta={aberta} titulo="Aparência" aoFechar={aoFechar}>
      <Grupo nota="O tema, a cor e as cores para daltonismo ficam só neste aparelho.">
        <View className="gap-3 px-4 py-3">
          <View className="flex-row items-center gap-3">
            <Icone icone={Moon} cor="muted-foreground" tamanho={18} />
            <Texto>Tema</Texto>
          </View>
          <Segmentado rotulo="Tema" opcoes={MODOS} valor={prefModo} aoMudar={setPrefModo} />
        </View>
        <EscolherPaleta />
      </Grupo>
      <Grupo rotulo="Cores para daltonismo" nota="Muda só as cores de feito, atenção e atrasado. A palavra continua junto.">
        {DALTONISMO.map(d => (
          <Pressable
            key={d.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: cvd === d.id }}
            accessibilityLabel={`${d.nome}. ${d.nota}`}
            onPress={() => setCvd(d.id)}
            className="min-h-toque flex-row items-center gap-3 px-4 py-3 active:bg-accent">
            <View className="flex-1">
              <Texto numberOfLines={2}>{d.nome}</Texto>
              <Texto estilo="detalhe" tom="suave">
                {d.nota}
              </Texto>
            </View>
            {cvd === d.id ? <Icone icone={Check} cor="destaque" /> : null}
          </Pressable>
        ))}
      </Grupo>
      {/* como fica: os três estados nas cores escolhidas, com a palavra junto, como nas listas */}
      <Grupo rotulo="Como fica">
        <Exemplo titulo="Pagar a luz" estado="Feito" tom="feito" />
        <Exemplo titulo="Comprar pão" estado="Vence hoje" tom="atencao" />
        <Exemplo titulo="Lavar o banheiro" estado="Venceu ontem" tom="atrasado" />
      </Grupo>
    </Janela>
  );
}
