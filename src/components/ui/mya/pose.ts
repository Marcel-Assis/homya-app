/* A Mya (Gus, 10/12/2026): o jeito dela em cada instante. Função pura, sem desenho: dado o momento (Esperando, Ouvindo, Pensando,
   Respondendo, Pronto) e os segundos desde que ele começou, devolve a pose (onde o corpo está, a altura dos olhos, onde está o brilho...).
   O desenho (Mya.tsx) só lê a pose. Os números vieram do protótipo aprovado (project-files/redesenho/etapa1/fonte/mya-lib.js, print 9).
   Ao trocar de momento, a pose desliza da anterior para a nova em MISTURA_S, para nada "pular". */

export type MomentoMya = 'esperando' | 'ouvindo' | 'pensando' | 'respondendo' | 'pronto';
export const MOMENTOS_MYA: MomentoMya[] = ['esperando', 'ouvindo', 'pensando', 'respondendo', 'pronto'];
export const NOME_DO_MOMENTO: Record<MomentoMya, string> = {
  esperando: 'Esperando',
  ouvindo: 'Ouvindo',
  pensando: 'Pensando',
  respondendo: 'Respondendo',
  pronto: 'Pronto',
};

export type Pose = {
  /* o corpo: subida (by), esticar (sx, sy) e inclinação em graus */
  by: number; sx: number; sy: number; inclina: number;
  /* os olhos: altura, largura, para onde olham (lx, ly) e o quanto viraram sorriso (feliz, 0 a 1) */
  olhoA: number; olhoL: number; lx: number; ly: number; feliz: number;
  /* o brilho (a estrela de 4 pontas): posição, tamanho, giro; orbita = dando voltas; frente = passa na frente do corpo */
  bx: number; by2: number; bt: number; bg: number; orbita: number; frente: number;
  /* a luz embaixo (0 a 1), as ondas de quem ouve (0 a 1) e o estouro do Pronto (-1 = sem; 0 a 1 = abrindo) */
  luz: number; ondas: number; estouro: number;
};

export const MISTURA_S = 0.55;
/* o Pronto dura isto; depois ela volta sozinha a Esperando */
export const DURACAO_DO_PRONTO_S = 2.4;

const PI = Math.PI;
const S = Math.sin;
export const suave = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

/* piscar: fica aberto e fecha rápido a cada `per` segundos */
export function piscar(t: number, per = 2.7, desloca = 0.4) {
  const m = (t + desloca) % per;
  return m < 0.16 ? Math.abs(Math.cos((m / 0.16) * PI)) : 1;
}

const BASE: Pose = {
  by: 0, sx: 1, sy: 1, inclina: 0, olhoA: 22, olhoL: 9, lx: 0, ly: 0, feliz: 0,
  bx: 100, by2: 36, bt: 1, bg: 0, orbita: 0, frente: 1, luz: 0.55, ondas: 0, estouro: -1,
};

function bruta(m: MomentoMya, t: number): Pose {
  const p: Pose = { ...BASE };
  if (m === 'esperando') {
    /* respira devagar e pisca de vez em quando */
    const r = S((2 * PI * t) / 3.2);
    Object.assign(p, { by: r * 2.2, sy: 1 + r * 0.018, sx: 1 - r * 0.012, olhoA: 22 * piscar(t), bt: 1 + 0.07 * S((2 * PI * t) / 1.6), bg: 4 * r, by2: 36 + r * 1.5 });
  } else if (m === 'ouvindo') {
    /* inclina a cabeça, abre os olhos e o brilho pulsa */
    const q = 0.5 + 0.5 * S(2 * PI * t * 1.6);
    Object.assign(p, { by: -3, inclina: -7, olhoA: 26 * piscar(t, 3.1, 1.5), olhoL: 10.5, ly: -2, bt: 1.08 + 0.14 * q, luz: 0.55 + 0.35 * q, ondas: 1, bx: 104, by2: 34 });
  } else if (m === 'pensando') {
    /* olha para cima e o brilho dá voltas ao redor dela */
    const a = (2 * PI * t) / 1.5;
    Object.assign(p, {
      lx: 6 * S((2 * PI * t) / 2.4), ly: -6, olhoA: 17, inclina: 3 * S((2 * PI * t) / 2.4), orbita: 1,
      bx: 100 + 72 * Math.cos(a), by2: 86 + 20 * S(a), bt: 0.62, bg: t * 220, frente: S(a) > 0 ? 1 : 0, luz: 0.75, by: 1.5 * S(a),
    });
  } else if (m === 'respondendo') {
    /* os olhos acompanham o ritmo e o brilho cintila */
    const q = Math.abs(S(2 * PI * t * 2.1));
    Object.assign(p, { by: -q * 4.5, sy: 1 - q * 0.03, sx: 1 + q * 0.02, olhoA: 20 + 5 * Math.abs(S(2 * PI * t * 3.3)), ly: -1, bt: 1 + 0.22 * Math.abs(S(2 * PI * t * 3)), bg: t * 60, luz: 0.6 + 0.3 * q });
  } else {
    /* pronto: dá um pulinho, sorri com os olhos e o brilho estoura */
    const pulo = t < 0.65 ? S((PI * t) / 0.65) : 0;
    const pouso = t > 0.65 && t < 0.95 ? S((PI * (t - 0.65)) / 0.3) : 0;
    Object.assign(p, {
      by: -20 * pulo + 3 * pouso, sy: 1 + 0.06 * pulo - 0.08 * pouso, sx: 1 - 0.04 * pulo + 0.08 * pouso, feliz: suave(t / 0.25),
      bt: 1.25 - 0.25 * suave((t - 0.6) / 0.8), bg: t < 1.2 ? t * 300 : 360, estouro: t < 1.4 ? t / 1.4 : -1, luz: 0.9, by2: 36 - 16 * pulo,
    });
  }
  return p;
}

