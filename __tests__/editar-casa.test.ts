/* Editar casa: o que libera cada borda e título e o que vai para households. */
import { emojiDaCasa, molduraLiberada, MOLDURAS, mudancasDaCasa, primeiroEmoji, tituloLiberado, titulosDaLista, TITULOS, type Liberados } from '../src/dados/regras/editarCasa';
import { ARTE_CASA } from '../src/components/bordas/casa';

const L = (p: Partial<Liberados> = {}): Liberados => ({ titulos: ['h0'], itens: [], harmonia: 0, liga: 0, ligaMelhor: 0, publica: true, ...p });

test('as listas são as do PWA, e toda borda tem desenho', () => {
  expect(TITULOS).toHaveLength(21);
  // as 33 do PWA e as 8 da surpresa da casa (o vídeo premiado)
  expect(MOLDURAS).toHaveLength(41);
  expect(MOLDURAS.filter(m => !ARTE_CASA[m[0]])).toEqual([]);
});

test('bordas: harmonia pelo nível, liga pela melhor, a do Bronze por participar, título e pódio pelo que foi liberado', () => {
  expect(molduraLiberada('hm1', L())).toBe(true);
  expect(molduraLiberada('hm2', L())).toBe(false);
  expect(molduraLiberada('hm3', L({ harmonia: 2 }))).toBe(true);
  expect(molduraLiberada('lg0', L())).toBe(true);
  expect(molduraLiberada('lg0', L({ publica: false }))).toBe(false);
  expect(molduraLiberada('lg4', L({ liga: 2, ligaMelhor: 4 }))).toBe(true);
  expect(molduraLiberada('lg5', L({ liga: 2, ligaMelhor: 4 }))).toBe(false);
  expect(molduraLiberada('ttsolo', L({ titulos: ['h0', 'solo'] }))).toBe(true);
  expect(molduraLiberada('gold', L())).toBe(false);
  expect(molduraLiberada('gold', L({ itens: ['frame:gold'] }))).toBe(true);
  expect(tituloLiberado('champ', L({ itens: ['title:champ'] }))).toBe(true);
  expect(tituloLiberado('h0', L({ titulos: [] }))).toBe(true);
});

test('emoji: o ícone antigo vira a casinha e só o primeiro emoji fica', () => {
  expect(emojiDaCasa('i:casa:0')).toBe('🏠');
  expect(emojiDaCasa(null)).toBe('🏠');
  expect(emojiDaCasa('🐶')).toBe('🐶');
  expect(primeiroEmoji('🐶🐱')).toBe('🐶');
  expect(primeiroEmoji('❤️ casa')).toBe('❤️');
  expect(primeiroEmoji('👩‍👩‍👧 x')).toBe('👩‍👩‍👧');
  expect(primeiroEmoji('🇧🇷')).toBe('🇧🇷');
});

test('grava só o que mudou; nome vazio é erro do campo', () => {
  const antes = { avatar: '🏠', nome: 'Casa da Vila', titulo: null, moldura: null, publica: true };
  expect(mudancasDaCasa(antes, { avatar: '🏠', nome: ' Casa  da Vila ', titulo: null, moldura: null, publica: true })).toEqual([{}, null]);
  expect(mudancasDaCasa(antes, { avatar: '🐶', nome: 'Vila', titulo: 'h0', moldura: 'hm1', publica: false })).toEqual([
    { avatar: '🐶', name: 'Vila', house_title: 'h0', frame: 'hm1', rank_public: false },
    null,
  ]);
  expect(mudancasDaCasa(antes, { avatar: '', nome: '  ', titulo: null, moldura: null, publica: true })[1]).toMatch(/Dê um nome/);
});

test('Liberar tudo (admin): todo título e toda borda da casa valem', () => {
  expect(TITULOS.every(t => tituloLiberado(t[0], L({ tudo: true })))).toBe(true);
  expect(MOLDURAS.every(m => molduraLiberada(m[0], L({ tudo: true })))).toBe(true);
  expect(MOLDURAS.every(m => molduraLiberada(m[0], L()))).toBe(false);
});

test('títulos: os da Harmonia ainda não ganhos saem da lista; os ganhos e o em uso ficam (Gus, 05/12/2026)', () => {
  const a = titulosDaLista(L(), null);
  expect(a.faltam.some(t => t[3] === 'harm')).toBe(false);
  expect(a.seus.map(t => t[0])).toEqual(['h0']);
  expect(a.total).toBe(TITULOS.length - 9);
  const b = titulosDaLista(L({ titulos: ['h0', 'h2'] }), 'h5');
  expect(b.seus.map(t => t[0])).toEqual(['h0', 'h2', 'h5']);
  expect(b.total).toBe(TITULOS.length - 7);
});
