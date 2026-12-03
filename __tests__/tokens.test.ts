/* Tokens: a lista do Tailwind é a mesma do app, toda paleta tem todas as cores, e o texto sobre a cor de destaque
   passa no contraste AA (4,5:1) nos dois temas e nas 6 paletas. */
import { coresH2 } from '../src/tema/h2';
import { CORES, DALTONISMO, PALETAS, coresDe, degradeDe, type Cor, type Modo, type Paleta } from '../src/tema/tokens';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { CORES: LISTA_TAILWIND } = require('../src/tema/cores-lista');

const lum = (hex: string) => {
  const n = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map(i => parseInt(n.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('a lista do Tailwind é igual à do app', () => {
  expect(LISTA_TAILWIND).toEqual([...CORES]);
});

const MODOS: Modo[] = ['claro', 'escuro'];
describe.each(MODOS)('tema %s', modo => {
  test.each(PALETAS.map(p => p.id))('paleta %s: todas as cores e contraste AA', paleta => {
    const c = coresDe(modo, paleta);
    for (const k of CORES) expect(c[k]).toMatch(k.startsWith('vidro') ? /^#[0-9a-fA-F]{8}$/ : /^#[0-9a-fA-F]{6}$/);
    expect(c.destaque).toBe(PALETAS.find(p => p.id === paleta)![modo]);
    expect(contraste(c.destaque, c.background)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.destaque, c.card)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.primary, c['primary-foreground'])).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.foreground, c.background)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c['muted-foreground'], c.card)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c['secondary-foreground'], c.secondary)).toBeGreaterThanOrEqual(4.5);
    /* a bolinha da chave (primary-foreground) sobre o trilho ligado e o desligado: 3:1 (componente de interface) */
    expect(contraste(c['primary-foreground'], c.input)).toBeGreaterThanOrEqual(3);
  });
});

/* AA no resto do tema (Gus 01/11): texto normal 4,5:1, texto grande (o nome do alto, o número do cartão) 3:1, e o que se toca ou
   desenha informação (borda do campo, círculo de marcar, barra, anel, ícone) 3:1 sobre o fundo, o cartão e a trilha */
