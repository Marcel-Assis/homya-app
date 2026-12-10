/* O campo da Mya abre o chat já pronto para escrever (Gus 10/12/2026): o pedido de foco vale uma vez e por pouco tempo. */
import { pedirFocoNoChat, tomarFocoDoChat } from '@/dados/focoDoChat';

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
