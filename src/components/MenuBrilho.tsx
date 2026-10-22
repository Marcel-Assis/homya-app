/* O menu de baixo, versão "Brilho" (escolha do Gus, 21/10): Hoje, Eu, o + no meio, Casa e Dinheiro, de ponta a ponta,
   com fundo de vidro e linha fina em cima. Toda aba tem ícone e nome (Nielsen: reconhecer, não lembrar); a aberta ganha
   o ícone cheio com o degradê, o nome em branco e uma linha de degradê embaixo, então não depende só da cor.
   O + é um círculo simples, sem brilho (Gus, 21/10), e abre o Anotar. Compras mora dentro da Casa: com ela aberta, a Casa fica marcada. */
import { useId } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from 'expo-router/tabs';

import { IconeHomya, type NomeIcone } from '@/components/IconesHomya';
import { useAbrirAnotar } from '@/components/Anotar';
import { FundoBrilho, Texto, useBrilho } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useBolinhas } from '@/dados/bolinhas';
import type { Aba } from '@/dados/regras/bolinhas';
import { useDados } from '@/dados/dados';
import { useTema } from '@/tema/TemaProvider';

export const ALTURA_MENU = 70;

const ORDEM: (string | '+')[] = ['index', 'eu', '+', 'casa', 'dinheiro'];
const ICONE: Record<string, NomeIcone> = { index: 'hoje', eu: 'eu', casa: 'casa', dinheiro: 'dinheiro' };
/* telas que moram dentro de uma seção do menu */
const DENTRO: Record<string, string> = { tarefas: 'index', compras: 'casa', mercado: 'casa', historico: 'casa', analises: 'dinheiro', plano: 'dinheiro', carro: 'dinheiro' };
/* telas de foco, sem o menu (o Modo mercado tem a barra do carrinho no lugar) */
const SEM_MENU = new Set(['mercado']);

function Linha() {
  const { cores } = useTema();
  const id = useId().replace(/:/g, '');
  return (
    <Svg width={22} height={3} style={{ marginTop: 6 }}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={cores['brilho-1']} />
          <Stop offset="1" stopColor={cores['brilho-2']} />
        </LinearGradient>
      </Defs>
      <Rect width={22} height={3} rx={1.5} fill={`url(#${id})`} />
    </Svg>
  );
}

export function MenuBrilho({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { cores } = useTema();
  const brilho = useBrilho();
  const anotar = useAbrirAnotar();
  /* Dinheiro desligado em Ajustes: a aba some */
  const semDinheiro = (useDados().dados.perfil.ocultos || []).includes('bills');
  const atual = state.routes[state.index]?.name;
  const novas = useBolinhas(atual);
  if (SEM_MENU.has(atual)) return null;
  return (
    <View className="absolute bottom-0 left-0 right-0 flex-row items-start border-t border-vidro-borda bg-vidro px-1.5 pt-2" style={{ height: ALTURA_MENU + insets.bottom }}>
      {ORDEM.map(nomeRota => {
        if (nomeRota === '+')
          return (
            <View key="+" className="w-[64px] items-center" style={{ marginTop: -22 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Anotar"
                onPress={anotar}
                className={cn('h-[56px] w-[56px] items-center justify-center overflow-hidden rounded-full active:opacity-80', !brilho.de && 'bg-foreground')}>
                {brilho.de ? <FundoBrilho de={brilho.de} /> : null}
                <View>
                  <IconeHomya nome="mais" cor={cores[brilho.tinta]} tamanho={24} />
                </View>
              </Pressable>
            </View>
          );
        if (nomeRota === 'dinheiro' && semDinheiro) return null;
        const i = state.routes.findIndex(r => r.name === nomeRota);
        const rota = state.routes[i];
        if (!rota) return null;
        const nome = descriptors[rota.key].options.title ?? rota.name;
        const aberta = state.index === i || DENTRO[atual] === nomeRota;
        /* alguém da casa fez algo ali que você não viu (o mesmo que acende o sino) */
        const nova = !aberta && novas.has(nomeRota as Aba);
        return (
          <Pressable
            key={rota.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: aberta }}
            accessibilityLabel={nova ? `${nome} (novidade)` : nome}
            onPress={() => (state.index !== i ? navigateToTab(rota.key) : undefined)}
            className="min-h-toque flex-1 items-center gap-1">
            <View>
              <IconeHomya nome={ICONE[nomeRota]} aberta={aberta} tamanho={24} />
              {nova ? <View className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary" /> : null}
            </View>
            <Texto className={cn('text-micro', aberta ? 'font-semi text-foreground' : 'font-media text-muted-foreground')} numberOfLines={1}>
              {nome}
            </Texto>
            {aberta ? <Linha /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
