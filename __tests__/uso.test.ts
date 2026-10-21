/* Medição de uso do app: os nomes que o painel do administrador lê. */
import { abaDoPainel, agenteDoApp, deveEnviarErro, plataformaDoApp, versaoDoApp } from '../src/dados/uso-regras';

describe('medição de uso', () => {
  test('as abas do app usam os nomes que o painel já conhece do PWA', () => {
    expect(abaDoPainel('/')).toBe('home');
    expect(abaDoPainel('/dinheiro')).toBe('bills');
    expect(abaDoPainel('/compras')).toBe('shop');
    expect(abaDoPainel('/casa')).toBe('placar');
    expect(abaDoPainel('/eu')).toBe('eu');
    expect(abaDoPainel('/mercado')).toBe('mercado');
  });

  test('versão e aparelho do app ficam separados dos do site', () => {
    expect(versaoDoApp('1.0.3')).toBe('app-1.0.3');
    expect(versaoDoApp(null)).toBe('app-?');
    expect(plataformaDoApp('ios')).toBe('app-ios');
    expect(plataformaDoApp('android')).toBe('app-android');
  });

  test('o painel reconhece o aparelho pelo texto do erro', () => {
    expect(agenteDoApp('ios', '18.1', '1.0.0')).toMatch(/iPhone/);
    expect(agenteDoApp('android', 34, '1.0.0')).toMatch(/Android/);
  });

  test('erro repetido não vai de novo, e no máximo 5', () => {
    const vistos = new Set<string>();
    expect(deveEnviarErro(vistos, 'a')).toBe(true);
    expect(deveEnviarErro(vistos, 'a')).toBe(false);
    ['b', 'c', 'd', 'e'].forEach(m => deveEnviarErro(vistos, m));
    expect(deveEnviarErro(vistos, 'f')).toBe(false);
  });
});
