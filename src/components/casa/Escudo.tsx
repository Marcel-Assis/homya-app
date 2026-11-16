/* O brasão de uma liga (Gus, 01/11): o cristal facetado na cor do nome da liga, dentro de uma coroa de louros que enche a cada liga.
   A coroa inteira fica num tom claro da cor; as folhas ganham a cor de baixo até o alto conforme a liga sobe, e na Lenda ela fecha.
   Sem número e sem degradê: as facetas são a mesma cor com branco ou preto por cima. Bem pequeno (menos de 24 px), só o cristal.
   A bloqueada fica cinza, com o cadeado; a conquistada ganha o visto no canto. */
import type { ReactElement } from 'react';
import { View } from 'react-native';
import Svg, { G, Path, Polygon } from 'react-native-svg';
import { Check, Lock } from 'lucide-react-native';

import { Icone, Texto } from '@/components/ui';
import { corDaLiga, LIGA_TOPO } from '@/dados/regras/ligas';
import { useTema } from '@/tema/TemaProvider';

export { corDaLiga };

type P = [number, number];
const pts = (l: P[]) => l.map(p => p.map(n => n.toFixed(2)).join(',')).join(' ');

/* o hexágono lapidado: as 6 facetas de fora, mais claras em cima e mais escuras embaixo, e a mesa no meio */
const LUZ = [0.28, 0.14, -0.14, -0.24, -0.06, 0.2];
function Cristal({ cor, cx, cy, r, branco, preto }: { cor: string; cx: number; cy: number; r: number; branco: string; preto: string }) {
  const F: P[] = [0, 1, 2, 3, 4, 5].map(k => {
    const a = ((-90 + k * 60) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  const M = F.map(([x, y]): P => [cx + (x - cx) * 0.52, cy + (y - cy) * 0.52]);
  return (
    <G>
      <Polygon points={pts(F)} fill={cor} />
      {LUZ.map((v, k) => (
        <Polygon key={k} points={pts([F[k], F[(k + 1) % 6], M[(k + 1) % 6], M[k]])} fill={v > 0 ? branco : preto} fillOpacity={Math.abs(v)} />
      ))}
      <Polygon points={pts(M)} fill={branco} fillOpacity={0.12} />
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
  const ponto = (a: number): P => [Math.sin((a * Math.PI) / 180) * raio, Math.cos((a * Math.PI) / 180) * raio];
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
        {pequeno ? null : (
          <>
            <Louros cor={cor} fim={ATE} opacidade={0.28} />
            {bloqueada ? null : <Louros cor={cor} fim={fimDaCoroa(liga)} opacidade={1} />}
          </>
        )}
        <Cristal cor={bloqueada ? cores.muted : cor} cx={CX} cy={CY} r={pequeno ? 21 : 10} branco={cores['faceta-luz']} preto={cores['faceta-sombra']} />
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

/* a casa dentro da coroa de louros da liga dela (Gus 16/11, no ranking): a coroa inteira em tom claro e as folhas na cor da liga
   até onde ela chegou, como no brasão; no lugar do cristal, o avatar da casa (com a borda dela) */
const RAIO_DA_CASA = 21;
export function NaCoroa({ liga, tamanho, selo, children }: { liga: number; tamanho: number; selo?: string; children: ReactElement }) {
  const { cores } = useTema();
  const cor = cores[corDaLiga(liga)];
  return (
    <View style={{ width: tamanho, height: tamanho }} className="items-center justify-center">
      <View className="absolute inset-0" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Svg width={tamanho} height={tamanho} viewBox="0 0 48 48">
          {/* a coroa mais aberta que a do brasão, para a borda da casa caber inteira com um respiro antes das folhas */}
          <Louros cor={cor} fim={ATE} opacidade={0.28} raio={RAIO_DA_CASA} />
          <Louros cor={cor} fim={fimDaCoroa(liga)} opacidade={1} raio={RAIO_DA_CASA} />
        </Svg>
      </View>
      {children}
      {/* o selo embaixo, onde os ramos se encontram, como a fita de uma medalha (a posição no ranking) */}
      {selo ? (
        <View className="absolute -bottom-1 self-center rounded-full border border-border bg-card px-1.5" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Texto estilo="detalhe" className="font-semi">
            {selo}
          </Texto>
        </View>
      ) : null}
    </View>
  );
}
