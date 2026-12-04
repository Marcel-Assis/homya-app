import { anelDe, CORES_LIVRES, escolhaValida, TONS_DO_NIVEL } from '@/components/bordas/anel';

describe('a cor do anel que a pessoa escolhe', () => {
  test('dez cores livres desde o nível 1, com códigos 201 a 210', () => {
    expect(CORES_LIVRES.map(c => c.codigo)).toEqual([201, 202, 203, 204, 205, 206, 207, 208, 209, 210]);
    for (const c of CORES_LIVRES) expect(escolhaValida(c.codigo, 1)).toBe(c.codigo);
    expect(anelDe(202, 1)).toEqual({ tipo: 'cor', token: 'anel-azul', nome: 'Azul' });
    expect(anelDe(210, 1)).toEqual({ tipo: 'aurora', nome: 'Aurora' });
  });
  test('Cobre, Prata e Ouro só no nível', () => {
    expect(TONS_DO_NIVEL.map(t => [t.codigo, t.nivel])).toEqual([[211, 1], [212, 4], [213, 7]]);
    expect(anelDe(213, 3)).toEqual({ tipo: 'tom', tom: 'cobre', nome: 'Cobre' });
    expect(escolhaValida(213, 3)).toBeNull();
    expect(anelDe(213, 7)).toEqual({ tipo: 'tom', tom: 'ouro', nome: 'Ouro' });
  });
  test('sem escolha ou com borda antiga, segue o tom do nível', () => {
    expect(anelDe(null, 5)).toEqual({ tipo: 'tom', tom: 'prata', nome: 'Prata' });
    expect(anelDe(3, 10)).toEqual({ tipo: 'tom', tom: 'casa', nome: 'Cor da casa' });
    expect(anelDe(120, null)).toBeNull();
    expect(escolhaValida(7, 9)).toBeNull();
  });
});
