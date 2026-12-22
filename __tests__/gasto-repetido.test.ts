import { gastosRepetidos, quandoFoiACompra } from '../src/dados/regras/gastoRepetido';
import type { Compra } from '../src/dados/regras/compras';
import type { Gasto } from '../src/dados/regras/dinheiro';

const g = (id: string, amount: number, day: string, extra: Partial<Gasto> = {}): Gasto =>
  ({ id, user_id: 'eu', title: 'Mercado', amount, category: 'Mercado', day, private: false, bill_id: null, ...extra }) as Gasto;
const c = (id: string, total: number, purchased_on: string, extra: Partial<Compra> = {}): Compra =>
  ({ id, purchased_on, store: 'Pão de Açúcar', total, item_count: 3, priced_count: 3, created_by: 'outro', ...extra }) as Compra;

describe('gasto que parece a compra do mercado (DEC-M-224)', () => {
  const hoje = '2026-12-22';
  it('acha o gasto com o mesmo valor perto do dia da compra', () => {
    const r = gastosRepetidos([g('a', 86.4, '2026-12-22')], [c('p', 86.4, '2026-12-21')], 'eu', hoje);
    expect(r.map(x => [x.gasto.id, x.compra.id, x.dias])).toEqual([['a', 'p', 1]]);
  });
  it('não junta valor diferente, compra longe, gasto de outro, gasto de conta nem o que a pessoa disse que é outro', () => {
    const idas = [c('p', 86.4, '2026-12-21')];
    expect(gastosRepetidos([g('a', 86.5, '2026-12-22')], idas, 'eu', hoje)).toEqual([]);
    expect(gastosRepetidos([g('a', 86.4, '2026-12-18')], idas, 'eu', hoje)).toEqual([]);
    expect(gastosRepetidos([g('a', 86.4, '2026-12-22', { user_id: 'outro' })], idas, 'eu', hoje)).toEqual([]);
    expect(gastosRepetidos([g('a', 86.4, '2026-12-22', { bill_id: 'b' })], idas, 'eu', hoje)).toEqual([]);
    expect(gastosRepetidos([g('a', 86.4, '2026-12-22')], idas, 'eu', hoje, ['a'])).toEqual([]);
  });
  it('não olha a compra "só eu" de outra pessoa nem gasto antigo', () => {
    expect(gastosRepetidos([g('a', 50, '2026-12-22')], [c('p', 50, '2026-12-22', { private: true })], 'eu', hoje)).toEqual([]);
    expect(gastosRepetidos([g('a', 50, '2026-11-30')], [c('p', 50, '2026-11-30')], 'eu', hoje)).toEqual([]);
  });
  it('cada compra casa com um gasto só', () => {
    const r = gastosRepetidos([g('a', 50, '2026-12-22'), g('b', 50, '2026-12-21')], [c('p', 50, '2026-12-22')], 'eu', hoje);
    expect(r).toHaveLength(1);
  });
  it('diz quando foi a compra', () => {
    expect(quandoFoiACompra('2026-12-22', hoje)).toBe('de hoje');
    expect(quandoFoiACompra('2026-12-21', hoje)).toBe('de ontem');
    expect(quandoFoiACompra('2026-12-19', hoje)).toBe('de sábado');
    expect(quandoFoiACompra('2026-12-03', hoje)).toBe('do dia 3');
  });
});
