/* O elo de uma liga: desde 11/12/2026 (DEC-M-084) o elo de vidro da Seda (EloDeVidro, abaixo); os louros seguem só em NaCoroa.
   Antes (Gus, 01/11): o cristal facetado na cor do nome da liga, dentro de uma coroa de louros que enche a cada liga.
   A coroa inteira fica num tom claro da cor; as folhas ganham a cor de baixo até o alto conforme a liga sobe, e na Lenda ela fecha.
   Sem número e sem degradê: as facetas são a mesma cor com branco ou preto por cima. Bem pequeno (menos de 24 px), só o cristal.
   A bloqueada fica cinza, com o cadeado; a conquistada ganha o visto no canto. */
import type { ReactElement } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path, Polygon } from 'react-native-svg';
import { Check, Lock } from 'lucide-react-native';

import { Icone } from '@/components/ui';
import { corDaLiga, LIGA_TOPO } from '@/dados/regras/ligas';
import { useTema } from '@/tema/TemaProvider';

export { corDaLiga };


/* o elo de vidro (Gus 11/12/2026, opção B dos elos na Seda, DEC-M-084): o mesmo cristal alto para todas as ligas, com mais facetas a
   cada 2 ligas; a cor e o brilho dizem o nível, com 1 a 3 brilhos de 4 pontas (a estrela da Mya). Desenhado em 200 e reduzido a 48 */
