/* A Mya e o + ficam sempre à vista ao rolar (Gus 11/12/2026); só o balão da Mya sai da frente enquanto a pessoa desce e volta quando
   a rolagem para, ao subir ou perto do alto (antes sumia para sempre). O + e a Mya só saem enquanto um campo tem o foco. */
import { aoDigitar, aoRolar, maisEscondido, mostrarMais, rolandoParaBaixo, VOLTA_AO_PARAR_MS } from '@/components/ui/rolagem';

describe('a Mya, o + e o balão na rolagem', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mostrarMais();
  });
  afterEach(() => jest.useRealTimers());

  test('a Mya e o + não somem ao rolar para baixo', () => {
    aoRolar(100);
    aoRolar(200);
    aoRolar(900);
    expect(maisEscondido()).toBe(false);
  });

  test('o balão sai da frente ao descer e volta quando a rolagem para', () => {
    aoRolar(100);
    aoRolar(200);
    expect(rolandoParaBaixo()).toBe(true);
    jest.advanceTimersByTime(VOLTA_AO_PARAR_MS - 50);
    aoRolar(260); // ainda rolando: segue fora da frente
    jest.advanceTimersByTime(VOLTA_AO_PARAR_MS - 50);
    expect(rolandoParaBaixo()).toBe(true);
    jest.advanceTimersByTime(100);
    expect(rolandoParaBaixo()).toBe(false);
  });

  test('o balão volta na hora ao subir e perto do alto', () => {
    aoRolar(300);
    aoRolar(400);
    expect(rolandoParaBaixo()).toBe(true);
    aoRolar(380);
    expect(rolandoParaBaixo()).toBe(false);
    aoRolar(500);
    expect(rolandoParaBaixo()).toBe(true);
    aoRolar(10);
    expect(rolandoParaBaixo()).toBe(false);
  });

  test('a Mya e o + saem enquanto um campo tem o foco, mesmo rolando, e voltam ao sair do campo', () => {
    aoDigitar(true);
    expect(maisEscondido()).toBe(true);
    aoRolar(10);
    jest.advanceTimersByTime(VOLTA_AO_PARAR_MS * 2);
    expect(maisEscondido()).toBe(true);
    aoDigitar(false);
    expect(maisEscondido()).toBe(false);
  });
});
