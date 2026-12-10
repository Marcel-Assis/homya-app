/* A meta de água pelo peso (35 ml por kg) no formulário do hábito de água */
import { litros, mlDoTexto, pesoConhecido, sugestaoAgua } from '@/dados/regras/habitos/agua';

describe('meta de água pelo peso', () => {
  it('35 ml por kg, de 250 em 250 ml', () => {
    expect(sugestaoAgua(70)).toBe(2500);
    expect(sugestaoAgua(64)).toBe(2250);
    expect(sugestaoAgua(100)).toBe(3500);
  });
  it('peso fora do normal não sugere nada', () => {
    expect(sugestaoAgua(null)).toBe(0);
    expect(sugestaoAgua(20)).toBe(0);
    expect(sugestaoAgua(300)).toBe(0);
  });
  it('nunca passa de 6 L', () => expect(sugestaoAgua(200)).toBe(6000));
  it('litros sem arredondar', () => {
    expect(litros(2250)).toBe('2,25 L');
    expect(litros(2000)).toBe('2 L');
  });
  it('o peso vem do corpo da minha dieta, não da dos outros', () => {
    const h = [
      { kind: 'diet', created_by: 'b', cfg: { body: { kg: 90 } } },
      { kind: 'water', created_by: 'a', cfg: null },
      { kind: 'diet', created_by: 'a', cfg: { body: { kg: 72.5 } } },
    ];
    expect(pesoConhecido(h, 'a')).toBe(72.5);
    expect(pesoConhecido(h, 'c')).toBeNull();
  });
  it('meta escrita à mão: litros ou ml', () => {
    expect(mlDoTexto('2,7')).toBe(2700);
    expect(mlDoTexto('2.5')).toBe(2500);
    expect(mlDoTexto('2700')).toBe(2700);
    expect(mlDoTexto('')).toBe(0);
    expect(mlDoTexto('abc')).toBe(0);
  });
});
