import { formatarRelatoLacuna, MAX_RELATO_LACUNA } from '../src/dados/regras/assistente/lacunas';

test('relato classifica somente texto escrito para a equipe', () => {
  expect(formatarRelatoLacuna('rotinas','  Repetir só nos dias de folga.  ')).toBe('[Capacidade solicitada | rotinas]\nRepetir só nos dias de folga.');
});
test('recusa área, texto vazio, objeto e tamanho inválidos', () => {
  expect(formatarRelatoLacuna('constructor','teste')).toBeNull();
  expect(formatarRelatoLacuna('agenda',' ')).toBeNull();
  expect(formatarRelatoLacuna('agenda',{ pedido:'privado' })).toBeNull();
  expect(formatarRelatoLacuna('agenda','x'.repeat(MAX_RELATO_LACUNA+1))).toBeNull();
});
