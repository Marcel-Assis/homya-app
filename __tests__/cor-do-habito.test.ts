/* As cores do hábito (CORES_DO_HABITO): a escolha da cor saiu do formulário (DEC-M-201), mas as cores seguem nos desenhos do hábito.
   Toda cor da lista passa 3:1 sobre o cartão e sobre o fundo suave do + */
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

/* a cor do cartão e o porquê saíram do formulário (Gus 14/12/2026, DEC-M-201): ao salvar, os antigos saem da configuração */
test('o hábito salvo não guarda mais a cor nem o porquê', () => {
  const g = { id: 'h1', kind: 'read', title: 'Leitura', target: 20, unit: 'páginas', period: 'day', cfg: { cor: 'grafico-2', why: 'Para dormir melhor' } } as unknown as Habito;
  const f = formDe(g);
  expect(f).not.toHaveProperty('cor');
  expect(f).not.toHaveProperty('why');
  const r = montarHabito({ ...f, pages: '20' }, g, false, '2026-11-01');
  if ('erro' in r) throw new Error(String(r.erro));
  const cfg = (r.row.cfg ?? {}) as Record<string, unknown>;
  expect(cfg.cor).toBeUndefined();
  expect(cfg.why).toBeUndefined();
  expect(corDoHabito('destructive')).toBeNull();
});

test('o hábito simples que só tinha a cor e o porquê salva a configuração vazia', () => {
  const g = { id: 'h2', kind: 'habit', title: 'Alongar', target: 3, unit: null, period: 'week', cfg: { cor: 'grafico-2', why: 'Para não ter dor' } } as unknown as Habito;
  const r = montarHabito(formDe(g), g, false, '2026-11-01');
  if ('erro' in r) throw new Error(String(r.erro));
  expect(r.row.cfg).toEqual({});
});

test.each(['claro', 'escuro'] as Modo[])('as cores do hábito passam no AA no tema %s', modo => {
  const c = coresDe(modo, 'indigo');
  for (const { id } of CORES_DO_HABITO) {
    expect(contraste(c[id], c.card)).toBeGreaterThanOrEqual(3);
    expect(contraste(c[id], mistura(c[id], c.card, modo === 'escuro' ? 0.18 : 0.14))).toBeGreaterThanOrEqual(3);
    expect(contraste(c.background, c[id])).toBeGreaterThanOrEqual(3);
  }
});
