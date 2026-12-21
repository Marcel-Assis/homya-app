/* A Mya, a cara da IA do Homya (Gus, 10/12/2026: "a Mya aparecerá sempre que a IA aparecer, seja no chat, nos cards, nas sugestões").
   Uma peça só: o Seixo cheio das cores vivas da casa, com reflexo de bala (Gus 21/12/2026), a luz embaixo e o brilho de 4 pontas em traço.
   - `momento`: Esperando, Ouvindo, Pensando, Respondendo ou Pronto (pose.ts dá a pose de cada instante; a troca é suave).
   - `aparencia`: as partes trocáveis (partes.ts); sem ela, a que a pessoa escolheu em Sua Mya (useAparenciaMya).
   - `tamanho` em px; abaixo de 40 px o desenho corta as sobras em volta, para ela não ficar minúscula.
   - `parada`: sem animação (listas longas); com "reduzir movimento" ligado no aparelho ela também fica parada. `instante` escolhe o quadro.
   - `clara`: o vidro claro mesmo no tema escuro (o botão de enviar "acordado", print 14).
   - `acesa`: com o brilho (Plus) ou apagada, sem o brilho (Grátis; Gus 10/12/2026). Sem a prop, segue o plano (useMyaAcesa).
     Quando ela acende (a pessoa assinou), dá o pulinho do Pronto: o brilho chegando é o momento da assinatura.
   Nada aqui é lido pelo leitor de tela: quem usa a Mya dá o rótulo (o botão, a linha). Guia: docs/product/padroes/mya.md. */
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useSeda } from '@/tema/TemaProvider';
import { coresSeda, MYA_CORPO, type CoresSeda } from '@/tema/seda';
import { comHumor, comJeito, DURACAO_DO_PRONTO_S, pose as poseDe, type HumorMya, type MomentoMya, type Pose } from './pose';
import { semPartesDoPlus, type AparenciaMya, type CorMya } from './partes';
import { useAparenciaMya, useHumorMya, useMyaAcesa, usePulosMya } from './aparencia';

const SEM_LEITOR = { accessible: false, importantForAccessibility: 'no-hide-descendants' as const, 'aria-hidden': true };
/* ~30 quadros por segundo bastam para o movimento ficar fluido e poupar a bateria */
const QUADRO_MS = 33;

/* a estrela de 4 pontas do brilho, centrada em 0,0, raio 16; o Coração e a Lua (lote 2) no mesmo tamanho */
const ESTRELA = 'M0 -16C1.5 -4 4 -1.5 16 0 4 1.5 1.5 4 0 16 -1.5 4 -4 1.5 -16 0 -4 -1.5 -1.5 -4 0 -16z';
const CORACAO = 'M0 14C-12 5 -17 -2 -15 -8 -13 -14 -5 -15 0 -8 5 -15 13 -14 15 -8 17 -2 12 5 0 14z';
const LUA = 'M4 -15C-6 -14 -13 -6 -13 3 -13 11 -5 16 3 15 -4 12 -7 6 -7 0 -7 -7 -2 -13 4 -15z';
const FORMA_DO_BRILHO: Record<AparenciaMya['brilho'], string> = { cima: ESTRELA, lado: ESTRELA, dois: ESTRELA, dentro: ESTRELA, coracao: CORACAO, lua: LUA };

