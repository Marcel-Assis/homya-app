/* A Mya, a cara da IA do Homya (Gus, 10/12/2026: "a Mya aparecerá sempre que a IA aparecer, seja no chat, nos cards, nas sugestões").
   Uma peça só: o Seixo de vidro escuro com a borda de luz na cor da casa embaixo, a seda por dentro e o brilho de 4 pontas em traço.
   - `momento`: Esperando, Ouvindo, Pensando, Respondendo ou Pronto (pose.ts dá a pose de cada instante; a troca é suave).
   - `aparencia`: as partes trocáveis (partes.ts); sem ela, a que a pessoa escolheu em Sua Mya (useAparenciaMya).
   - `tamanho` em px; abaixo de 40 px o desenho corta as sobras em volta, para ela não ficar minúscula.
   - `parada`: sem animação (listas longas); com "reduzir movimento" ligado no aparelho ela também fica parada.
   - `clara`: o vidro claro mesmo no tema escuro (o botão de enviar "acordado", print 14).
   - `acesa`: com o brilho (Plus) ou apagada, sem o brilho (Grátis; Gus 10/12/2026). Sem a prop, segue o plano (useMyaAcesa).
     Quando ela acende (a pessoa assinou), dá o pulinho do Pronto: o brilho chegando é o momento da assinatura.
   Nada aqui é lido pelo leitor de tela: quem usa a Mya dá o rótulo (o botão, a linha). Guia: docs/product/padroes/mya.md. */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { ClipPath, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSeda } from '@/tema/TemaProvider';
import type { CoresSeda } from '@/tema/seda';
import { DURACAO_DO_PRONTO_S, pose as poseDe, type MomentoMya, type Pose } from './pose';
import { type AparenciaMya, type CorMya } from './partes';
import { useAparenciaMya, useMyaAcesa } from './aparencia';

const SEM_LEITOR = { accessible: false, importantForAccessibility: 'no-hide-descendants' as const, 'aria-hidden': true };
/* ~30 quadros por segundo bastam para o movimento ficar fluido e poupar a bateria */
const QUADRO_MS = 33;

/* a estrela de 4 pontas do brilho, centrada em 0,0, raio 16 */
const ESTRELA = 'M0 -16C1.5 -4 4 -1.5 16 0 4 1.5 1.5 4 0 16 -1.5 4 -4 1.5 -16 0 -4 -1.5 -1.5 -4 0 -16z';

/* o corpo de cada forma, na caixa de 200 × 200 (a base fica em y = 154) */
function corpo(forma: AparenciaMya['forma']) {
  if (forma === 'gota') return 'M100 50C132 50 156 82 156 110 156 138 132 154 100 154 68 154 44 138 44 110 44 82 68 50 100 50z';
  return 'M100 62C136 62 156 84 156 110 156 138 132 154 100 154 68 154 44 138 44 110 44 84 64 62 100 62z';
}

/* as três cores do brilho: as da casa (mya-1..3, que seguem a cor da casa) ou uma fixa, das cores de anel (que já passam no contraste) */
export function coresDoBrilho(cor: CorMya, c: CoresSeda): [string, string, string] {
  switch (cor) {
    case 'verde': return [c['anel-verde'], c['anel-verde'], c['anel-ciano']];
    case 'azul': return [c['anel-ciano'], c['anel-azul'], c['anel-azul']];
    case 'ambar': return [c['anel-ambar'], c['anel-ambar'], c['anel-vermelho']];
    case 'ametista': return [c['anel-rosa'], c['anel-ametista'], c['anel-ametista']];
    default: return [c['mya-1'], c['mya-2'], c['mya-3']];
  }
}

