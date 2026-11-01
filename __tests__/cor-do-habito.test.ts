/* A cor do cartão do hábito (Gus 01/11): a pessoa escolhe entre as CORES_DO_HABITO, fica em cfg.cor, volta no formulário,
   e uma cor fora da lista (ou vazio) volta para a automática. Toda cor da lista passa 3:1 sobre o cartão e sobre o fundo suave do + */
import { formDe, montarHabito } from '../src/dados/regras/habitos/form';
import type { Habito } from '../src/dados/regras/habitos';
import { CORES_DO_HABITO, coresDe, corDoHabito, type Modo } from '../src/tema/tokens';

const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const mistura = (x: string, f: string, t: number) =>
  '#' + [1, 3, 5].map(i => Math.round(parseInt(x.slice(i, i + 2), 16) * t + parseInt(f.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');

test('a cor escolhida fica em cfg.cor e volta no formulário', () => {
  const r = montarHabito({ kind: 'read', title: 'Leitura', pages: '20', cor: 'grafico-2' }, null, false, '2026-11-01');
  if ('erro' in r) throw new Error(String(r.erro));
  expect(r.row.cfg).toMatchObject({ cor: 'grafico-2' });
  const g = { id: 'h1', kind: 'read', title: 'Leitura', target: 20, unit: 'páginas', period: 'day', cfg: r.row.cfg } as unknown as Habito;
  expect(formDe(g).cor).toBe('grafico-2');
});

test('vazio ou cor fora da lista volta para a automática', () => {
  for (const cor of ['', 'destructive', '#FF0000']) {
    const r = montarHabito({ kind: 'read', title: 'Leitura', pages: '20', cor }, null, false, '2026-11-01');
    if ('erro' in r) throw new Error(String(r.erro));
    expect((r.row.cfg as Record<string, unknown> | undefined)?.cor).toBeUndefined();
  }
  expect(corDoHabito('destructive')).toBeNull();
});

test.each(['claro', 'escuro'] as Modo[])('as cores do hábito passam no AA no tema %s', modo => {
  const c = coresDe(modo, 'indigo');
  for (const { id } of CORES_DO_HABITO) {
    expect(contraste(c[id], c.card)).toBeGreaterThanOrEqual(3);
    expect(contraste(c[id], mistura(c[id], c.card, modo === 'escuro' ? 0.18 : 0.14))).toBeGreaterThanOrEqual(3);
    expect(contraste(c.background, c[id])).toBeGreaterThanOrEqual(3);
  }
});