const PARES = MODOS.flatMap(m => PALETAS.map(p => [m, p.id] as [Modo, Paleta]));
/* os brasões das ligas: o cristal e a coroa 3:1 sobre o fundo e o cartão */
describe.each(MODOS)('brasões das ligas no tema %s', modo => {
  it('contraste', () => {
    const c = coresDe(modo, 'indigo');
    for (let i = 0; i < 10; i++) {
      const k = `liga-${i}` as Cor;
      expect(contraste(c[k], c.background)).toBeGreaterThanOrEqual(3);
      expect(contraste(c[k], c.card)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe.each(PARES)('AA no tema %s, paleta %s', (modo, paleta) => {
  const c = coresDe(modo, paleta);
  const fundos = [c.background, c.card, c.capa];
  test('texto normal: cinza e texto sobre o fundo, o cartão e o brilho do alto', () => {
    for (const f of [...fundos, c['luz-1'], c['luz-2'], c['luz-3']]) {
      expect(contraste(c.foreground, f)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c['muted-foreground'], f)).toBeGreaterThanOrEqual(4.5);
    }
  });
  test('texto grande: o nome do alto sobre o fundo e o brilho', () => {
    for (const f of [c.background, c['luz-1'], c['luz-2'], c['luz-3']]) expect(contraste(c.nome, f)).toBeGreaterThanOrEqual(3);
  });
  test('borda do que se toca (input) sobre o fundo e o cartão', () => {
    for (const f of fundos) expect(contraste(c.input, f)).toBeGreaterThanOrEqual(3);
  });
  test('gráfico, pessoa e brilho: 3:1 sobre o fundo, o cartão e a trilha', () => {
    const cores = ['grafico-1', 'grafico-2', 'grafico-3', 'grafico-4', 'grafico-5', 'premio', 'brilho-1', 'brilho-2', 'brilho-3', 'brilho-4',
      'pessoa-1', 'pessoa-2', 'pessoa-3', 'pessoa-4', 'pessoa-5', 'pessoa-6'] as const;
    for (const k of cores) for (const f of [...fundos, c.muted]) expect(contraste(c[k], f)).toBeGreaterThanOrEqual(3);
  });
  test('o + do cartão na cor dele, sobre o fundo suave da mesma cor (14% no claro, 18% no escuro)', () => {
    const mistura = (x: string, f: string, t: number) =>
      '#' + [1, 3, 5].map(i => Math.round(parseInt(x.slice(i, i + 2), 16) * t + parseInt(f.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');
    for (const k of ['grafico-1', 'grafico-2', 'grafico-3', 'grafico-4'] as const)
      expect(contraste(c[k], mistura(c[k], c.card, modo === 'escuro' ? 0.18 : 0.14))).toBeGreaterThanOrEqual(3);
  });
});

/* daltonismo: as cores de estado passam no AA sobre o fundo e o cartão, o texto do botão de excluir também,
   e as três ficam diferentes entre si (é para isso que a opção existe) */
describe.each(MODOS)('daltonismo no tema %s', modo => {
  test.each(DALTONISMO.map(d => d.id))('%s', cvd => {
    const c = coresDe(modo, 'indigo', cvd);
    for (const k of ['success', 'warning', 'destructive'] as const) {
      expect(contraste(c[k], c.background)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c[k], c.card)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contraste(c['destructive-foreground'], c.destructive)).toBeGreaterThanOrEqual(4.5);
    expect(new Set([c.success, c.warning, c.destructive]).size).toBe(3);
    if (cvd === 'off') expect(c).toEqual(coresDe(modo, 'indigo'));
    else expect(c.success).not.toBe(coresDe(modo, 'indigo').success);
  });
});

/* um tema só (Gus 01/11): a cor de destaque troca o botão, o ícone e o que era do índigo; o estado (feito, atenção, atrasado) fica igual */
describe.each(PARES)('cor de destaque no tema %s, paleta %s', (modo, paleta) => {
  test('vai no botão, no ícone das tarefas, no anel e no primeiro cartão; o estado não muda', () => {
    const c = coresDe(modo, paleta), base = coresDe(modo, 'indigo');
    for (const k of ['primary', 'ring', 'grafico-1', 'pessoa-1'] as const) expect(c[k]).toBe(c.destaque);
    /* no Índigo, o nome e o brilho ficam nos tons próprios do índigo (AA sobre a luz do alto) */
    if (paleta !== 'indigo') for (const k of ['nome', 'brilho-1', 'brilho-2'] as const) expect(c[k]).toBe(c.destaque);
    for (const k of ['success', 'warning', 'destructive', 'background', 'card', 'foreground'] as const) expect(c[k]).toBe(base[k]);
    expect(degradeDe(c, 'grafico-1')).toEqual([c.destaque, c.destaque]);
  });
});

/* Homya 2 (Gus, 03/12): o tema próprio da área fechada (obsidiana e prata, só escuro) passa no mesmo AA */
describe('tema do Homya 2', () => {
  const c = coresH2();
  test('todas as cores e contraste AA', () => {
    for (const k of CORES) expect(c[k]).toMatch(k.startsWith('vidro') ? /^#[0-9a-fA-F]{8}$/ : /^#[0-9a-fA-F]{6}$/);
    for (const f of [c.background, c.card, c.capa]) {
      expect(contraste(c.foreground, f)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c['muted-foreground'], f)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c.destaque, f)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c.input, f)).toBeGreaterThanOrEqual(3);
      expect(contraste(c.exemplo, f)).toBeGreaterThanOrEqual(3);
    }
    expect(contraste(c.primary, c['primary-foreground'])).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c['secondary-foreground'], c.secondary)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c['primary-foreground'], c.input)).toBeGreaterThanOrEqual(3);
    for (const k of ['success', 'warning', 'destructive'] as Cor[]) expect(contraste(c[k], c.card)).toBeGreaterThanOrEqual(4.5);
  });
});