/* o relógio da animação: segundos desde que o momento começou, e o momento anterior (para a passagem suave) */
function useRelogio(momento: MomentoMya, ativo: boolean) {
  const marca = useRef({ momento, inicio: Date.now(), antes: undefined as { momento: MomentoMya; durou: number } | undefined });
  if (marca.current.momento !== momento) {
    const agora = Date.now();
    marca.current = { momento, inicio: agora, antes: { momento: marca.current.momento, durou: (agora - marca.current.inicio) / 1000 } };
  }
  const [, setQuadro] = useState(0);
  useEffect(() => {
    if (!ativo) return;
    let id = 0;
    let ultimo = 0;
    const passo = (t: number) => {
      if (t - ultimo >= QUADRO_MS) {
        ultimo = t;
        setQuadro(q => (q + 1) % 1e6);
      }
      id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(id);
  }, [ativo]);
  const m = marca.current;
  return { t: ativo ? (Date.now() - m.inicio) / 1000 : 1, antes: ativo ? m.antes : undefined };
}

export function useMenosMovimentoMya() {
  const [menos, setMenos] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setMenos)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setMenos);
    return () => sub.remove();
  }, []);
  return menos;
}

export type MyaProps = {
  tamanho: number;
  momento?: MomentoMya;
  aparencia?: AparenciaMya;
  parada?: boolean;
  clara?: boolean;
  acesa?: boolean;
  estilo?: StyleProp<ViewStyle>;
};

/* acendeu agora (apagada → acesa): fica no Pronto por DURACAO_DO_PRONTO_S, para o brilho chegar com o pulinho */
function useAcendeu(acesa: boolean) {
  const antes = useRef(acesa);
  const [festa, setFesta] = useState(false);
  useEffect(() => {
    if (acesa && !antes.current) {
      setFesta(true);
      const t = setTimeout(() => setFesta(false), DURACAO_DO_PRONTO_S * 1000);
      antes.current = acesa;
      return () => clearTimeout(t);
    }
    antes.current = acesa;
  }, [acesa]);
  return festa;
}

export function Mya({ tamanho, momento: pedido = 'esperando', aparencia, parada, clara, acesa: acesaProp, estilo }: MyaProps) {
  const escolhida = useAparenciaMya();
  const peloPlano = useMyaAcesa();
  const acesa = acesaProp ?? peloPlano;
  const festa = useAcendeu(acesa);
  const momento: MomentoMya = festa ? 'pronto' : pedido;
  const a = aparencia ?? escolhida;
  const { cores, modo } = useSeda();
  const menos = useMenosMovimentoMya();
  const ativo = (!parada || festa) && !menos;
  const { t, antes } = useRelogio(momento, ativo);
  /* parada no Pronto, ela fica com a cara do Pronto já pousado */
  const p = poseDe(momento, ativo ? t : momento === 'pronto' ? 1.2 : 1, antes);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const claro = clara || modo === 'claro';
  const cor = useMemo(() => coresDoBrilho(a.cor, cores), [a.cor, cores]);
  const corte = tamanho < 40;
  return (
    <View style={[{ width: tamanho, height: tamanho }, estilo]} pointerEvents="none" {...SEM_LEITOR}>
      <Svg width={tamanho} height={tamanho} viewBox={corte ? '30 14 140 160' : '0 0 200 200'}>
        <Desenho p={p} a={a} id={id} claro={claro} cor={cor} t={ativo ? t : 1} acesa={acesa} />
      </Svg>
    </View>
  );
}