const CORPO = '100,16 158,52 158,148 100,184 42,148 42,52';
const FACETAS = [
  '',
  'M100 16V184',
  'M100 16V184M42 52L100 88L158 52',
  'M100 16V184M42 52L100 88L158 52M42 148L100 112L158 148',
  'M100 16V184M42 52L100 88L158 52M42 148L100 112L158 148M42 100H158',
];
const brilho = (x: number, y: number, r: number) =>
  `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;
function EloDeVidro({ liga, cor, branco }: { liga: number; cor: string; branco: string }) {
  const lv = Math.max(0, Math.min(LIGA_TOPO, liga)) / LIGA_TOPO;
  const n = liga < 3 ? 1 : liga < 6 ? 2 : 3;
  return (
    <G transform="scale(0.24)">
      <Circle cx={100} cy={100} r={98} fill={cor} fillOpacity={0.08 + lv * 0.22} />
      <Polygon points={CORPO} fill={cor} fillOpacity={0.35 + lv * 0.35} />
      <Polygon points="100,16 158,52 100,88 42,52" fill={branco} fillOpacity={0.22} />
      <Polygon points="42,52 100,88 100,184 42,148" fill={branco} fillOpacity={0.08} />
      <Path d={FACETAS[Math.min(4, Math.floor(liga / 2))]} stroke={branco} strokeOpacity={0.35} strokeWidth={4} fill="none" />
      <Polygon points={CORPO} fill="none" stroke={branco} strokeOpacity={0.7} strokeWidth={5} strokeLinejoin="round" />
      {[brilho(146, 40, 14), brilho(166, 70, 8), brilho(52, 40, 7)].slice(0, n).map(d => (
        <Path key={d} d={d} fill={branco} />
      ))}
    </G>
  );
}

/* uma folha de louro ao longo do eixo x, de 0 a 6 */
const FOLHA = 'M0 0 C1.8 -2 4.3 -2 6 0 C4.3 2 1.8 2 0 0 Z';
const R = 18.5,
  CX = 24,
  CY = 24,
  DE = 12,
  ATE = 175,
  PASSO = 16;
/* os ramos (o caule) e as folhas, dos dois lados, de DE até fim (em graus, a partir de baixo) */
function Louros({ cor, fim, opacidade, raio = R }: { cor: string; fim: number; opacidade: number; raio?: number }) {
  const ponto = (a: number): [number, number] => [Math.sin((a * Math.PI) / 180) * raio, Math.cos((a * Math.PI) / 180) * raio];
  const lados = [-1, 1];
  return (
    <G opacity={opacidade}>
      {lados.map(sd => {
        let d = '';
        for (let a = DE; a <= fim + 0.01; a += 3) {
          const [x, y] = ponto(a);
          d += `${d ? 'L' : 'M'}${(CX + sd * x).toFixed(2)} ${(CY + y).toFixed(2)}`;
        }
        const folhas: ReactElement[] = [];
        for (let a = DE + PASSO * 0.4; a <= fim; a += PASSO)
          for (const lado of [1, -1]) {
            const [x, y] = ponto(a);
            const th = (Math.atan2(-Math.sin((a * Math.PI) / 180), sd * Math.cos((a * Math.PI) / 180)) * 180) / Math.PI + lado * sd * -40;
            folhas.push(<Path key={`${a}${lado}`} d={FOLHA} fill={cor} transform={`translate(${(CX + sd * x).toFixed(2)} ${(CY + y).toFixed(2)}) rotate(${th.toFixed(1)})`} />);
          }
        return (
          <G key={sd}>
            <Path d={d} stroke={cor} strokeWidth={1.2} fill="none" strokeLinecap="round" />
            {folhas}
          </G>
        );
      })}
    </G>
  );
}

/* até onde a coroa tem cor: um pouco a cada liga, e inteira na Lenda */
export const fimDaCoroa = (liga: number) => (liga >= LIGA_TOPO ? ATE : Math.min(ATE, 40 + liga * 15));

export function Escudo({ liga, estado = 'atual', tamanho = 34 }: { liga: number; estado?: 'feita' | 'atual' | 'bloqueada'; tamanho?: number }) {
  const { cores } = useTema();
  const bloqueada = estado === 'bloqueada';
  const cor = bloqueada ? cores['muted-foreground'] : cores[corDaLiga(liga)];
  const pequeno = tamanho < 24;
  return (
    <View style={{ width: tamanho, height: tamanho }} importantForAccessibility="no-hide-descendants">
      <Svg width={tamanho} height={tamanho} viewBox="0 0 48 48">
        <EloDeVidro liga={bloqueada ? 0 : liga} cor={bloqueada ? cores.muted : cor} branco={cores['faceta-luz']} />
      </Svg>
      {bloqueada && !pequeno ? (
        <View className="absolute inset-0 items-center justify-center">
          <Icone icone={Lock} cor="muted-foreground" tamanho={Math.round(tamanho * 0.2)} />
        </View>
      ) : null}
      {estado === 'feita' ? (
        <View className="absolute -bottom-0.5 -right-0.5 h-4 w-4 items-center justify-center rounded-full bg-success">
          <Icone icone={Check} cor="capa-texto" tamanho={10} />
        </View>
      ) : null}
    </View>
  );
}

/* a casa dentro da coroa de louros da liga dela (Gus 16/11, no ranking): só as folhas na cor da liga (desde 12/12/2026 sem a coroa apagada)
   até onde ela chegou, como no brasão; no lugar do cristal, o avatar da casa (com a borda dela) */
const RAIO_DA_CASA = 21;
export function NaCoroa({ liga, tamanho, children }: { liga: number; tamanho: number; children: ReactElement }) {
  const { cores } = useTema();
  const cor = cores[corDaLiga(liga)];
  return (
    <View style={{ width: tamanho, height: tamanho }} className="items-center justify-center">
      <View className="absolute inset-0" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Svg width={tamanho} height={tamanho} viewBox="0 0 48 48">
          {/* a coroa mais aberta que a do brasão, para a borda da casa caber inteira com um respiro antes das folhas */}
          {/* só as folhas já conquistadas: a parte apagada, que ainda falta, saiu (Gus 12/12/2026, DEC-M-120) */}
          <Louros cor={cor} fim={fimDaCoroa(liga)} opacidade={1} raio={RAIO_DA_CASA} />
        </Svg>
      </View>
      {children}
    </View>
  );
}