const NAO_MISTURA = new Set<keyof Pose>(['estouro', 'frente']);
export function misturar(de: Pose, para: Pose, w: number): Pose {
  const r = { ...para };
  for (const k of Object.keys(para) as (keyof Pose)[]) {
    if (!NAO_MISTURA.has(k)) r[k] = de[k] + (para[k] - de[k]) * w;
  }
  return r;
}

/* a pose num momento, `t` segundos depois que ele começou. `antes` (o momento anterior e quanto tempo ele durou) faz a passagem suave.
   O Pronto, depois de DURACAO_DO_PRONTO_S, volta sozinho a Esperando (com a mesma passagem suave) */
export function pose(m: MomentoMya, t: number, antes?: { momento: MomentoMya; durou: number }): Pose {
  if (m === 'pronto' && t > DURACAO_DO_PRONTO_S) {
    return pose('esperando', t - DURACAO_DO_PRONTO_S, { momento: 'pronto', durou: DURACAO_DO_PRONTO_S });
  }
  const atual = bruta(m, t);
  if (!antes || t >= MISTURA_S) return atual;
  const anterior = bruta(antes.momento, antes.durou + t);
  const w = suave(t / MISTURA_S);
  const r = misturar(anterior, atual, w);
  /* saindo do Pensando, o brilho termina a volta pela frente */
  if (antes.momento === 'pensando') r.frente = 1;
  return r;
}

/* O jeito de se mexer (Sua Mya, lote 2, Gus 10/12/2026): muda só a força do movimento, nunca o sentido de cada momento
   (o brilho continua dando voltas no Pensando, as ondas continuam no Ouvindo). Calma = como sempre foi.
   - animada: respira mais forte e, esperando, dá um pulinho a cada PULINHO_S segundos; o brilho gira devagar o tempo todo.
   - quietinha: quase parada (um terço do movimento do corpo), sem pulinho; bom para quem se distrai fácil. */
export type JeitoDeMexer = 'calma' | 'animada' | 'quietinha';
export const PULINHO_S = 4;
export function comJeito(p: Pose, jeito: JeitoDeMexer, m: MomentoMya, t: number): Pose {
  if (jeito === 'calma') return p;
  const r = { ...p };
  if (jeito === 'quietinha') {
    r.by = p.by / 3;
    r.sx = 1 + (p.sx - 1) / 3;
    r.sy = 1 + (p.sy - 1) / 3;
    r.inclina = p.inclina / 3;
    return r;
  }
  r.by = p.by * 1.5;
  if (m === 'esperando') {
    const f = (t % PULINHO_S) / 0.5;
    if (f < 1) {
      const pulo = S(PI * f);
      r.by -= 10 * pulo;
      r.sy = p.sy + 0.04 * pulo;
      r.sx = p.sx - 0.03 * pulo;
    }
    if (!p.orbita) r.bg = p.bg + t * 40;
  }
  return r;
}

/* O humor do dia (a energia da Mya, Gus 13/12/2026, DEC-M-172): muda só a cara dela enquanto espera, nunca o sentido dos outros
   momentos (falando, ela fala como sempre). Nunca triste: com sono os olhos ficam meio fechados; radiante, sorrindo com os olhos.
   Acordou = como ela sempre foi. As regras de quando cada um vale moram em src/dados/regras/energiaMya.ts. */
export type HumorMya = 'sonolenta' | 'acordou' | 'animada' | 'radiante' | 'dormindo';
export function comHumor(p: Pose, humor: HumorMya | null | undefined, m: MomentoMya): Pose {
  if (!humor || humor === 'acordou' || m !== 'esperando') return p;
  const r = { ...p };
  if (humor === 'sonolenta') {
    r.olhoA = p.olhoA * 0.32;
    r.ly = p.ly + 3;
    r.by = p.by + 2;
    r.luz = p.luz * 0.7;
  } else if (humor === 'dormindo') {
    r.olhoA = Math.min(p.olhoA, 2);
    r.ly = p.ly + 4;
    r.by = p.by + 3;
    r.sx = p.sx + 0.02;
    r.sy = p.sy - 0.03;
    r.luz = p.luz * 0.45;
  } else if (humor === 'animada') {
    r.olhoA = p.olhoA * 1.12;
    r.olhoL = p.olhoL * 1.15;
    r.ly = p.ly - 1;
    r.by = p.by - 2;
    r.luz = Math.min(1, p.luz + 0.15);
  } else {
    r.feliz = Math.max(p.feliz, 1);
    r.luz = Math.min(1, p.luz + 0.3);
  }
  return r;
}
