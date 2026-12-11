import { olharParaAba } from '@/components/ui/mya/olhar';

describe('a Mya flutuante olha para a aba aberta', () => {
  it('olha para a esquerda e para baixo na primeira aba', () => {
    const o = olharParaAba(0, 5, 375, 44, 110);
    expect(o.x).toBeLessThan(-0.9);
    expect(o.y).toBeGreaterThan(0);
  });
  it('olha quase reto para baixo na última aba, que fica embaixo dela', () => {
    const o = olharParaAba(4, 5, 375, 44, 110);
    expect(Math.abs(o.x)).toBeLessThan(0.3);
    expect(o.y).toBeGreaterThan(0.9);
  });
  it('a direção tem tamanho 1', () => {
    const o = olharParaAba(2, 5, 375);
    expect(Math.hypot(o.x, o.y)).toBeCloseTo(1);
  });
  it('sem aba acesa, olha para a frente', () => {
    expect(olharParaAba(-1, 5, 375)).toEqual({ x: 0, y: 0 });
  });
});
