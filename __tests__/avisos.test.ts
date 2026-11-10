import { bytesDaChave, CHAVE_DO_PUSH_WEB, destinoDoAviso, tokenValido, webPushDoAparelho } from '@/dados/regras/avisos';

const CASA = '0f8fad5b-d9cb-469f-a165-70867728950e';

describe('destino do aviso', () => {
  it('leva cada aba do PWA para a do app novo', () => {
    expect(destinoDoAviso('./?aba=compras').rota).toBe('/compras');
    expect(destinoDoAviso('./?aba=contas').rota).toBe('/dinheiro');
    expect(destinoDoAviso('./?aba=objetivos').rota).toBe('/eu');
    expect(destinoDoAviso('./?aba=placar&mural=1').rota).toBe('/casa');
    expect(destinoDoAviso('./?aba=tarefas').rota).toBe('/');
  });
  it('sem aba, aba que não existe ou sem endereço, abre o Hoje', () => {
    expect(destinoDoAviso('./')).toEqual({ rota: '/', casa: null });
    expect(destinoDoAviso('./?novidades=1').rota).toBe('/');
    expect(destinoDoAviso('./?aba=xyz').rota).toBe('/');
    expect(destinoDoAviso(undefined)).toEqual({ rota: '/', casa: null });
  });
  it('lê a casa do aviso (quem tem mais de uma casa)', () => {
    expect(destinoDoAviso(`./?aba=compras&casa=${CASA}`)).toEqual({ rota: '/compras', casa: CASA });
    expect(destinoDoAviso(`./?casa=${CASA}`)).toEqual({ rota: '/', casa: CASA });
    expect(destinoDoAviso('./?casa=nao-e-casa').casa).toBeNull();
  });
});

describe('código do aparelho', () => {
  it('aceita só o formato da Expo', () => {
    expect(tokenValido('ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]')).toBe(true);
    expect(tokenValido('ExpoPushToken[abc]')).toBe(true);
    expect(tokenValido('https://fcm.googleapis.com/x')).toBe(false);
    expect(tokenValido('ExponentPushToken[]')).toBe(false);
    expect(tokenValido(null)).toBe(false);
  });
});

describe('avisos na web', () => {
  it('a chave do push vira os 65 bytes da chave pública', () => {
    const b = bytesDaChave(CHAVE_DO_PUSH_WEB);
    expect(b.length).toBe(65);
    expect(b[0]).toBe(4); // ponto não comprimido da curva P-256
  });
  it('no iPhone pelo Safari pede a Tela de Início; com o Web Push, liga', () => {
    expect(webPushDoAparelho({ temPush: false, iphone: true, instalado: false })).toBe('instalar');
    expect(webPushDoAparelho({ temPush: true, iphone: true, instalado: true })).toBe('pode');
    expect(webPushDoAparelho({ temPush: true, iphone: false, instalado: false })).toBe('pode');
    expect(webPushDoAparelho({ temPush: false, iphone: false, instalado: false })).toBe('nao');
  });
});
