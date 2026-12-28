/* O menu de baixo. Desde 04/12/2026 (Gus, DEC-M-020, Homya Seda) é o MenuVidro: flutuante, de vidro, na ordem
   Casa · Compras · Hoje · Finanças · Pessoal (Gus 14/12/2026, DEC-M-179), com o Hoje no meio num botão redondo que sobe. O resto daqui segue valendo
   (a aba dona da página, as bolinhas de novidade, o toque na aba aberta volta ao alto, Finanças desligado some).
   O + flutuante continua nas abas que ainda estão no Suave; no Hoje e em Finanças (já na Seda) quem cria é o campo da IA no alto.
   Histórico, versão "Brilho" (escolha do Gus, 21/10). Desde 16/11 (Gus): Hoje · Pessoal · Casa · Compras · Finanças,
   como no iFood e no YouTube: o começo na primeira aba (lei de Jakob e efeito de posição serial); a sua foto mora no alto, ao lado do sino (Gus 16/11: as 5 abas com ícone, coesas). Finanças, de ponta a ponta,
   com fundo de vidro e linha fina em cima. Toda aba tem ícone e nome (Nielsen: reconhecer, não lembrar); a aberta ganha
   o ícone cheio com o degradê, o nome em branco e uma linha de degradê embaixo, então não depende só da cor.
   Ao abrir uma aba, o ícone dá um pulinho e a linha de degradê cresce do meio; o + encolhe um pouco ao toque (Movimento).
   O + é um círculo no degradê da marca com o + claro e um brilho embaixo (Gus, 26/10); desde 30/10 flutua à direita, acima do
   menu, como o + do Todoist e do Gmail, e abre o Criar (o campo e todas as opções em grade). Compras tem a aba dela desde 16/11 (antes morava dentro da Casa). */
import { tipoDaAba } from '@/dados/regras/adicionar';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';

import { Armchair, ChartNoAxesGantt, Plus, ShoppingBasket, Sparkles, WalletMinimal, type LucideIcon } from 'lucide-react-native';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';
import { Icone } from '@/components/ui/Icone';
import { useAbrirCriar } from '@/components/CriarJanela';
import { secaoDaAba } from '@/dados/regras/busca';
import { AlvoPasseio, Apertavel, FundoBrilho, MenuVidro, MOV, useBrilho, useMenosMovimento } from '@/components/ui';
import { ALTURA_DO_MENU_COM_FOLGA, MENU_SEDA, TAMANHO_DO_MAIS, type CorSeda } from '@/tema/seda';
import { useBolinhas } from '@/dados/bolinhas';
import { useDados } from '@/dados/dados';
import { useSeda, useTema } from '@/tema/TemaProvider';
import { irAoTopoDaAba, useMaisEscondido, useMenuRecolhido, useSemMais } from '@/components/ui/rolagem';
import { MenuLateral } from '@/components/MenuLateral';
import { useComputador } from '@/tema/largura';
import { useIALiberada } from '@/dados/homya2';
import { pedirFocoNoChat } from '@/dados/focoDoChat';
import { useRouter } from 'expo-router';

/* a altura do menu de vidro mais a folga dele até a borda de baixo */
export const ALTURA_MENU = MENU_SEDA.altura + 8;

/* Gus 13/11: Metas saiu do app e a Rotina ficou no lugar dela; 16/11: a Rotina vira opção do Hoje e Compras ganha a aba dela (a lista que se abre com pressa, no mercado);
   16/11 (Gus): Hoje · Pessoal · Casa · Compras · Finanças, na ordem do uso (Hoje, Pessoal e Casa são as mais abertas) e do seu para o da casa;
   o Seu perfil abre pela foto do alto */
/* Homya Seda (Gus, 04/12): Pessoal · Casa · Hoje · Compras · Finanças, com o Hoje no meio.
   Desde 14/12/2026 (Gus, DEC-M-179): Casa · Compras · Hoje · Finanças · Pessoal. A casa, que é o foco do produto, abre o menu, e o que é
   seu fica todo à direita, embaixo da sua foto do alto */
