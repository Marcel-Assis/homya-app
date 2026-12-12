/* A Mya arrastável (Gus 12/12/2026, DEC-M-098): começa em cima à direita, gruda no canto mais perto ao soltar e guarda a altura
   como fração da faixa livre */
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(async () => null), setItem: jest.fn(async () => {}) }));
import { LUGAR_PADRAO_DA_MYA, MARGEM_DA_MYA, faixaDaMya, lugarAoSoltar, lugarGuardado, posicaoDaMya } from '@/components/ui/lugarDaMya';

const faixa = faixaDaMya(844, 100, 160, 56);

describe('Mya arrastável', () => {
  it('começa em cima à direita', () => {
    expect(LUGAR_PADRAO_DA_MYA).toEqual({ lado: 'dir', alto: 0 });
    expect(posicaoDaMya(LUGAR_PADRAO_DA_MYA, 390, faixa, 56)).toEqual({ x: 390 - MARGEM_DA_MYA - 56, y: 100 });
  });
  it('a faixa vai de baixo do sino até acima do +', () => {
    expect(faixa).toEqual({ min: 100, max: 844 - 160 - 56 });
    expect(faixaDaMya(200, 100, 160, 56)).toEqual({ min: 100, max: 100 });
  });
  it('ao soltar, gruda no lado do meio da Mya e guarda a altura na faixa', () => {
    expect(lugarAoSoltar(120, 100, 390, faixa, 56)).toEqual({ lado: 'esq', alto: 0 });
    expect(lugarAoSoltar(200, faixa.max, 390, faixa, 56)).toEqual({ lado: 'dir', alto: 1 });
    expect(lugarAoSoltar(300, 2000, 390, faixa, 56).alto).toBe(1);
    expect(lugarAoSoltar(300, -50, 390, faixa, 56).alto).toBe(0);
    const meio = lugarAoSoltar(10, (faixa.min + faixa.max) / 2, 390, faixa, 56);
    expect(meio.lado).toBe('esq');
    expect(meio.alto).toBeCloseTo(0.5);
  });
  it('a altura vale em qualquer tela (fração da faixa)', () => {
    const l = { lado: 'esq' as const, alto: 0.5 };
    const outra = faixaDaMya(700, 80, 140, 56);
    expect(posicaoDaMya(l, 360, outra, 56)).toEqual({ x: MARGEM_DA_MYA, y: 80 + 0.5 * (outra.max - outra.min) });
  });
  it('o que foi guardado errado volta ao padrão', () => {
    expect(lugarGuardado(null)).toBeNull();
    expect(lugarGuardado('nada')).toBeNull();
    expect(lugarGuardado('{"lado":"cima","alto":0.2}')).toBeNull();
    expect(lugarGuardado('{"lado":"esq","alto":7}')).toEqual({ lado: 'esq', alto: 1 });
  });
});
