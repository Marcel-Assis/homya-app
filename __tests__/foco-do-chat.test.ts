/* O campo da Mya abre o chat já pronto para escrever (Gus 10/12/2026): o pedido de foco vale uma vez e por pouco tempo. */
import { continuaAConversa, pedirFalaNoChat, pedirFocoNoChat, tomarFalaDoChat, tomarFocoDoChat } from '@/dados/focoDoChat';

describe('foco do chat', () => {
  it('sem toque no campo, o chat não puxa o teclado', () => {
    expect(tomarFocoDoChat(1000)).toBe(false);
  });
  it('o toque no campo vale uma vez só', () => {
    pedirFocoNoChat(1000);
    expect(tomarFocoDoChat(1200)).toBe(true);
    expect(tomarFocoDoChat(1300)).toBe(false);
  });
  it('um toque antigo não abre o teclado ao voltar ao chat depois', () => {
    pedirFocoNoChat(1000);
    expect(tomarFocoDoChat(1000 + 10_000)).toBe(false);
  });
});

describe('ao abrir o chat, continuar ou começar outra conversa', () => {
  const agora = Date.parse('2026-12-10T13:00:00Z');
  it('a última conversa de menos de 1 hora continua', () => {
    expect(continuaAConversa('2026-12-10T12:20:00Z', agora)).toBe(true);
  });
  it('depois de 1 hora começa uma nova', () => {
    expect(continuaAConversa('2026-12-10T11:59:00Z', agora)).toBe(false);
  });
  it('sem conversa ou com data estragada, começa uma nova', () => {
    expect(continuaAConversa(undefined, agora)).toBe(false);
    expect(continuaAConversa('ontem', agora)).toBe(false);
  });
});

/* o microfone do campo da Mya abre o chat já ouvindo (DEC-M-171): o pedido vale uma vez e por pouco tempo, como o foco */
describe('fala pedida no chat', () => {
  const agora = 1_000_000;
  it('sem toque no microfone, o chat não começa a ouvir', () => {
    expect(tomarFalaDoChat(agora)).toBe(false);
  });
  it('vale uma vez, logo depois do toque', () => {
    pedirFalaNoChat(agora);
    expect(tomarFalaDoChat(agora + 500)).toBe(true);
    expect(tomarFalaDoChat(agora + 600)).toBe(false);
  });
  it('passou do tempo, não vale', () => {
    pedirFalaNoChat(agora);
    expect(tomarFalaDoChat(agora + 10_000)).toBe(false);
  });
});
