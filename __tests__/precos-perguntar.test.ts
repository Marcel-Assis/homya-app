/* Compartilhar os preços das notas é uma pergunta (v182, F-022, decisão do Gus DEC-M-002): sem resposta, o app pergunta na confirmação
   da próxima nota e nada é compartilhado. O lado do banco está em supabase/tests/40_precos_perguntar.test.sql. */
import { estadoDosPrecos } from '../src/dados/regras/compras';

test('sem resposta (null ou ausente) é perguntar, não compartilhar', () => {
  expect(estadoDosPrecos({ share_prices: null })).toBeNull();
  expect(estadoDosPrecos({})).toBeNull();
  expect(estadoDosPrecos(null)).toBeNull();
});

test('sim e não valem como a pessoa respondeu', () => {
  expect(estadoDosPrecos({ share_prices: true })).toBe(true);
  expect(estadoDosPrecos({ share_prices: false })).toBe(false);
});
