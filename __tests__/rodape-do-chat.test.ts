/* O rodapé compacto do chat da IA (src/dados/regras/rodapeDoChat.ts). */
import { LONGE_DO_FIM, PERTO_DO_FIM, rodapeAoRolar, type RodapeDoChat } from '../src/dados/regras/rodapeDoChat';

const aberto: RodapeDoChat = { recolhido: false, ultimo: 0 };
const rolar = (ys: number[], fim = 5000, de = aberto) => ys.reduce((e, y) => rodapeAoRolar(e, y, fim), de);

describe('rodapeAoRolar', () => {
  it('ler longe do fim recolhe, nos dois sentidos do dedo (Gus 08/12/2026, Android)', () => {
    expect(rolar([5000, 4500]).recolhido).toBe(true); // arrastou para ler o que veio antes
    expect(rolar([100, 300, 600]).recolhido).toBe(true);
  });
  it('de volta ao fim, abre', () => {
    const lendo = rolar([4000]);
    expect(rolar([5000 - PERTO_DO_FIM + 1], 5000, lendo).recolhido).toBe(false);
  });
  it('entre perto e longe do fim nada troca (sem piscar)', () => {
    const lendo = rolar([4000]);
    expect(rolar([5000 - LONGE_DO_FIM + 10], 5000, lendo).recolhido).toBe(true);
    expect(rolar([5000 - LONGE_DO_FIM + 10]).recolhido).toBe(false);
  });
  it('o quique do iPhone no fim fica aberto', () => {
    expect(rolar([1080, 1040, 1000], 1000).recolhido).toBe(false);
  });
  it('conversa curta (sem rolagem) nunca recolhe', () => {
    expect(rolar([0], 0).recolhido).toBe(false);
    expect(rolar([0], LONGE_DO_FIM).recolhido).toBe(false);
  });
});
