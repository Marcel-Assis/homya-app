/* O fundo de degradê do botão principal e do + do menu (opção B do Gus, 22/10): o degradê da marca da paleta escolhida,
   por baixo do conteúdo. No Grafite não há degradê: o botão fica em preto (branco no escuro). */
import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useTema } from '@/tema/TemaProvider';
import { BRILHO_DO_BOTAO, coresDe, temaCorDe, type Cor } from '@/tema/tokens';

/* a tinta do texto e do ícone por cima do botão principal */
export function useBrilho(): { de: [string, string] | null; tinta: Cor } {
  const { cores, paleta, temaCor } = useTema();
  const b = BRILHO_DO_BOTAO[paleta];
  /* fora do Homya, a tinta é a do tema de cor (no Pôr do sol, o texto preto passa no contraste sobre o laranja) */
  if (!b) return { de: null, tinta: 'primary-foreground' };
  return { de: [cores[b.de[0]], cores[b.de[1]]], tinta: temaCor === 'homya' ? b.tinta : temaCorDe(temaCor).tinta };
}

export function FundoBrilho({ de, reto }: { de: [string, string]; reto?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <View pointerEvents="none" className="absolute inset-0">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2={reto ? '0' : '0.3'}>
            <Stop offset="0" stopColor={de[0]} />
            <Stop offset="1" stopColor={de[1]} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/* a linha de degradê no alto de uma caixa, como nos cartões de número do brand book (Bloco, cartões do Eu) */
export function FioDoAlto({ de, quente }: { de?: [string, string]; quente?: boolean }) {
  /* Suave (Gus, 01/11): sem o fio colorido no alto das caixas */
  if (SUAVE) return null;
  return <FioDoAltoTicto de={de} quente={quente} />;
}
const SUAVE = true;
function FioDoAltoTicto({ de, quente }: { de?: [string, string]; quente?: boolean }) {
  const { cores } = useTema();
  /* frio: índigo → magenta; quente: magenta → laranja (o de dinheiro que pede atenção, pontos e prêmio) */
  const cs = de ?? (quente ? [cores['brilho-2'], cores['brilho-4']] : [cores['brilho-1'], cores['brilho-2']]);
  return (
    <View pointerEvents="none" className="absolute left-0 right-0 top-0 h-[3px]">
      <FundoBrilho de={cs} reto />
    </View>
  );
}

/* o degradê só no desenho do + (Gus 22/10): o círculo fica em preto (branco no escuro) e o + no frio (índigo → magenta) nos
   dois temas, como o ícone da aba aberta. Sobre o preto, o índigo é o mais claro do tema escuro, para ter contraste.
   Na Grafite não há degradê: o + fica na cor do fundo. */
export function useDegradeDoMais(): [string, string] | null {
  const { cores, modo, paleta, temaCor } = useTema();
  if (!BRILHO_DO_BOTAO[paleta]) return null;
  return [modo === 'escuro' ? cores['brilho-1'] : coresDe('escuro', paleta, 'off', temaCor)['grafico-1'], cores['brilho-2']];
}