/* Desde 28/12/2026 (Gus, DEC-M-250): Casa · Compras · Hoje · Finanças · Mya. A Mya entra no lugar da Você, que abre pela sua foto no alto */
const ORDEM = ['casa', 'compras', 'index', 'financas', 'mya'];
/* ícones de traço do Lucide, escolhidos pelo Gus em 04/12/2026 (Homya Seda, prints v17): a pessoa, a poltrona, a órbita do Hoje
   (que gira devagar, ver MenuVidro), a cesta e, desde 06/12/2026 (Gus, com o nome Finanças), as barras subindo */
/* os ícones que o Gus escolheu (não trocar sem o ok dele): a linha do tempo no Hoje, parada (04/12/2026, "H15"), e as barras
   subindo em Finanças (06/12/2026). Os prints da etapa 1 do redesenho usaram a órbita e a pizza só por engano; o Gus pediu os dele
   de volta em 10/12/2026. Em 14/12/2026 (Gus, DEC-M-179) o Pessoal trocou a pessoa pelo broto (a pessoa já é a foto do alto) e Finanças
   trocou as barras pela carteira (as barras liam como gráficos, não como dinheiro). Em 21/12/2026 (Gus, print 2-perfil aprovado) o
   Pessoal virou "você no círculo" (CircleUser): a foto saiu do alto e o seu perfil passou a morar no Pessoal. No mesmo dia (Marcel, DEC-M-221)
   o círculo saiu (UserRound): os outros quatro são objetos soltos, sem moldura, e só o do Pessoal destoava. */
/* Em 28/12/2026 (Gus, DEC-M-250) a Mya entrou no menu com as estrelinhas (Sparkles): a peça Mya inteira não cabe num ícone de traço
   (exceção à DEC-M-069, só aqui). E cada ícone ganhou a cor da área (DEC-M-251): Casa verde, Compras azul, Finanças âmbar, Hoje na cor do
   texto (junta tudo) e a Mya em rosa */
const ICONE: Record<string, LucideIcon> = {
  index: ChartNoAxesGantt,
  mya: Sparkles,
  compras: ShoppingBasket,
  casa: Armchair,
  financas: WalletMinimal,
};
const COR: Record<string, CorSeda> = { casa: 'cat-casa', compras: 'cat-compras', financas: 'alerta', mya: 'anel-rosa' };
/* telas que moram dentro de uma seção do menu */
const DENTRO: Record<string, string> = {
  rotina: 'index',
  pedir: 'index',
  tarefas: 'index',
  historico: 'compras',
  analises: 'financas',
  plano: 'financas',
  carro: 'financas',
};
/* telas de foco, sem o menu (o Modo mercado tem a barra do carrinho no lugar) */
/* o chat da IA também (Gus 10/12/2026: "acho que tá com pouco espaço"): a conversa vai até embaixo, e o Voltar do alto leva de volta */
/* e a página do Plus (Gus 10/12/2026, DEC-M-064): a faixa do presente fica fixa embaixo, no lugar do menu */
const SEM_MENU = new Set(['mercado', 'pedir', 'eu/plus']);
/* telas sem o + flutuante (curadoria 01/11, aprovado pelo Gus): as que já têm o campo de anotar no alto (Compras, outra lista,
   Filmes), para não haver dois "+" na mesma tela, e o Seu perfil com os ajustes, como nos Ajustes do iPhone (lá o + cobria
   botões, como o "Testar 7 dias grátis") */
