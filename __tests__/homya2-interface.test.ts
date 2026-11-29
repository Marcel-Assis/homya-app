import { temasLab } from '../src/homya2/tema/tokens';
import { modulosLab } from '../src/homya2/lab/modulos';
function luminancia(cor: string): number {
  const canais = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return canais[0] * 0.2126 + canais[1] * 0.7152 + canais[2] * 0.0722;
}
function contraste(a: string, b: string): number {
  const l = [luminancia(a), luminancia(b)].sort((x,y) => y-x);
  return (l[0]+0.05)/(l[1]+0.05);
}
describe('tokens e catálogo do Lab', () => {
  for (const [modo, c] of Object.entries(temasLab)) {
    it('contraste AA dos pares de texto e borda em ' + modo, () => {
      for (const fundo of [c.fundo,c.superficie]) {
        expect(contraste(c.texto,fundo)).toBeGreaterThanOrEqual(4.5);
        expect(contraste(c.suave,fundo)).toBeGreaterThanOrEqual(4.5);
        expect(contraste(c.borda,fundo)).toBeGreaterThanOrEqual(3);
      }
      expect(contraste(c.sobreDestaque,c.destaque)).toBeGreaterThanOrEqual(4.5);
    });
  }
  it('mantém identificadores estáveis e únicos no painel', () => {
    expect(new Set(modulosLab.map(m => m.id)).size).toBe(modulosLab.length);
    expect(modulosLab.map(m => m.id)).toEqual(['hoje','plugins','inteligencia','tema','dados','diagnostico']);
  });
});
