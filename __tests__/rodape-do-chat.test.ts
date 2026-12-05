/* O rodapé compacto do chat da IA (src/dados/regras/rodapeDoChat.ts). */
import { FOLGA_DO_DEDO, PERTO_DO_ALTO, rodapeAoRolar, type RodapeDoChat } from '../src/dados/regras/rodapeDoChat';

const aberto: RodapeDoChat = { recolhido: false, ultimo: 0 };
const rolar = (ys: number[], fim = 5000, de = aberto) => ys.reduce((e, y) => rodapeAoRolar(e, y, fim), de);

describe('rodapeAoRolar', () => {
  it('descer a conversa recolhe; subir abre de novo', () => {
    const desceu = rolar([100, 300, 600]);
    expect(desceu.recolhido).toBe(true);
    expect(rolar([500, 350], 5000, desceu).recolhido).toBe(false);
  });
  it('perto do alto fica sempre aberto', () => {
    expect(rolar([PERTO_DO_ALTO - 1]).recolhido).toBe(false);
    expect(rolar([800, PERTO_DO_ALTO - 1]).recolhido).toBe(false);
  });
  it('o tremor do dedo não troca nada', () => {
    const desceu = rolar([600]);
    expect(rolar([600 - FOLGA_DO_DEDO + 1], 5000, desceu)).toBe(desceu);
  });
  it('o quique do iPhone no fim da conversa não abre o rodapé', () => {
    const noFim = rolar([400, 1000], 1000);
    expect(noFim.recolhido).toBe(true);
    expect(rolar([1080, 1040, 1000], 1000, noFim).recolhido).toBe(true);
  });
  it('conversa curta (sem rolagem) nunca recolhe', () => {
    expect(rolar([200], 0).recolhido).toBe(false);
  });
});
