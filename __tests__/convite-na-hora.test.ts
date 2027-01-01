/* O convite e os avisos na hora certa (DEC-M-268): quando oferecer, quantas vezes e com que palavras */
import { casaEsperaAlguem, chegada, ENTRE_OFERTAS_MS, NUNCA_OFERECIDO, podeOferecerDeNovo, textoDaOferta } from '@/dados/regras/convite';

const eu = { user_id: 'eu', role: 'adult' };
const AGORA = Date.parse('2027-01-01T12:00:00Z');

test('oferece no máximo 3 vezes, com 7 dias entre elas', () => {
  expect(podeOferecerDeNovo(NUNCA_OFERECIDO, AGORA)).toBe(true);
  expect(podeOferecerDeNovo({ n: 1, em: AGORA - ENTRE_OFERTAS_MS + 1 }, AGORA)).toBe(false);
  expect(podeOferecerDeNovo({ n: 2, em: AGORA - ENTRE_OFERTAS_MS }, AGORA)).toBe(true);
  expect(podeOferecerDeNovo({ n: 3, em: 0 }, AGORA)).toBe(false);
});

test('só para quem mora com alguém e ainda está sozinho(a) na casa', () => {
  expect(casaEsperaAlguem([eu], false, 'eu')).toBe(true);
  expect(casaEsperaAlguem([eu], true, 'eu')).toBe(false);
  expect(casaEsperaAlguem([eu, { user_id: 'ana' }], false, 'eu')).toBe(false);
  expect(casaEsperaAlguem([{ ...eu, role: 'dependent' }], false, 'eu')).toBe(false);
  expect(casaEsperaAlguem([], false, 'eu')).toBe(false);
});

test('o texto fala do que a pessoa acabou de criar', () => {
  expect(textoDaOferta({ tipo: 'conta', titulo: ' Internet ' })).toMatchObject({ titulo: 'Quem divide com você?', texto: expect.stringMatching(/^Internet já/) });
  expect(textoDaOferta({ tipo: 'tarefa', titulo: 'Lavar a louça' })).toMatchObject({ titulo: 'Vamos revezar?', texto: expect.stringContaining('“Lavar a louça”') });
});

test('a chegada conta uma vez, e nunca para quem já tinha companhia', () => {
  expect(chegada(false, false)).toEqual({ chegou: false, lembrar: true });
  expect(chegada(true, true)).toEqual({ chegou: true, lembrar: false });
  expect(chegada(false, true)).toEqual({ chegou: false, lembrar: false });
});
