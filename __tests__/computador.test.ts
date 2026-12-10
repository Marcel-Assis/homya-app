/* O Homya no computador (Gus 10/12/2026, DEC-M-077): quando a web vira "computador" e as teclas de atalho do menu da lateral. */
import { ehComputador, margemDaColuna, teclaDeAtalho, LARGURA_DO_COMPUTADOR, LARGURA_DO_CONTEUDO, LARGURA_DO_MENU_LATERAL } from '@/tema/largura';

describe('ehComputador', () => {
  it('só na web e a partir de 1024 px', () => {
    expect(ehComputador(1440, 'web')).toBe(true);
    expect(ehComputador(LARGURA_DO_COMPUTADOR, 'web')).toBe(true);
    expect(ehComputador(LARGURA_DO_COMPUTADOR - 1, 'web')).toBe(false);
    expect(ehComputador(390, 'web')).toBe(false);
  });
  it('o app instalado nunca muda, nem num tablet largo', () => {
    expect(ehComputador(1366, 'ios')).toBe(false);
    expect(ehComputador(1366, 'android')).toBe(false);
  });
});

describe('margemDaColuna', () => {
  it('centra a coluna na área à direita do menu', () => {
    const m = margemDaColuna(1440, 16);
    expect(m * 2 + LARGURA_DO_CONTEUDO + LARGURA_DO_MENU_LATERAL).toBe(1440);
  });
  it('nunca fica abaixo da margem mínima', () => {
    expect(margemDaColuna(1024, 16)).toBe(28);
    expect(margemDaColuna(900, 16)).toBe(16);
  });
});

describe('teclaDeAtalho', () => {
  it('N cria e / chama a Mya', () => {
    expect(teclaDeAtalho({ key: 'n' })).toBe('criar');
    expect(teclaDeAtalho({ key: 'N' })).toBe('criar');
    expect(teclaDeAtalho({ key: '/' })).toBe('mya');
    expect(teclaDeAtalho({ key: 'x' })).toBeNull();
  });
  it('não rouba o que se digita num campo', () => {
    expect(teclaDeAtalho({ key: 'n', target: { tagName: 'INPUT' } })).toBeNull();
    expect(teclaDeAtalho({ key: '/', target: { tagName: 'TEXTAREA' } })).toBeNull();
    expect(teclaDeAtalho({ key: 'n', target: { tagName: 'DIV', isContentEditable: true } })).toBeNull();
  });
  it('não rouba os atalhos do navegador (Ctrl+N, Cmd+N)', () => {
    expect(teclaDeAtalho({ key: 'n', ctrlKey: true })).toBeNull();
    expect(teclaDeAtalho({ key: 'n', metaKey: true })).toBeNull();
    expect(teclaDeAtalho({ key: 'n', altKey: true })).toBeNull();
  });
});