/* a Estrela (forma): cinco pontas arredondadas, cada canto virando curva */
function estrelaFofa() {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 42 : 64;
    pts.push([100 + r * Math.cos(a), 112 + r * Math.sin(a)]);
  }
  const meio = (a: [number, number], b: [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map(v => v.toFixed(1));
  let d = `M${meio(pts[9], pts[0]).join(' ')}`;
  for (let i = 0; i < 10; i++) d += `Q${pts[i].map(v => v.toFixed(1)).join(' ')} ${meio(pts[i], pts[(i + 1) % 10]).join(' ')}`;
  return `${d}Z`;
}

/* o corpo de cada forma, na caixa de 200 × 200 (a base fica em y = 154): o contorno, a altura dos olhos, o alto da cabeça
   (onde os enfeites se apoiam) e quanto o brilho de cima sobe ou desce para não encostar */
export const FORMAS_MYA: Record<AparenciaMya['forma'], { d: string; olho: number; topo: number; brilhoY: number }> = {
  seixo: { d: 'M100 62C136 62 156 84 156 110 156 138 132 154 100 154 68 154 44 138 44 110 44 84 64 62 100 62z', olho: 108, topo: 62, brilhoY: 0 },
  gota: { d: 'M100 50C132 50 156 82 156 110 156 138 132 154 100 154 68 154 44 138 44 110 44 82 68 50 100 50z', olho: 118, topo: 50, brilhoY: -12 },
  mochi: { d: 'M100 80C144 80 168 98 168 122 168 144 142 154 100 154 58 154 32 144 32 122 32 98 56 80 100 80z', olho: 118, topo: 80, brilhoY: 14 },
  ovo: { d: 'M100 46C128 46 150 80 150 112 150 140 128 154 100 154 72 154 50 140 50 112 50 80 72 46 100 46z', olho: 112, topo: 46, brilhoY: -8 },
  nuvem: { d: 'M62 154C42 154 32 140 38 127 28 114 40 94 60 99 62 79 84 67 102 74 118 63 142 71 144 92 162 92 172 112 162 126 172 142 158 154 140 154Z', olho: 116, topo: 70, brilhoY: 0 },
  estrela: { d: estrelaFofa(), olho: 116, topo: 56, brilhoY: 0 },
};
/* os enfeites que ficam na cabeça: com eles, o brilho de cima vai sozinho para o lado (o mesmo lugar do "De lado") */
const NA_CABECA = new Set<AparenciaMya['enfeite']>(['folha', 'coroa', 'gorro', 'festa']);

/* as três cores do brilho: as da casa (mya-1..3, que seguem a cor da casa) ou uma fixa, das cores de anel (que já passam no contraste) */
export function coresDoBrilho(cor: CorMya, c: CoresSeda): [string, string, string] {
  switch (cor) {
    case 'verde': return [c['anel-verde'], c['anel-verde'], c['anel-ciano']];
    case 'azul': return [c['anel-ciano'], c['anel-azul'], c['anel-azul']];
    case 'ambar': return [c['anel-ambar'], c['anel-ambar'], c['anel-vermelho']];
    case 'ametista': return [c['anel-rosa'], c['anel-ametista'], c['anel-ametista']];
    case 'aurora': return [c['anel-verde'], c['anel-ciano'], c['anel-ametista']];
    case 'sol': return [c['anel-ambar'], c['anel-rosa'], c['anel-ametista']];
    case 'prata': return [c['anel-prata'], c['anel-branco'], c['anel-prata']];
    case 'ouro': return [c['anel-ouro'], c['anel-ambar'], c['anel-cobre']];
    case 'arco': return [c['anel-vermelho'], c['anel-lima'], c['anel-azul']];
    default: return [c['mya-1'], c['mya-2'], c['mya-3']];
  }
}

/* mistura uma cor #RRGGBB com outra (f = 0 fica a primeira, 1 a segunda): o corpo e os olhos da Mya saem da cor do brilho */
export function misturarCor(a: string, b: string, f: number) {
  const n = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map(i => Math.round(n(a, i) + (n(b, i) - n(a, i)) * f).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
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
  /* parada: o instante (em segundos) do momento que ela mostra; sem ele, a pose de sempre (o Pronto já pousado) */
  instante?: number;
  /* para onde os olhos apontam, de -1 a 1 (x: esquerda, direita; y: cima, baixo); a Mya flutuante olha para a aba aberta (olhar.ts).
     Os olhos vão até lá devagar; com menos movimento, vão direto */
  olhar?: { x: number; y: number };
  estilo?: StyleProp<ViewStyle>;
  /* a cara do dia (a energia da Mya, DEC-M-172): sem a prop, a de hoje, mas só quando ela se mexe (parada, nas peças de escolher,
     ela fica sem humor); null = sem humor */
  humor?: HumorMya | null;
};

/* quanto os olhos andam (no desenho de 200) quando olham para um lado */
const OLHAR_X = 15;
const OLHAR_Y = 9;
/* o olhar chega aos poucos: a cada quadro anda esta fração do que falta */
const PASSO_DO_OLHAR = 0.12;
function useOlharSuave(alvo: { x: number; y: number } | undefined, ativo: boolean) {
  const r = useRef(alvo ?? { x: 0, y: 0 });
  const x = alvo?.x ?? 0, y = alvo?.y ?? 0;
  if (!ativo) r.current = { x, y };
  else r.current = { x: r.current.x + (x - r.current.x) * PASSO_DO_OLHAR, y: r.current.y + (y - r.current.y) * PASSO_DO_OLHAR };
  return r.current;
}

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

/* ganhou energia agora (pularMya): a Mya que se mexe dá o pulinho do Pronto por DURACAO_DO_PRONTO_S */
function usePulou(ativa: boolean) {
  const pulos = usePulosMya();
  const antes = useRef(pulos);
  const [pulo, setPulo] = useState(false);
  useEffect(() => {
    if (pulos === antes.current) return;
    antes.current = pulos;
    if (!ativa) return;
    setPulo(true);
    const t = setTimeout(() => setPulo(false), DURACAO_DO_PRONTO_S * 1000);
    return () => clearTimeout(t);
  }, [pulos, ativa]);
  return pulo;
}

export function Mya({ tamanho, momento: pedido = 'esperando', aparencia, parada, clara, acesa: acesaProp, instante, olhar, estilo, humor: humorProp }: MyaProps) {
  const humorDoDia = useHumorMya();
  const humor = humorProp !== undefined ? humorProp : parada ? null : humorDoDia;
  const escolhida = useAparenciaMya();
  const peloPlano = useMyaAcesa();
  const acesa = acesaProp ?? peloPlano;
  const acendeu = useAcendeu(acesa);
  const pulou = usePulou(!parada && pedido === 'esperando' && humorProp === undefined);
  const festa = acendeu || pulou;
  const momento: MomentoMya = festa ? 'pronto' : pedido;
  /* no Grátis (apagada), as partes do Plus que ficaram guardadas (quem cancelou o Plus) voltam às da marca */
  const a = aparencia ?? (acesa ? escolhida : semPartesDoPlus(escolhida));
  const { cores, modo, cor: corDaCasa } = useSeda();
  const menos = useMenosMovimentoMya();
  const ativo = (!parada || festa) && !menos;
  const { t, antes } = useRelogio(momento, ativo);
  /* parada no Pronto, ela fica com a cara do Pronto já pousado */
  const tp = ativo ? t : (instante ?? (momento === 'pronto' ? 1.2 : 1));
  const bruta = comHumor(comJeito(poseDe(momento, tp, antes), a.mexer, momento, tp), humor, momento);
  const o = useOlharSuave(olhar, ativo);
  const p = olhar ? { ...bruta, lx: bruta.lx + o.x * OLHAR_X, ly: bruta.ly + o.y * OLHAR_Y } : bruta;
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const claro = clara || modo === 'claro';
  const cor = useMemo(() => coresDoBrilho(a.cor, cores), [a.cor, cores]);
  /* o corpo usa sempre os tons vivos (os do escuro), nos dois temas: a Bala é igual no claro e no escuro */
  const corpo = useMemo(() => coresDoBrilho(a.cor, coresSeda('escuro', corDaCasa)), [a.cor, corDaCasa]);
  /* abaixo de 40 px corta as sobras; com enfeite na cabeça (ou fone), o corte deixa o alto à vista */
  const corte = tamanho < 40;
  const alto = NA_CABECA.has(a.enfeite) || a.enfeite === 'fone';
  return (
    <View style={[{ width: tamanho, height: tamanho }, estilo]} pointerEvents="none" {...SEM_LEITOR}>
      <Svg width={tamanho} height={tamanho} viewBox={corte ? (alto ? '22 0 156 176' : '30 14 140 160') : '0 0 200 200'}>
        <Desenho p={p} a={a} id={id} claro={claro} cor={cor} corpo={corpo} paleta={cores} t={ativo ? t : 1} acesa={acesa} />
      </Svg>
    </View>
  );
}

/* um "z" de quem está com sono, em traço */
const ZE = (x: number, y: number, s: number) => `M${x} ${y}h${6 * s}l${-6 * s} ${7 * s}h${6 * s}`;

/* o desenho de uma pose: separado para a página Sua Mya e os testes desenharem sem relógio */
export function Desenho({
  p, a, id, claro, cor, corpo, paleta, t, acesa = true,
}: { p: Pose; a: AparenciaMya; id: string; claro: boolean; cor: [string, string, string]; corpo?: [string, string, string]; paleta: CoresSeda; t: number; acesa?: boolean }) {
  const F = FORMAS_MYA[a.forma] ?? FORMAS_MYA.seixo;
  const d = F.d;
  const tr = `translate(100 154) translate(0 ${p.by}) rotate(${p.inclina}) scale(${p.sx} ${p.sy}) translate(-100 -154)`;
  const olhoY = F.olho;
  /* o brilho: posição pela parte escolhida (em cima, de lado, dois, por dentro); enquanto orbita, segue a pose */
  const fora = 1 - p.orbita;
  const dentro = a.brilho === 'dentro' && p.orbita < 0.5;
  const gorro = a.enfeite === 'gorro';
  const lado = !dentro && (a.brilho === 'lado' || NA_CABECA.has(a.enfeite));
  let bx = p.bx + (gorro ? -44 : lado ? 36 : 0) * fora;
  let by = p.by2 + (gorro ? F.topo - 46 : lado ? 12 + F.brilhoY : F.brilhoY) * fora;
  let bt = p.bt * (lado ? 0.8 : 1);
  const bg = p.bg + (lado ? 18 : 0);
  if (dentro) {
    bx = 100;
    by = olhoY - 24 + (p.by2 - 36) * 0.5;
    bt = p.bt * 0.55;
  }
  const tons = claro ? MYA_CORPO.claro : MYA_CORPO.escuro;
  /* a Bala (Gus 21/12/2026: preenchimento brilhante no lugar do vidro): o corpo cheio com as cores vivas do brilho (`corpo`, os tons do
     escuro nos dois temas; sem ele, no claro os tons fundos clareiam). Os olhos são a cor do corpo quase preta */
  const bala = MYA_CORPO.bala;
  const vivas = corpo ?? (claro ? (cor.map(c => misturarCor(c, '#FFFFFF', bala.clareiaNoClaro)) as [string, string, string]) : cor);
  const olhoEscuro = misturarCor(vivas[0], '#000000', bala.olho);
  const olho = [olhoEscuro, olhoEscuro] as const;
  const sombra = tons.sombra ?? cor[1];
  const feliz = a.olhos === 'felizes' ? 1 : p.feliz;
  const forma = FORMA_DO_BRILHO[a.brilho] ?? ESTRELA;
  const traco = `url(#st${id})`;

  const estrela = (x: number, y: number, s: number, r: number, o = 1, k = 'a') => (
    <G key={k} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o}>
      {/* a luz em volta do traço (no lugar de um desfoque, que o celular não desenha igual em todo lugar) */}
      <Path d={forma} fill="none" stroke={traco} strokeWidth={9 / Math.max(s, 0.4)} strokeLinejoin="round" opacity={0.22} />
      <Path d={forma} fill={tons.miolo} stroke={traco} strokeWidth={2.8 / Math.max(s, 0.4)} strokeLinejoin="round" />
    </G>
  );
  /* apagada (Grátis): sem o brilho, e a luz embaixo e a seda bem mais fracas */
  const estrelas = acesa ? [estrela(bx, by, bt, bg, 1, 'e1')] : [];
  const forca = acesa ? 1 : 0.35;
  if (acesa && a.brilho === 'dois') estrelas.push(estrela(bx + 24, by - 14 + 3 * Math.sin(p.bg / 40), bt * 0.45, -bg * 1.3, 0.95, 'e2'));
  const atras = p.orbita > 0.5 && !p.frente;

  /* os olhos: cada jeito, nos dois lados; os do Pronto (feliz) viram arco em qualquer jeito */
  const olhos = [-1, 1].map(l => {
    const x = 100 + l * 15 + p.lx;
    const y = olhoY + p.ly;
    const h = Math.max(p.olhoA * (1 - feliz * 0.9), 1.5);
    const w = p.olhoL;
    const fecha = h / p.olhoA || 1;
    const arco = <Path d={`M${x - 7} ${y + 3}Q${x} ${y - 8} ${x + 7} ${y + 3}`} stroke={`url(#ey${id})`} strokeWidth={4.5} fill="none" strokeLinecap="round" opacity={feliz} />;
    let aberto: React.ReactNode;
    switch (a.olhos) {
      case 'redondos':
        aberto = <Ellipse cx={x} cy={y} rx={8.5} ry={Math.max(8.5 * Math.min(1, h / 22), 1.5)} fill={`url(#ey${id})`} />;
        break;
      case 'sono':
        aberto = <Path d={`M${x - 7} ${y - 1}Q${x} ${y + 6} ${x + 7} ${y - 1}`} stroke={`url(#ey${id})`} strokeWidth={4.5} fill="none" strokeLinecap="round" />;
        break;
      case 'piscadinha':
        aberto = l < 0
          ? <Rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(w / 2, h / 2)} fill={`url(#ey${id})`} />
          : <Path d={`M${x - 7} ${y}L${x + 6} ${y - 4}M${x - 7} ${y}L${x + 6} ${y + 4}`} stroke={`url(#ey${id})`} strokeWidth={4.2} fill="none" strokeLinecap="round" />;
        break;
      case 'brilhantes': {
        const hb = Math.max(26 * Math.min(1, h / 22), 1.5);
        aberto = (
          <G>
            <Rect x={x - 7} y={y - hb / 2} width={14} height={hb} rx={Math.min(7, hb / 2)} fill={`url(#ey${id})`} />
            {fecha > 0.6 ? <Circle cx={x + 2} cy={y - 6} r={3.2} fill="#FFFFFF" /> : null}
          </G>
        );
        break;
      }
      case 'coracoes':
        aberto = <Path transform={`translate(${x} ${y}) scale(${0.62} ${0.62 * Math.min(1, h / 22)})`} d={CORACAO} fill={acesa ? traco : `url(#ey${id})`} />;
        break;
      default:
        aberto = <Rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(w / 2, h / 2)} fill={`url(#ey${id})`} />;
    }
    return (
      <G key={`olho${l}`}>
        {feliz < 1 && a.olhos !== 'felizes' ? <G opacity={1 - feliz}>{aberto}</G> : null}
        {feliz > 0 ? arco : null}
      </G>
    );
  });

  const bochechas =
    a.bochecha === 'nenhuma'
      ? null
      : [-1, 1].map(l => (
          <Ellipse key={`b${l}`} cx={100 + l * 31} cy={olhoY + 15} rx={8} ry={4.5} fill={a.bochecha === 'rosadas' ? paleta['anel-rosa'] : cor[1]} opacity={claro ? 0.45 : 0.5} />
        ));

  /* os enfeites, por cima do corpo (mexem junto com ele) */
  const tp = F.topo;
  const contorno = tons.contorno;
  let enfeite: React.ReactNode = null;
  if (a.enfeite === 'laco') {
    const c = paleta['anel-rosa'];
    enfeite = (
      <G transform={`translate(128 ${tp + 12}) rotate(18)`}>
        <Path d="M0 0C-6 -12 -22 -14 -22 -2 -22 8 -8 6 0 0Z" fill={c} />
        <Path d="M0 0C6 -12 22 -14 22 -2 22 8 8 6 0 0Z" fill={c} />
        <Path d="M-3 2L-9 16M3 2L9 16" stroke={c} strokeWidth={4} strokeLinecap="round" />
        <Circle r={5} fill={c} stroke={contorno} strokeWidth={1.5} />
      </G>
    );
  } else if (a.enfeite === 'oculos') {
    enfeite = (
      <G>
        {[-1, 1].map(l => <Circle key={l} cx={100 + l * 15 + p.lx * 0.3} cy={olhoY} r={15} fill={tons.vidroDoOculos} stroke={tons.linha} strokeWidth={3.2} />)}
        <Path d={`M93 ${olhoY - 2}Q100 ${olhoY - 7} 107 ${olhoY - 2}M70 ${olhoY - 3}L52 ${olhoY - 8}M130 ${olhoY - 3}L148 ${olhoY - 8}`} stroke={tons.linha} strokeWidth={3.2} fill="none" strokeLinecap="round" />
      </G>
    );
  } else if (a.enfeite === 'folha') {
    const c = paleta['anel-verde'];
    enfeite = (
      <G>
        <Path d={`M100 ${tp + 2}Q98 ${tp - 10} 104 ${tp - 18}`} stroke={c} strokeWidth={3.5} fill="none" strokeLinecap="round" />
        <Path d={`M104 ${tp - 18}C110 ${tp - 34} 132 ${tp - 34} 134 ${tp - 28} 128 ${tp - 14} 112 ${tp - 12} 104 ${tp - 18}Z`} fill={c} />
        <Path d={`M100 ${tp - 10}C92 ${tp - 22} 78 ${tp - 22} 76 ${tp - 18} 80 ${tp - 8} 92 ${tp - 6} 100 ${tp - 10}Z`} fill={c} opacity={0.8} />
      </G>
    );
  } else if (a.enfeite === 'fone') {
    const w = a.forma === 'mochi' ? 70 : a.forma === 'nuvem' ? 66 : 60;
    enfeite = (
      <G>
        <Path d={`M${100 - w} ${olhoY}C${100 - w} ${tp - 34} ${100 + w} ${tp - 34} ${100 + w} ${olhoY}`} stroke={tons.linha} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.9} />
        {[-1, 1].map(l => (
          <Rect key={l} x={100 + l * w - 9} y={olhoY - 15} width={18} height={30} rx={9} fill={acesa ? traco : tons.linha} stroke={contorno} strokeWidth={1.5} />
        ))}
      </G>
    );
  } else if (a.enfeite === 'coroa') {
    const y = tp + 4;
    enfeite = (
      <G>
        <Path d={`M78 ${y}L74 ${y - 26}L88 ${y - 14}L100 ${y - 32}L112 ${y - 14}L126 ${y - 26}L122 ${y}Z`} fill={paleta['anel-ouro']} stroke={contorno} strokeWidth={1.5} strokeLinejoin="round" />
        <Circle cx={100} cy={y - 10} r={3.5} fill={tons.furo} opacity={0.7} />
      </G>
    );
  } else if (a.enfeite === 'gorro') {
    const y = tp + 10;
    enfeite = (
      <G>
        <Path d={`M62 ${y}C66 ${y - 40} 110 ${y - 62} 142 ${y - 40} 130 ${y - 36} 132 ${y - 20} 138 ${y}Z`} fill={paleta['anel-vermelho']} />
        <Rect x={58} y={y - 8} width={84} height={16} rx={8} fill={tons.pelo} stroke={contorno} strokeWidth={1} />
        <Circle cx={146} cy={y - 42} r={9} fill={tons.pelo} stroke={contorno} strokeWidth={1} />
      </G>
    );
  } else if (a.enfeite === 'festa') {
    const y = tp + 6;
    enfeite = (
      <G transform={`rotate(-12 100 ${y})`}>
        <Path d={`M80 ${y}L100 ${y - 48}L120 ${y}Z`} fill={paleta['anel-ametista']} />
        <Path d={`M86 ${y - 14}L114 ${y - 14}M92 ${y - 30}L108 ${y - 30}`} stroke={paleta['anel-ouro']} strokeWidth={4} />
        <Circle cx={100} cy={y - 50} r={6} fill={paleta['anel-ouro']} />
      </G>
    );
  }

  /* quando ela termina (o Pronto): o estouro de sempre ou confete, corações e estrelinhas que se abrem em volta */
  let festa: React.ReactNode = null;
  if (p.estouro >= 0 && acesa) {
    const f = p.estouro * p.estouro * (3 - 2 * p.estouro);
    const some = 1 - f;
    if (a.festa === 'confete') {
      const cs = [cor[0], cor[1], cor[2], paleta['anel-rosa'], paleta['anel-ouro']];
      const pedacos: [number, number, number][] = [[-60, -70, 20], [-38, -88, -30], [50, -80, 40], [68, -46, -10], [-70, -30, 60], [30, -96, 10], [-16, -98, -50], [72, -10, 30], [-74, 6, -20]];
      festa = pedacos.map(([dx, dy, r], i) => (
        <Rect key={`f${i}`} x={100 + dx * (0.3 + 0.7 * f)} y={110 + dy * (0.3 + 0.7 * f) + 30 * f * f} width={9} height={5} rx={1.5} transform={`rotate(${r + f * 180} ${100 + dx * (0.3 + 0.7 * f)} ${110 + dy * (0.3 + 0.7 * f) + 30 * f * f})`} fill={cs[i % cs.length]} opacity={some} />
      ));
    } else if (a.festa === 'coracoes') {
      const cs: [number, number, number][] = [[-54, -50, 0.5], [56, -58, 0.6], [-30, -84, 0.38], [34, -90, 0.42], [72, -18, 0.32]];
      festa = cs.map(([dx, dy, s], i) => (
        <Path key={`f${i}`} transform={`translate(${100 + dx * (0.4 + 0.6 * f)} ${110 + dy * (0.4 + 0.6 * f) - 12 * f}) scale(${s})`} d={CORACAO} fill={paleta['anel-rosa']} opacity={0.9 * some} />
      ));
    } else if (a.festa === 'estrelinhas') {
      const es: [number, number, number][] = [[-56, -54, 0.45], [60, -40, 0.5], [-30, -90, 0.35], [40, -96, 0.3], [-70, -6, 0.3], [76, 2, 0.28]];
      festa = es.map(([dx, dy, s], i) => (
        <Path key={`f${i}`} transform={`translate(${100 + dx * (0.4 + 0.6 * f)} ${110 + dy * (0.4 + 0.6 * f)}) rotate(${f * 90}) scale(${s})`} d={ESTRELA} fill={cor[i % 3]} opacity={some} />
      ));
    } else {
      festa = Array.from({ length: 8 }, (_, i) => {
        const ang = (i / 8) * 2 * Math.PI - Math.PI / 2;
        const r1 = 18 + f * 38;
        const r2 = r1 + 10 * (1 - f);
        return <Line key={`b${i}`} x1={bx + Math.cos(ang) * r1} y1={by + Math.sin(ang) * r1} x2={bx + Math.cos(ang) * r2} y2={by + Math.sin(ang) * r2} stroke={traco} strokeWidth={3} strokeLinecap="round" opacity={some} />;
      });
    }
  }

  return (
    <>
      <Defs>
        {/* a Bala: as três cores do brilho na diagonal e uma sombra suave embaixo, que dá o volume */}
        <LinearGradient id={`gb${id}`} x1="0.15" y1="0" x2="0.85" y2="1">
          <Stop offset="0" stopColor={vivas[2]} />
          <Stop offset="0.5" stopColor={vivas[0]} />
          <Stop offset="1" stopColor={vivas[1]} />
        </LinearGradient>
        <RadialGradient id={`volume${id}`} cx="0.5" cy="1" r="0.75">
          <Stop offset="0.55" stopColor={olhoEscuro} stopOpacity={0} />
          <Stop offset="1" stopColor={olhoEscuro} stopOpacity={bala.sombra} />
        </RadialGradient>
        <RadialGradient id={`reflexo${id}`} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={0.95} />
          <Stop offset="0.6" stopColor="#FFFFFF" stopOpacity={0.35} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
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
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity={bala.aro[0]} />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity={bala.aro[1]} />
        </LinearGradient>
        {/* a luz embaixo dela e a sombra no chão: degradês redondos (fazem o papel do desfoque) */}
        <RadialGradient id={`halo${id}`} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={cor[1]} stopOpacity={1} />
          <Stop offset="0.5" stopColor={cor[0]} stopOpacity={0.45} />
          <Stop offset="1" stopColor={cor[2]} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={`chao${id}`} cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={sombra} stopOpacity={tons.sombraForca} />
          <Stop offset="1" stopColor={sombra} stopOpacity={0} />
        </RadialGradient>
        <ClipPath id={`cp${id}`}>
          <Path d={d} />
        </ClipPath>
      </Defs>
      <Ellipse cx={100} cy={166} rx={48 - Math.max(0, -p.by) * 0.8} ry={9} fill={`url(#chao${id})`} />
      {p.ondas > 0.01
        ? [0, 1, 2].map(i => {
            const f = (t * 0.9 + i / 3) % 1;
            return <Ellipse key={`o${i}`} cx={100} cy={110} rx={60 + f * 40} ry={50 + f * 34} fill="none" stroke={traco} strokeWidth={2.2 * (1 - f)} opacity={p.ondas * (1 - f) * 0.8} />;
          })
        : null}
      <G transform={tr}>
        <Ellipse cx={100} cy={142} rx={70} ry={30} fill={`url(#halo${id})`} opacity={(claro ? 0.3 : 0.5) * p.luz * forca} />
      </G>
      {atras ? estrelas : null}
      <G transform={tr}>
        <Path d={d} fill={`url(#gb${id})`} />
        <Path d={d} fill={`url(#volume${id})`} />
        {/* o reflexo de bala: a mancha de luz no alto, um ponto e um risco de luz embaixo; apagada (Grátis), o corpo fica mais fosco */}
        <G clipPath={`url(#cp${id})`}>
          <Ellipse cx={80} cy={80} rx={30} ry={13} transform="rotate(-18 80 80)" fill={`url(#reflexo${id})`} />
          <Circle cx={122} cy={76} r={4} fill="#FFFFFF" opacity={0.8} />
          <Path d="M52 132C70 150 130 150 148 132" stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.35} strokeLinecap="round" />
          {acesa ? null : <Path d={d} fill={tons.vidro[1]} opacity={0.35} />}
        </G>
        <Path d={d} fill="none" stroke={`url(#rim${id})`} strokeWidth={1.6} />
        {dentro && acesa ? <G clipPath={`url(#cp${id})`}>{estrela(bx, by, bt * 2.2, bg, 0.35 * p.luz, 'eg')}</G> : null}
        {dentro ? estrelas : null}
        {bochechas}
        {olhos}
        {a.olhos === 'sono' && feliz < 0.5 ? (
          <Path d={`${ZE(128, olhoY - 26, 1.2)}${ZE(141, olhoY - 38, 0.8)}`} stroke={`url(#ey${id})`} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.6 + 0.2 * Math.sin(t * 2)} />
        ) : null}
        {enfeite}
      </G>
      {!atras && !dentro ? estrelas : null}
      {festa}
    </>
  );
}
