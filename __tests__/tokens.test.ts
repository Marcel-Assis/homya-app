/* Tokens: a lista do Tailwind é a mesma do app, toda paleta tem todas as cores, e o texto sobre a cor de destaque
   passa no contraste AA (4,5:1) nos dois temas e nas 6 paletas. */
import { CORES, DALTONISMO, PALETAS, TEMAS_COR, coresDe, degradeDe, type Modo } from '../src/tema/tokens';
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

/* temas de cor (Eu › Aparência › Cores): a mesma estrutura do Homya, com as cores próprias. O destaque passa no AA, o texto do
   botão principal passa no início do degradê (onde fica o texto), e os quatro degradês do gráfico saem das cores do tema */
describe.each(MODOS)('temas de cor no tema %s', modo => {
  test.each(TEMAS_COR.map(t => t.id))('%s', id => {
    const t = TEMAS_COR.find(x => x.id === id)!;
    const c = coresDe(modo, 'indigo', 'off', id);
    for (const k of CORES) expect(c[k]).toMatch(k.startsWith('vidro') ? /^#[0-9a-fA-F]{8}$/ : /^#[0-9a-fA-F]{6}$/);
    expect(contraste(c.destaque, c.background)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.destaque, c.card)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.primary, c['primary-foreground'])).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c['secondary-foreground'], c.secondary)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c[t.tinta], c['brilho-1'])).toBeGreaterThanOrEqual(4.5);
    expect(degradeDe(c, 'grafico-1')).toEqual([t.brilho[0], t.brilho[1]]);
    expect(degradeDe(c, 'grafico-2')).toEqual([t.brilho[1], t.brilho[3]]);
    if (id === 'homya') expect(c).toEqual(coresDe(modo, 'indigo'));
  });
});