const SEM_MAIS = new Set([
  /* o + voltou ao Hoje, à Casa, ao Pessoal, às Compras e a Finanças (Gus, 04/12 22:49Z, opção B): sem ele, quem tem a IA ligada
     não tinha como criar à mão, porque o campo do alto vai à IA */
  'pedir',
  'voce',
  'mya',
  'financas/bolsos',
  'compras/lista/[k]',
  'casa/filmes',
  /* os pets (v229): o que se cria ali (pet, cuidado, ração) tem botão na própria página */
  'casa/pets',
  /* varredura (Gus, 04/12): nada a criar na Conectar a sua IA; Anotações e Minhas listas já têm a linha de criar */
  'eu/homya2',
  'notas',
  'eu/listas',
  /* a anotação (Gus 02/11): o + cobria o + do item da lista e o Salvar do fim */
  'nota/[id]',
  'casa/nota/[id]',
  'eu/perfil/index',
  'eu/perfil/titulo',
  'eu/perfil/bordas',
  'eu/plus',
  'eu/ajustes/index',
  'eu/ajustes/avisos',
  'eu/ajustes/pausa',
  'eu/aparencia',
  'eu/mya',
  'eu/personalizar/index',
  'eu/personalizar/[secao]',
  'eu/casas',
  'eu/ajuda',
  'eu/novidades',
  'eu/mensagens',
  /* curadoria de espaço (proposta): páginas de acompanhar não têm o que criar; o + cobria o valor à direita das linhas */
  'casa/pontos',
  /* o modelo de um tipo de dia (Gus 13/11): o + cobria a duração à direita dos blocos; o que se cria ali é o "Adicionar ao dia" */
  'rotina/[tipo]',
  'casa/liga',
  'casa/quem-fez',
  'casa/mural',
  'casa/moradores',
  'compras/mercado-da-casa',
  'compras/ritmo/index',
  'compras/ritmo/[k]',
  /* o produto e uma compra (pente fino de Compras, 13/12/2026): o + cobria o preço à direita das linhas */
  'compras/produto/[k]',
  'compras/compra/[id]',
  /* o cardápio da semana: o que se cria ali (receita, prato) tem botão na própria página */
  'compras/cardapio/index',
  'compras/cardapio/[id]',
  'compras/cardapio/passos/[id]',
  'casa/morador/[id]',
  'financas/gastos',
  'historico',
  'analises',
  'eu/semana',
  'resumo',
  /* páginas de Finanças que só mostram ou fazem uma conta (pente fino de UX, Gus 13/12/2026): o + fica só onde algo se cria */
  'financas/quitei',
  'financas/negociar',
  'financas/imprevisto',
  'financas/checkup',
  'financas/virada',
  'financas/coach',
]);

/* o + flutuante (Gus, 30/10): o mesmo círculo no degradê da marca, com o brilho embaixo, à direita e 16 px acima do menu.
   Na Grafite, sem degradê, fica em preto (branco no escuro) */
/* em Compras, o mesmo círculo vira o carrinho (Gus, 06/12/2026): sempre lá, com o número de itens no balão, na linha do campo
   da IA, e abre o No mercado; o Criar de Compras fica no campo da IA */
// Nas abas da Seda o + segue o botão invertido (cores 'acao'/'acao-texto', nunca a cor da casa);
// o visual antigo (bg-primary e brilho) fica só para as telas que ainda estão no Suave.
/* discreto: nas 5 abas, o + invertido do tamanho TAMANHO_DO_MAIS (era de vidro com contorno até 25/12/2026), no lugar de sempre, embaixo à direita; a Mya fica no alto
   da aba, ao lado do troféu, e o campo dela abaixo do título (Gus 13/12/2026, DEC-M-171) */
