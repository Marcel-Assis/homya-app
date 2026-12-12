/* Ligar as notificações à vista (Gus, 12/11): muita gente ficou com os avisos desligados sem saber (antes da correção eles não
   chegavam, e o PWA não tinha a chave). Um aviso no alto do Hoje e do Seu perfil, com a mesma pílula do aviso de instalar:
   - desligado: "Ligar", um toque que pede a permissão do celular ou do navegador e liga;
   - bloqueado: o toque mostra onde liberar (no app das lojas, abre os ajustes do celular direto);
   - iPhone no Safari (só no Seu perfil): os passos para pôr o Homya na Tela de Início, onde o iPhone deixa avisar.
   As regras em src/dados/regras/avisos.ts (pedidoDeAvisos). No Hoje, o X esconde por 14 dias, neste aparelho. */
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BellRing, ChevronRight, X } from 'lucide-react-native';

import { useAvisos } from '@/dados/avisos';
import { lerAparelho } from '@/dados/instalar';
import { cedoParaPedir, pedidoDeAvisos } from '@/dados/regras/avisos';
import { avisosJaPedidos } from '@/dados/pedirAvisos';
import { useSessao } from '@/dados/sessao';
import { gravar, ler } from '@/lib/guardado';
import { Botao, BotaoPilula, CaixaDoIcone, CartaoVidro, Grupo, Icone, IconeTile, Janela, LinhaSeda, Texto, useAviso } from '@/components/ui';
import { JanelaInstalar } from './Instalar';

const kDispensa = 'homya-avisos-pedir-dispensa';

/* o que o aviso pede, para quem decide mostrar outro no lugar (o de instalar, no Hoje) */
export function usePedidoDeAvisos(lugar: 'hoje' | 'perfil') {
  const avisos = useAvisos();
  const [dispensado, setDispensado] = useState<number | null | undefined>(undefined);
  const { sessao } = useSessao();
  const [jaPedido, setJaPedido] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    void ler<number | null>(kDispensa, null).then(setDispensado);
    void avisosJaPedidos().then(setJaPedido);
  }, []);
  /* enquanto lê o X guardado, nada (para o aviso não piscar) */
  const cedo = jaPedido === undefined || cedoParaPedir(sessao?.user.created_at, jaPedido, Date.now());
  const pedido = dispensado === undefined ? null : pedidoDeAvisos({ estado: avisos.estado, escolheuDesligar: avisos.escolheuDesligar, lugar, dispensado, agora: Date.now(), cedo });
  const agoraNao = () => {
    const t = Date.now();
    setDispensado(t);
    gravar(kDispensa, t);
  };
  return { pedido, avisos, agoraNao };
}

const TEXTOS = {
  ligar: { titulo: 'Ligue as notificações', detalhe: 'Lembretes e contas' },
  liberar: { titulo: 'Notificações bloqueadas', detalhe: 'Veja como liberar' },
  instalar: { titulo: 'Ligue as notificações', detalhe: 'No iPhone, pela Tela de Início' },
} as const;

