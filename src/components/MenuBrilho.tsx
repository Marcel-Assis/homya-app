/* O menu de baixo, versão "Brilho" (escolha do Gus, 21/10). Desde 16/11 (Gus, opção A da proposta de menus): Hoje · Compras · Dinheiro · Casa · Você,
   como no iFood, no Instagram e no YouTube: o começo na primeira aba e você na última, com a sua foto (lei de Jakob e efeito de posição serial). Dinheiro, de ponta a ponta,
   com fundo de vidro e linha fina em cima. Toda aba tem ícone e nome (Nielsen: reconhecer, não lembrar); a aberta ganha
   o ícone cheio com o degradê, o nome em branco e uma linha de degradê embaixo, então não depende só da cor.
   Ao abrir uma aba, o ícone dá um pulinho e a linha de degradê cresce do meio; o + encolhe um pouco ao toque (Movimento).
   O + é um círculo no degradê da marca com o + claro e um brilho embaixo (Gus, 26/10); desde 30/10 flutua à direita, acima do
   menu, como o + do Todoist e do Gmail, e abre o Criar (o campo e todas as opções em grade). Compras tem a aba dela desde 16/11 (antes morava dentro da Casa). */
import { useEffect, useRef, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';

import { CalendarDays, House, ShoppingCart, Plus, User, Wallet, type LucideIcon } from 'lucide-react-native';
import { Icone } from '@/components/ui/Icone';
import { useAbrirAnotar } from '@/components/Anotar';
import { Avatar } from '@/components/Avatar';
import { usePerfil } from '@/dados/perfil';
import { useSessao } from '@/dados/sessao';
import { secaoDaAba } from '@/dados/regras/busca';
import { Apertavel, FundoBrilho, MOV, Texto, useBrilho } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useBolinhas } from '@/dados/bolinhas';
import type { Aba } from '@/dados/regras/bolinhas';
import { useDados } from '@/dados/dados';
import { useTema } from '@/tema/TemaProvider';
import { irAoTopoDaAba, useMaisEscondido } from '@/components/ui/rolagem';

export const ALTURA_MENU = 70;

/* Gus 13/11: Metas saiu do app e a Rotina ficou no lugar dela; 16/11: a Rotina vira opção do Hoje e Compras ganha a aba dela (a lista que se abre com pressa, no mercado);
   16/11 (proposta de menus, opção A): o Hoje na primeira aba, Compras e Dinheiro perto do polegar e Você (Pessoal e Seu perfil juntos) na última */
const ORDEM = ['index', 'compras', 'dinheiro', 'casa', 'eu'];
/* ícones de traço do Lucide (Gus, 12/11: o visual da Rotina flexível no app todo, no lugar dos cheios do H): a aba aberta na cor de destaque */
const ICONE: Record<string, LucideIcon> = {
  index: CalendarDays,
  eu: User,
  compras: ShoppingCart,
  casa: House,
  dinheiro: Wallet,
};
/* telas que moram dentro de uma seção do menu */
const DENTRO: Record<string, string> = {
  rotina: 'index',
  tarefas: 'index',
  voce: 'eu',
  historico: 'compras',
  analises: 'dinheiro',
  plano: 'dinheiro',
  carro: 'dinheiro',
};
/* telas de foco, sem o menu (o Modo mercado tem a barra do carrinho no lugar) */
const SEM_MENU = new Set(['mercado']);
/* telas sem o + flutuante (curadoria 01/11, aprovado pelo Gus): as que já têm o campo de anotar no alto (Compras, outra lista,
   Filmes), para não haver dois "+" na mesma tela, e o Seu perfil com os ajustes, como nos Ajustes do iPhone (lá o + cobria
   botões, como o "Testar 7 dias grátis") */
const SEM_MAIS = new Set([
  'compras',
  'dinheiro/bolsos',
  'compras/lista/[k]',
  'casa/filmes',
  /* a anotação (Gus 02/11): o + cobria o + do item da lista e o Salvar do fim */
  'nota/[id]',
  'casa/nota/[id]',
  'eu/perfil/index',
  'eu/perfil/titulo',
  'eu/perfil/bordas',
  'eu/plus',
  'eu/recompensas',
  'eu/moedas',
  'eu/beneficios',
  'eu/ajustes/index',
  'eu/ajustes/avisos',
  'eu/ajustes/pausa',
  'eu/aparencia',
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
  'casa/atividade',
  'casa/morador/[id]',
  'hoje/editar',
  'dinheiro/gastos',
  'historico',
  'analises',
  'eu/semana',
]);

/* o pulinho do ícone quando a aba abre (só na troca; ao abrir o app, fica parado) */
function Pulo({ aberta, children }: { aberta: boolean; children: ReactNode }) {
  const e = useSharedValue(1);
  const antes = useRef(aberta);
  useEffect(() => {
    if (aberta && !antes.current) e.value = withSequence(withTiming(0.84, { duration: 90 }), withSpring(1, MOV.pulo));
    antes.current = aberta;
  }, [aberta, e]);
  const estilo = useAnimatedStyle(() => ({ transform: [{ scale: e.value }] }));
  return <Animated.View style={estilo}>{children}</Animated.View>;
}