function BotaoMais({ onPress, baixo, rotulo = 'Criar', icone = Plus, numero, seda = false, discreto = false }: { onPress: () => void; baixo: number; rotulo?: string; icone?: LucideIcon; numero?: number; seda?: boolean; discreto?: boolean }) {
  const { cores } = useTema();
  const { cores: sc } = useSeda();
  const brilho = useBrilho();
  const de = seda ? undefined : brilho.de;
  const tinta = brilho.tinta;
  const escondido = useMaisEscondido();
  const v = useSharedValue(1);
  useEffect(() => {
    v.value = withTiming(escondido ? 0 : 1, { duration: MOV.normal, easing: MOV.saida });
  }, [escondido, v]);
  const anim = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 24 }, { scale: 0.8 + 0.2 * v.value }] }));
  return (
    <Animated.View pointerEvents={escondido ? 'none' : 'box-none'} style={[{ position: 'absolute', right: 16, bottom: baixo }, anim]}>
      {discreto ? (
        /* o + das abas é o primeiro ponto do passeio do Hoje (ui/Passeio.tsx). Volta a ser o botão invertido (cheio, na cor 'acao',
           com sombra), como era antes da DEC-M-079: o "vidro com contorno" o deixava sem destaque (Gus 25/12/2026, DEC-M-242) */
        <AlvoPasseio nome="plus">
        <Apertavel
          quanto={0.92}
          accessibilityRole="button"
          accessibilityLabel={rotulo}
          onPress={onPress}
          style={{ width: TAMANHO_DO_MAIS, height: TAMANHO_DO_MAIS, borderRadius: TAMANHO_DO_MAIS / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: sc.acao, shadowColor: sc.fundo, shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}>
          <Icone icone={icone} cor="foreground" tamanho={26} corSeda={sc['acao-texto']} />
        </Apertavel>
        </AlvoPasseio>
      ) : (
      <Apertavel
        quanto={0.92}
        accessibilityRole="button"
        accessibilityLabel={rotulo}
        onPress={onPress}
        className={`h-[56px] w-[56px] items-center justify-center overflow-hidden rounded-full${seda ? '' : ' bg-primary'}`}
        style={
          seda
            ? { backgroundColor: sc.acao, shadowColor: sc.fundo, shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } }
            : { shadowColor: cores.primary, shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } }
        }>
        {de ? <FundoBrilho de={de} /> : null}
        <View className="z-10">
          <Icone icone={icone} cor={tinta} tamanho={26} corSeda={seda ? sc['acao-texto'] : undefined} />
        </View>
      </Apertavel>
      )}
      {numero ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', top: -tam(4), right: -tam(4), minWidth: tam(24), height: tam(24), borderRadius: tam(12), paddingHorizontal: tam(6), borderWidth: 2, borderColor: seda ? sc.acao : cores.primary, backgroundColor: seda ? sc.fundo : cores.background, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: cores.foreground, fontSize: tam(13), fontFamily: FONTE.semi, fontVariant: ['tabular-nums'] }}>{numero > 99 ? '99+' : numero}</Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

export function MenuBrilho({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const criar = useAbrirCriar();
  /* Finanças desligado em Ajustes: a aba some */
  const { dados } = useDados();
  const semDinheiro = (dados.perfil.ocultos || []).includes('bills');
  const atual = state.routes[state.index]?.name;
  /* a página dedicada diz a aba dela (a prop aba da Tela); as de antes, a lista DENTRO */
  const dona = (descriptors[state.routes[state.index]?.key]?.options as { aba?: string } | undefined)?.aba ?? DENTRO[atual];
  const novas = useBolinhas(atual);
  /* o chat da IA recolhe o menu ao descer uma conversa longa (Gus 05/12): ele desce e some; volta ao subir */
  const recolhido = useMenuRecolhido();
  const menos = useMenosMovimento();
  const r = useSharedValue(0);
  useEffect(() => {
    r.value = menos ? (recolhido ? 1 : 0) : withTiming(recolhido ? 1 : 0, { duration: MOV.normal, easing: MOV.saida });
  }, [recolhido, menos, r]);
  const descer = useAnimatedStyle(() => ({ opacity: 1 - r.value, transform: [{ translateY: r.value * (ALTURA_MENU + MENU_SEDA.subidaDoHoje + 24) }] }));
  /* o + abre o Criar com os blocos da seção onde a pessoa está primeiro (Gus, 01/11) */
  /* (o carrinho redondo de Compras saiu em 10/12/2026: o "Começar compra" do cartão abre o modo mercado) */
  /* desde 21/12/2026 (DEC-M-217) o + abre direto a janela rápida, no tipo da aba: Finanças em Gasto, Compras em Compra, o resto em Tarefa */
  const mais = { rotulo: 'Adicionar', fn: () => criar(secaoDaAba(dona ?? atual), tipoDaAba(dona ?? atual)), icone: Plus, numero: 0 };
  /* o + no lugar de sempre, logo acima do menu, à direita, em todas as abas; a Mya e o campo dela ficam no alto das
     5 abas (Gus 13/12/2026, DEC-M-171) */
  const baixoDoMais = insets.bottom + ALTURA_DO_MENU_COM_FOLGA;
  /* nas 5 abas o + é o invertido de 52 px (DEC-M-242); nas outras páginas segue redondo e cheio. Uma tela sem o que criar tira o + (tirarOMais,
     em rolagem.ts) */
  const nasAbas = ORDEM.includes(atual);
  const semMais = useSemMais();
  const computador = useComputador();
  const comIA = useIALiberada();
  const router = useRouter();
  /* no computador o menu fica na lateral (src/tema/largura.ts) também no chat e no Plus; só o Modo mercado, de foco, fica sem ele */
  if (computador ? atual === 'mercado' : SEM_MENU.has(atual)) return null;
  const abas = ORDEM.flatMap(nomeRota => {
    if (nomeRota === 'financas' && semDinheiro) return [];
    const rota = state.routes.find(r => r.name === nomeRota);
    if (!rota) return [];
    return [{ id: nomeRota, nome: String(descriptors[rota.key].options.title ?? rota.name), icone: ICONE[nomeRota], cor: COR[nomeRota] }];
  });
  /* a aba acesa: a aberta, ou a dona da página dedicada */
  const ativa = ORDEM.includes(atual) ? atual : (dona ?? atual);
  const tocarAba = (id: string) => {
    const i = state.routes.findIndex(r => r.name === id);
    if (i < 0) return;
    if (state.index !== i) navigateToTab(state.routes[i].key);
    else irAoTopoDaAba();
  };
  if (computador) {
    const secao = dona ?? atual;
    /* o atalho / abre o chat pronto para escrever, como o campo da Mya das abas; sem a Mya liberada, abre o Criar */
    const aoMya = () => (comIA ? (pedirFocoNoChat(), router.push(secao === 'eu' ? { pathname: '/pedir', params: { de: 'eu' } } : '/pedir')) : criar(secaoDaAba(secao)));
    return (
      <MenuLateral
        abas={[...abas.filter(a => a.id === 'index'), ...abas.filter(a => a.id !== 'index')]}
        ativa={ativa}
        novas={novas as ReadonlySet<string>}
        aoTocar={tocarAba}
        aoCriar={mais.fn}
        aoMya={aoMya}
      />
    );
  }
  return (
    <>
      {/* o + redondo voltou às 5 abas (Gus 10/12/2026 10:46Z: "quero o botão de + de volta", abrindo a janela do Criar atual), acima
          do campo da Mya; o + de dentro do campo saiu, para não ter dois */}
      {SEM_MAIS.has(atual) || semMais ? null : nasAbas ? (
        <BotaoMais onPress={mais.fn} rotulo={mais.rotulo} icone={mais.icone} baixo={baixoDoMais} seda discreto />
      ) : (
        <BotaoMais onPress={mais.fn} rotulo={mais.rotulo} icone={mais.icone} numero={mais.numero} baixo={baixoDoMais} />
      )}
      <Animated.View pointerEvents={recolhido ? 'none' : 'box-none'} accessibilityElementsHidden={recolhido} importantForAccessibility={recolhido ? 'no-hide-descendants' : 'auto'} style={[{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 8 }, descer]}>
        <MenuVidro
          abas={abas}
          ativa={ativa}
          novas={novas as ReadonlySet<string>}
          aoTocar={tocarAba}
        />
      </Animated.View>
    </>
  );
}
