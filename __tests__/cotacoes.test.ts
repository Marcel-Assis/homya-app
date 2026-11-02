/* O painel de Cotações das Análises (fxLoad do PWA): o ouro vem por onça e vira por grama; sem dólar nem euro, nada. */
jest.mock('@/lib/guardado', () => ({ ler: async () => null, gravar: async () => true }));
jest.mock('@/dados/supabase', () => ({ supabase: {}, solto: {} }));
import { lerPainel } from '../src/dados/cotacao';

test('lê a resposta da cotação', () => {
  const p = lerPainel({ USDBRL: { bid: '5.42', pctChange: '0.3' }, BTCBRL: { bid: '612000', pctChange: '-1.1' } }, { XAUBRL: { bid: '19000', pctChange: '0.4' } }, 1);
  expect(p?.q.USD).toEqual({ v: 5.42, pct: 0.3 });
  expect(p?.q.BTC?.pct).toBe(-1.1);
  expect(p?.q.XAU?.v).toBeCloseTo(19000 / 31.1035, 4);
  expect(lerPainel({ BTCBRL: { bid: '1' } }, null)).toBeNull();
});
