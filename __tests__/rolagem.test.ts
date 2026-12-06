/* O + e o campo da IA de baixo somem ao rolar para baixo e voltam ao subir ou quando a rolagem para (Gus, 05/12/2026, DEC-M-033) */
import { aoDigitar, aoRolar, maisEscondido, mostrarMais, VOLTA_AO_PARAR_MS } from '@/components/ui/rolagem';

describe('o + e o campo de baixo na rolagem', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mostrarMais();
  });
  afterEach(() => jest.useRealTimers());

  test('somem ao rolar para baixo e voltam quando a rolagem para', () => {
    aoRolar(100);
    aoRolar(200);
    expect(maisEscondido()).toBe(true);
    jest.advanceTimersByTime(VOLTA_AO_PARAR_MS - 50);
    aoRolar(260); // ainda rolando: segue escondido
    jest.advanceTimersByTime(VOLTA_AO_PARAR_MS - 50);
    expect(maisEscondido()).toBe(true);
    jest.advanceTimersByTime(100);
    expect(maisEscondido()).toBe(false);
  });

  test('voltam na hora ao subir e perto do alto', () => {
    aoRolar(300);
    aoRolar(400);
    expect(maisEscondido()).toBe(true);
    aoRolar(380);
    expect(maisEscondido()).toBe(false);
    aoRolar(500);
    expect(maisEscondido()).toBe(true);
    aoRolar(10);
    expect(maisEscondido()).toBe(false);
  });

  test('somem enquanto um campo tem o foco, mesmo com a rolagem parada, e voltam ao sair do campo', () => {
    aoDigitar(true);
    expect(maisEscondido()).toBe(true);
    aoRolar(10);
    jest.advanceTimersByTime(VOLTA_AO_PARAR_MS * 2);
    expect(maisEscondido()).toBe(true);
    aoDigitar(false);
    expect(maisEscondido()).toBe(false);
  });
});