/* seda: dentro da janela Avisos do sino (redesenho de 10/12/2026: o aviso saiu do meio do Hoje e virou o ponto no sino) */
export function AvisoLigarNotificacoes({ lugar, p, seda }: { lugar: 'hoje' | 'perfil'; p?: ReturnType<typeof usePedidoDeAvisos>; seda?: boolean }) {
  const proprio = usePedidoDeAvisos(lugar);
  const { pedido, avisos, agoraNao } = p ?? proprio;
  const aviso = useAviso();
  const [janela, setJanela] = useState<'' | 'liberar' | 'instalar'>('');
  const [ligando, setLigando] = useState(false);
  const caso = pedido;
  const t = TEXTOS[caso ?? 'ligar'];
  const ligar = async () => {
    setLigando(true);
    const e = await avisos.mudar(true);
    setLigando(false);
    if (e === 'ligado') aviso('Notificações ligadas');
    else if (e === 'bloqueado') aviso('O celular bloqueou as notificações. Toque de novo para ver como liberar');
  };
  const tocar = () => {
    if (caso === 'ligar') return void ligar();
    if (caso === 'liberar' && !avisos.naWeb) return avisos.abrirAjustesDoCelular();
    setJanela(caso === 'instalar' ? 'instalar' : 'liberar');
  };
  if (seda)
    return pedido ? (
      <>
        <CartaoVidro>
          <LinhaSeda
            icone={BellRing}
            titulo={t.titulo}
            detalhe={t.detalhe}
            aoTocar={caso === 'ligar' ? undefined : tocar}
            fim={caso === 'ligar' ? <BotaoPilula titulo={ligando ? 'Ligando…' : 'Ligar'} principal aoTocar={() => void ligar()} rotulo="Ligar as notificações" /> : undefined}
          />
        </CartaoVidro>
        <JanelasDosAvisos janela={janela} aoFechar={() => setJanela('')} />
      </>
    ) : null;
  return (
    <>
      {pedido ? (
        <View className={`${lugar === 'hoje' ? '' : 'mb-6 '}flex-row items-center overflow-hidden rounded-[20px] bg-card`}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t.titulo}. ${t.detalhe}`}
            onPress={tocar}
            disabled={ligando}
            className="min-h-toque flex-1 flex-row items-center gap-3 py-3 pl-4 pr-3 active:bg-accent">
            <IconeTile icone={BellRing} />
            <View className="flex-1">
              <Texto numberOfLines={2}>{t.titulo}</Texto>
              <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
                {t.detalhe}
              </Texto>
            </View>
            {caso === 'ligar' ? null : <Icone icone={ChevronRight} cor="muted-foreground" tamanho={18} />}
          </Pressable>
          {/* "Ligar" fora da linha tocável: um botão dentro do outro, na web, ligaria duas vezes */}
          {caso === 'ligar' ? (
            <Botao titulo="Ligar" pequeno enviando={ligando} onPress={() => void ligar()} accessibilityLabel="Ligar as notificações" className={lugar === 'hoje' ? '' : 'mr-3'} />
          ) : null}
          {lugar === 'hoje' ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Agora não" onPress={agoraNao} hitSlop={4} className="min-h-toque min-w-toque items-center justify-center pr-2">
              <Icone icone={X} cor="muted-foreground" tamanho={18} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
      <JanelasDosAvisos janela={janela} aoFechar={() => setJanela('')} />
    </>
  );
}

function JanelasDosAvisos({ janela, aoFechar }: { janela: '' | 'liberar' | 'instalar'; aoFechar: () => void }) {
  const ap = lerAparelho();
  return (
    <>
      <JanelaInstalar aberta={janela === 'instalar'} aoFechar={aoFechar} antigo={false} plataforma="iphone" />
      <JanelaLiberar aberta={janela === 'liberar'} aoFechar={aoFechar} plataforma={ap.plataforma} instalado={ap.instalado} />
    </>
  );
}

type Passo = { t: string; d?: string };

/* onde o navegador (ou o celular, com o Homya na tela inicial) guarda a permissão negada */
export function passosParaLiberar(plataforma: 'iphone' | 'android' | 'outro', instalado: boolean): Passo[] {
  if (plataforma === 'iphone')
    return [
      { t: 'Abra os Ajustes do iPhone', d: 'O app cinza da engrenagem.' },
      { t: 'Toque em Notificações e em Homya', d: 'Ele aparece na lista de apps.' },
      { t: 'Ligue Permitir Notificações', d: 'Volte ao Homya: o aviso some sozinho.' },
    ];
  if (plataforma === 'android' && instalado)
    return [
      { t: 'Toque e segure o ícone do Homya', d: 'Na tela inicial do celular.' },
      { t: 'Toque em Informações do app e em Notificações', d: 'Em alguns celulares, o ⓘ.' },
      { t: 'Ligue as notificações', d: 'Volte ao Homya: o aviso some sozinho.' },
    ];
  return [
    { t: 'Toque no ícone ao lado do endereço', d: 'O cadeado ou as duas barrinhas, à esquerda de homya.app.' },
    { t: 'Toque em Permissões ou Configurações do site', d: 'No computador, a lista abre ali mesmo.' },
    { t: 'Em Notificações, escolha Permitir', d: 'Recarregue a página: o aviso some sozinho.' },
  ];
}

function JanelaLiberar({ aberta, aoFechar, plataforma, instalado }: { aberta: boolean; aoFechar: () => void; plataforma: 'iphone' | 'android' | 'outro'; instalado: boolean }) {
  const passos = passosParaLiberar(plataforma, instalado);
  return (
    <Janela aberta={aberta} titulo="Liberar as notificações" aoFechar={aoFechar}>
      <Texto tom="suave" className="mb-6">
        As notificações do Homya foram bloqueadas neste aparelho, e só os ajustes liberam. Em três toques:
      </Texto>
      <Grupo junto>
        {passos.map((p, i) => (
          <View key={p.t} className="min-h-toque flex-row items-center gap-3 px-4 py-3">
            <CaixaDoIcone>
              <View className="h-8 w-8 items-center justify-center rounded-full bg-secondary">
                <Texto estilo="botao" tom="destaque">
                  {i + 1}
                </Texto>
              </View>
            </CaixaDoIcone>
            <View className="flex-1">
              <Texto>{p.t}</Texto>
              {p.d ? (
                <Texto estilo="detalhe" tom="suave">
                  {p.d}
                </Texto>
              ) : null}
            </View>
          </View>
        ))}
      </Grupo>
      <Botao titulo="Entendi" onPress={aoFechar} />
    </Janela>
  );
}
