import { bytesDaChave, CHAVE_DO_PUSH_WEB, DIAS_SEM_PEDIR_AVISOS, destinoDoAviso, pedidoDeAvisos, tokenValido, webPushDoAparelho } from '@/dados/regras/avisos';

const CASA = '0f8fad5b-d9cb-469f-a165-70867728950e';

describe('destino do aviso', () => {
  it('leva cada aba do PWA para a do app novo', () => {
    expect(destinoDoAviso('./?aba=compras').rota).toBe('/compras');
    expect(destinoDoAviso('./?aba=contas').rota).toBe('/financas');
    expect(destinoDoAviso('./?aba=objetivos').rota).toBe('/eu');
    expect(destinoDoAviso('./?aba=placar&mural=1').rota).toBe('/casa');
    // o resumo da semana de domingo (DEC-M-247): o Resumo na parte da casa, na semana do aviso
    expect(destinoDoAviso('./?aba=resumo&de=2026-12-21&casa=11111111-2222-3333-4444-555555555555')).toEqual({ rota: '/resumo?tipo=semana&parte=casa&de=2026-12-21', casa: '11111111-2222-3333-4444-555555555555' });
    expect(destinoDoAviso('./?aba=resumo&de=x').rota).toBe('/resumo?tipo=semana&parte=casa');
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
  it('a ideia da Mya abre a conversa com o pedido pronto; no Grátis, o Plus (DEC-M-108)', () => {
    const url = `./?aba=mya&pedido=${encodeURIComponent('Reorganiza minhas tarefas atrasadas')}&casa=${CASA}`;
    expect(destinoDoAviso(url, '7')).toEqual({ rota: '/pedir?pedido=Reorganiza%20minhas%20tarefas%20atrasadas&vez=7', casa: CASA });
    expect(destinoDoAviso(`./?aba=mya&pedido=Ler&de=eu`, '8').rota).toBe('/pedir?pedido=Ler&vez=8&de=eu');
    expect(destinoDoAviso('./?aba=mya').rota).toBe('/pedir');
    expect(destinoDoAviso('./?aba=plus').rota).toBe('/eu/plus');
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

describe('pedir para ligar as notificações', () => {
  const agora = Date.UTC(2026, 10, 12, 12);
  const base = { escolheuDesligar: false, agora };
  it('desligado sem ter escolhido: pede para ligar no Hoje e no Seu perfil', () => {
    expect(pedidoDeAvisos({ ...base, estado: 'desligado', lugar: 'hoje' })).toBe('ligar');
    expect(pedidoDeAvisos({ ...base, estado: 'desligado', lugar: 'perfil' })).toBe('ligar');
  });
  it('quem desligou na chave não vê o pedido', () => {
    expect(pedidoDeAvisos({ ...base, escolheuDesligar: true, estado: 'desligado', lugar: 'hoje' })).toBeNull();
    expect(pedidoDeAvisos({ ...base, escolheuDesligar: true, estado: 'desligado', lugar: 'perfil' })).toBeNull();
  });
  it('bloqueado mostra onde liberar', () => {
    expect(pedidoDeAvisos({ ...base, estado: 'bloqueado', lugar: 'hoje' })).toBe('liberar');
  });
  it('iPhone no Safari: só no Seu perfil (no Hoje fica o aviso de instalar)', () => {
    expect(pedidoDeAvisos({ ...base, estado: 'instalar', lugar: 'hoje' })).toBeNull();
    expect(pedidoDeAvisos({ ...base, estado: 'instalar', lugar: 'perfil' })).toBe('instalar');
  });
  it('ligado, carregando ou sem avisos no aparelho: nada', () => {
    for (const estado of ['ligado', 'carregando', 'indisponivel'] as const) expect(pedidoDeAvisos({ ...base, estado, lugar: 'hoje' })).toBeNull();
  });
  it('o X do Hoje esconde por 14 dias; o Seu perfil continua mostrando', () => {
    const ontem = agora - 864e5;
    expect(pedidoDeAvisos({ ...base, estado: 'desligado', lugar: 'hoje', dispensado: ontem })).toBeNull();
    expect(pedidoDeAvisos({ ...base, estado: 'desligado', lugar: 'perfil', dispensado: ontem })).toBe('ligar');
    expect(pedidoDeAvisos({ ...base, estado: 'desligado', lugar: 'hoje', dispensado: agora - (DIAS_SEM_PEDIR_AVISOS + 1) * 864e5 })).toBe('ligar');
  });
});
