import { OLHAR_NA_PAGINA, olharDaRolagem } from '@/components/ui/mya/olhar';

describe('a Mya flutuante olha para a página e segue a rolagem', () => {
  it('parada, olha para a página (à esquerda dela)', () => {
    expect(olharDaRolagem(300, 300)).toEqual(OLHAR_NA_PAGINA);
    expect(OLHAR_NA_PAGINA.x).toBeLessThan(0);
  });
  it('rolando para baixo, o conteúdo sobe e ela olha para cima', () => {
    expect(olharDaRolagem(100, 110).y).toBeLessThan(0);
  });
  it('rolando para cima, ela olha para baixo', () => {
    expect(olharDaRolagem(110, 100).y).toBeGreaterThan(0);
  });
  it('rolagem rápida não passa do limite', () => {
    expect(olharDaRolagem(0, 500).y).toBe(-1);
    expect(olharDaRolagem(500, 0).y).toBe(1);
  });
});
