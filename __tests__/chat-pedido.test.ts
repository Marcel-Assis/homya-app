/* O pedido por frase (Peça ao Homya, 04/12/2026): a conversa guardada não volta pela metade e a proposta fica presa à casa dela. */
jest.mock('../src/dados/supabase', () => ({ supabase: {} }));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() }));
import { casaDaProposta, restaurarConversa, type MensagemChat } from '../src/dados/chatH2';

const msg = (estado: 'aplicando' | 'aplicada'): MensagemChat => ({
  id: 'm', papel: 'homya', texto: 'ok', em: '2026-12-04T03:00:00Z', casa: 'A',
  propostas: [{ id: 'p', bloco: 'adicionar_compras', args: {}, resumo: 'Leite', estado }],
});

test('o que estava aplicando quando o app fechou volta como incerta, sem Aplicar de novo', () => {
  const [m] = restaurarConversa([msg('aplicando')]);
  expect(m.propostas?.[0].estado).toBe('incerta');
  expect(m.propostas?.[0].nota).toContain('Confira');
  expect(restaurarConversa([msg('aplicada')])[0].propostas?.[0].estado).toBe('aplicada');
  expect(restaurarConversa('lixo')).toEqual([]);
});

test('a proposta só se aplica na casa em que foi feita', () => {
  expect(casaDaProposta({ casa: 'A' }, 'A')).toEqual({ casa: 'A', outra: false });
  expect(casaDaProposta({ casa: 'A' }, 'B')).toEqual({ casa: 'A', outra: true });
  expect(casaDaProposta({}, 'B')).toEqual({ casa: 'B', outra: false });
});

test('a resposta que falhou não fica guardada nem vai para a IA', () => {
  const { historicoParaEnviar } = require('../src/dados/chatH2');
  const falha: MensagemChat = { id: 'f', papel: 'homya', texto: 'Não consegui', em: '', falha: true };
  const pessoa: MensagemChat = { id: 'p', papel: 'pessoa', texto: 'O que falta hoje?', em: '' };
  expect(restaurarConversa([pessoa, falha])).toEqual([pessoa]);
  expect(historicoParaEnviar([pessoa, falha])).toEqual([{ papel: 'pessoa', texto: 'O que falta hoje?' }]);
});