/* o desenho de uma pose: separado para a página Sua Mya e os testes desenharem sem relógio */
export function Desenho({ p, a, id, claro, cor, t, acesa = true }: { p: Pose; a: AparenciaMya; id: string; claro: boolean; cor: [string, string, string]; t: number; acesa?: boolean }) {
  const d = corpo(a.forma);
  const gota = a.forma === 'gota';
  const tr = `translate(100 154) translate(0 ${p.by}) rotate(${p.inclina}) scale(${p.sx} ${p.sy}) translate(-100 -154)`;
  const olhoY = gota ? 118 : 108;
  /* o brilho: posição pela parte escolhida (em cima, de lado, dois, por dentro); enquanto orbita, segue a pose */
  const fora = 1 - p.orbita;
  const lado = a.brilho === 'lado';
  let bx = p.bx + (lado ? 36 : 0) * fora;
  let by = p.by2 + (lado ? 12 : 0) * fora + (gota ? -12 * fora : 0);
  let bt = p.bt * (lado ? 0.8 : 1);
  const bg = p.bg + (lado ? 18 : 0);
  const dentro = a.brilho === 'dentro' && p.orbita < 0.5;
  if (dentro) {
    bx = 100;
    by = 84 + (p.by2 - 36) * 0.5;
    bt = p.bt * 0.55;
  }
  const olhoClaro = ['#F4F4F6', '#E6E2EC'];
  const olhoEscuro = ['#3A2350', '#5A2A6A'];
  const olho = claro ? olhoEscuro : olhoClaro;
  const feliz = a.olhos === 'felizes' ? 1 : p.feliz;

  const estrela = (x: number, y: number, s: number, r: number, o = 1, k = 'a') => (
    <G key={k} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o}>
      {/* a luz em volta do traço (no lugar de um desfoque, que o celular não desenha igual em todo lugar) */}
      <Path d={ESTRELA} fill="none" stroke={`url(#st${id})`} strokeWidth={9 / Math.max(s, 0.4)} strokeLinejoin="round" opacity={0.22} />
      <Path d={ESTRELA} fill={claro ? '#FFFFFFAA' : '#FFFFFF10'} stroke={`url(#st${id})`} strokeWidth={2.8 / Math.max(s, 0.4)} strokeLinejoin="round" />
    </G>
  );
  /* apagada (Grátis): sem o brilho, e a luz embaixo e a seda bem mais fracas */
  const estrelas = acesa ? [estrela(bx, by, bt, bg, 1, 'e1')] : [];
  const forca = acesa ? 1 : 0.35;
  if (acesa && a.brilho === 'dois') estrelas.push(estrela(bx + 24, by - 14 + 3 * Math.sin(p.bg / 40), bt * 0.45, -bg * 1.3, 0.95, 'e2'));
  const atras = p.orbita > 0.5 && !p.frente;

  return (
    <>
      <Defs>
        <RadialGradient id={`gb${id}`} cx="0.36" cy="0.28" r="0.85">
          <Stop offset="0" stopColor={claro ? '#FFFFFF' : '#26262C'} />
          <Stop offset={claro ? '0.7' : '0.6'} stopColor={claro ? '#F6F4F8' : '#17171B'} />
          <Stop offset="1" stopColor={claro ? '#ECE8F0' : '#101013'} />
        </RadialGradient>
        <LinearGradient id={`ey${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={olho[0]} />
          <Stop offset="1" stopColor={olho[1]} />
        </LinearGradient>
        <LinearGradient id={`st${id}`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={cor[0]} />
          <Stop offset="0.5" stopColor={cor[1]} />
          <Stop offset="1" stopColor={cor[2]} />
        </LinearGradient>
        <LinearGradient id={`rim${id}`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={claro ? '#000000' : '#FFFFFF'} stopOpacity={claro ? 0.07 : 0.18} />
          <Stop offset="0.55" stopColor={claro ? '#000000' : '#FFFFFF'} stopOpacity={claro ? 0.03 : 0.05} />
          <Stop offset="0.8" stopColor={cor[1]} stopOpacity={0.55} />
          <Stop offset="1" stopColor={cor[0]} />
        </LinearGradient>
        {/* a luz embaixo dela e a sombra no chão: degradês redondos (fazem o papel do desfoque) */}
        <RadialGradient id={`halo${id}`} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={cor[1]} stopOpacity={1} />
          <Stop offset="0.5" stopColor={cor[0]} stopOpacity={0.45} />
          <Stop offset="1" stopColor={cor[2]} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={`chao${id}`} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={claro ? '#000000' : cor[1]} stopOpacity={claro ? 0.14 : 0.3} />
          <Stop offset="1" stopColor={claro ? '#000000' : cor[1]} stopOpacity={0} />
        </RadialGradient>
        <ClipPath id={`cp${id}`}>
          <Path d={d} />
        </ClipPath>
      </Defs>
      <Ellipse cx={100} cy={166} rx={48 - Math.max(0, -p.by) * 0.8} ry={9} fill={`url(#chao${id})`} />
      {p.ondas > 0.01
        ? [0, 1, 2].map(i => {
            const f = (t * 0.9 + i / 3) % 1;
            return <Ellipse key={`o${i}`} cx={100} cy={110} rx={60 + f * 40} ry={50 + f * 34} fill="none" stroke={`url(#st${id})`} strokeWidth={2.2 * (1 - f)} opacity={p.ondas * (1 - f) * 0.8} />;
          })
        : null}
      <G transform={tr}>
        <Ellipse cx={100} cy={142} rx={70} ry={30} fill={`url(#halo${id})`} opacity={(claro ? 0.3 : 0.5) * p.luz * forca} />
      </G>
      {atras ? estrelas : null}
      <G transform={tr}>
        <Path d={d} fill={`url(#gb${id})`} />
        {/* a seda por dentro do vidro: três fitas de luz que ondulam devagar */}
        <G clipPath={`url(#cp${id})`} opacity={(claro ? 0.3 : 0.42) * forca}>
          {[0, 1, 2].map(i => {
            const ph = t * 0.9 + i * 1.7;
            const y = 122 + i * 11;
            return (
              <Path
                key={`s${i}`}
                d={`M30 ${y + 8 * Math.sin(ph)}C70 ${y - 14 + 6 * Math.sin(ph + 1)} 110 ${y + 16 + 6 * Math.cos(ph)} 170 ${y - 4 + 8 * Math.sin(ph + 2)}`}
                stroke={`url(#st${id})`}
                strokeWidth={14 - i * 4}
                strokeLinecap="round"
                fill="none"
                opacity={0.55 - i * 0.15}
              />
            );
          })}
        </G>
        <Path d={d} fill="none" stroke={`url(#rim${id})`} strokeWidth={1.8} />
        {dentro && acesa ? <G clipPath={`url(#cp${id})`}>{estrela(bx, by, bt * 2.2, bg, 0.35 * p.luz, 'eg')}</G> : null}
        {dentro ? estrelas : null}
        {[-1, 1].map(lado2 => {
          const x = 100 + lado2 * 15 + p.lx;
          const y = olhoY + p.ly;
          const h = Math.max(p.olhoA * (1 - feliz * 0.9), 1.5);
          const w = p.olhoL;
          return (
            <G key={`olho${lado2}`}>
              {feliz < 1 ? <Rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(w / 2, h / 2)} fill={`url(#ey${id})`} opacity={1 - feliz} /> : null}
              {feliz > 0 ? (
                <Path d={`M${x - 7} ${y + 3}Q${x} ${y - 8} ${x + 7} ${y + 3}`} stroke={`url(#ey${id})`} strokeWidth={4.5} fill="none" strokeLinecap="round" opacity={feliz} />
              ) : null}
            </G>
          );
        })}
      </G>
      {!atras && !dentro ? estrelas : null}
      {p.estouro >= 0 && acesa
        ? Array.from({ length: 8 }, (_, i) => {
            const f = p.estouro * p.estouro * (3 - 2 * p.estouro);
            const ang = (i / 8) * 2 * Math.PI - Math.PI / 2;
            const r1 = 18 + f * 38;
            const r2 = r1 + 10 * (1 - f);
            return (
              <Line
                key={`b${i}`}
                x1={bx + Math.cos(ang) * r1}
                y1={by + Math.sin(ang) * r1}
                x2={bx + Math.cos(ang) * r2}
                y2={by + Math.sin(ang) * r2}
                stroke={`url(#st${id})`}
                strokeWidth={3}
                strokeLinecap="round"
                opacity={1 - f}
              />
            );
          })
        : null}
    </>
  );
}