/* o + flutuante (Gus, 30/10): o mesmo círculo no degradê da marca, com o brilho embaixo, à direita e 16 px acima do menu.
   Na Grafite, sem degradê, fica em preto (branco no escuro) */
function BotaoMais({ onPress, baixo, rotulo = 'Criar' }: { onPress: () => void; baixo: number; rotulo?: string }) {
  const { cores } = useTema();
  const { de, tinta } = useBrilho();
  const escondido = useMaisEscondido();
  const v = useSharedValue(1);
  useEffect(() => {
    v.value = withTiming(escondido ? 0 : 1, { duration: MOV.normal, easing: MOV.saida });
  }, [escondido, v]);
  const anim = useAnimatedStyle(() => ({ opacity: v.value, transform: [{ translateY: (1 - v.value) * 24 }, { scale: 0.8 + 0.2 * v.value }] }));
  return (
    <Animated.View pointerEvents={escondido ? 'none' : 'box-none'} style={[{ position: 'absolute', right: 16, bottom: baixo }, anim]}>
      <Apertavel
        quanto={0.92}
        accessibilityRole="button"
        accessibilityLabel={rotulo}
        onPress={onPress}
        className="h-[56px] w-[56px] items-center justify-center overflow-hidden rounded-full bg-primary"
        style={
          true
            ? {
                shadowColor: cores.primary,
                shadowOpacity: 0.35,
                shadowRadius: 14,
                shadowOffset: { width: 0, height: 6 },
              }
            : undefined
        }>
        {de ? <FundoBrilho de={de} /> : null}
        <View className="z-10">
          <Icone icone={Plus} cor={tinta} tamanho={26} />
        </View>
      </Apertavel>
    </Animated.View>
  );
}

/* a aba Você é a sua foto (Gus 16/11), como no Instagram e no YouTube: aberta, ganha o anel na cor de destaque; sem foto, a letra ou o emoji */
function FotoDoMenu({ aberta }: { aberta: boolean }) {
  const { casa } = useSessao();
  const { ctx } = usePerfil();
  const eu = ctx?.membros.find(m => m.user_id === ctx.eu);
  return (
    <View className={cn('h-[26px] w-[26px] items-center justify-center rounded-full border-2', aberta ? 'border-destaque' : 'border-transparent')}>
      <Avatar nome={casa?.display_name ?? 'Você'} tamanho={20} foto={eu?.photo} emoji={eu?.avatar} />
    </View>
  );
}

export function MenuBrilho({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const anotar = useAbrirAnotar();
  /* Dinheiro desligado em Ajustes: a aba some */
  const semDinheiro = (useDados().dados.perfil.ocultos || []).includes('bills');
  const atual = state.routes[state.index]?.name;
  /* a página dedicada diz a aba dela (a prop aba da Tela); as de antes, a lista DENTRO */
  const dona = (descriptors[state.routes[state.index]?.key]?.options as { aba?: string } | undefined)?.aba ?? DENTRO[atual] ?? (atual?.startsWith('eu/') ? 'eu' : undefined);
  const novas = useBolinhas(atual);
  /* o + abre o Criar com os blocos da seção onde a pessoa está primeiro (Gus, 01/11) */
  const mais = { rotulo: 'Criar', fn: () => anotar(undefined, secaoDaAba(dona ?? (atual === 'index' ? 'index' : atual))) };
  if (SEM_MENU.has(atual)) return null;
  return (
    <>
      {SEM_MAIS.has(atual) ? null : <BotaoMais onPress={mais.fn} rotulo={mais.rotulo} baixo={ALTURA_MENU + insets.bottom + 16} />}
      <View
        className="absolute bottom-0 left-0 right-0 flex-row items-start border-t border-border bg-background px-1.5 pt-2"
        style={{ height: ALTURA_MENU + insets.bottom }}>
        {ORDEM.map(nomeRota => {
          if (nomeRota === 'dinheiro' && semDinheiro) return null;
          const i = state.routes.findIndex(r => r.name === nomeRota);
          const rota = state.routes[i];
          if (!rota) return null;
          const nome = descriptors[rota.key].options.title ?? rota.name;
          const aberta = state.index === i || dona === nomeRota;
          /* alguém da casa fez algo ali que você não viu (o mesmo que acende o sino) */
          const nova = !aberta && novas.has(nomeRota as Aba);
          return (
            <Pressable
              key={rota.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: aberta }}
              accessibilityLabel={nova ? `${nome} (novidade)` : nome}
              onPress={() => (state.index !== i ? navigateToTab(rota.key) : irAoTopoDaAba())}
              className="min-h-toque flex-1 items-center gap-1">
              <Pulo aberta={aberta}>
                {nomeRota === 'eu' ? <FotoDoMenu aberta={aberta} /> : <Icone icone={ICONE[nomeRota]} cor={aberta ? 'destaque' : 'muted-foreground'} tamanho={24} />}
                {nova ? <View className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary" /> : null}
              </Pulo>
              <Texto className={cn('text-micro', aberta ? 'font-semi text-destaque' : 'font-media text-muted-foreground')} numberOfLines={1}>
                {nome}
              </Texto>
              {null}
            </Pressable>
          );
        })}
      </View>
    </>
  );
}
