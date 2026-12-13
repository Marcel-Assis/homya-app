/* Atualize o Homya (DEC-M-175): só bloqueia o app instalado num build abaixo do mínimo; na dúvida, nunca bloqueia. */
import { LOJA, lerVersaoMinima, numeroDoBuild, precisaAtualizar } from '@/dados/regras/atualizar';

describe('precisaAtualizar', () => {
  it('Android abaixo do mínimo vê a tela; igual ou acima, não', () => {
    expect(precisaAtualizar('android', 22, { android: 23 })).toBe(true);
    expect(precisaAtualizar('android', 23, { android: 23 })).toBe(false);
    expect(precisaAtualizar('android', 40, { android: 23 })).toBe(false);
  });
  it('cada aparelho com o seu número: o do Android não vale para o iPhone', () => {
    expect(precisaAtualizar('ios', 5, { android: 23 })).toBe(false);
    expect(precisaAtualizar('ios', 5, { ios: 6 })).toBe(true);
  });
  it('a web nunca é bloqueada', () => {
    expect(precisaAtualizar('web', 1, { android: 99, ios: 99 })).toBe(false);
  });
  it('sem mínimo ou sem saber o build, não bloqueia', () => {
    expect(precisaAtualizar('android', 1, {})).toBe(false);
    expect(precisaAtualizar('android', null, { android: 23 })).toBe(false);
  });
});

describe('lerVersaoMinima e numeroDoBuild', () => {
  it('limpa o que vem do banco', () => {
    expect(lerVersaoMinima({ android: 23, ios: null })).toEqual({ android: 23, ios: null });
    expect(lerVersaoMinima({ android: '23', ios: 2.5 })).toEqual({ android: null, ios: null });
    expect(lerVersaoMinima(null)).toEqual({});
    expect(lerVersaoMinima([1])).toEqual({});
  });
  it('o build do aparelho vira número; estranho vira null', () => {
    expect(numeroDoBuild('23')).toBe(23);
    expect(numeroDoBuild(' 7 ')).toBe(7);
    expect(numeroDoBuild('1.0.1')).toBeNull();
    expect(numeroDoBuild(null)).toBeNull();
    expect(numeroDoBuild('0')).toBeNull();
  });
});

describe('links da loja', () => {
  it('Play Store, teste fechado e App Store do app.homya', () => {
    expect(LOJA.android).toBe('https://play.google.com/store/apps/details?id=app.homya');
    expect(LOJA.androidTeste).toBe('https://play.google.com/apps/testing/app.homya');
    expect(LOJA.ios).toMatch(/^https:\/\/apps\.apple\.com\/app\/id\d+$/);
  });
});
