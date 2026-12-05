/* Baixar meus dados no celular: o JSON vai como arquivo (expo-sharing), não como texto no Compartilhar (quebra no Android com casa grande). */
const mockEscritos: Record<string, string> = {};
jest.mock('expo-file-system', () => ({
  Paths: { cache: { uri: 'file:///cache/' } },
  File: class {
    uri: string;
    constructor(pasta: { uri: string }, nome: string) { this.uri = pasta.uri + nome; }
    async write(t: string) { mockEscritos[this.uri] = t; }
  },
}));
const mockShareAsync = jest.fn(async () => {});
const mockDisponivel = jest.fn(async () => true);
jest.mock('expo-sharing', () => ({ shareAsync: (...a: unknown[]) => (mockShareAsync as jest.Mock)(...a), isAvailableAsync: () => mockDisponivel() }));
const mockShare = jest.fn(async () => ({}));
jest.mock('react-native', () => ({ Share: { share: (...a: unknown[]) => (mockShare as jest.Mock)(...a) } }));

import { compartilharArquivo } from '@/dados/compartilharArquivo';

beforeEach(() => { mockShareAsync.mockClear(); mockShare.mockClear(); });

test('grava o arquivo no cache e compartilha o arquivo, não o texto', async () => {
  const grande = 'x'.repeat(2_000_000);
  await compartilharArquivo('homya-meus-dados.json', grande);
  expect(mockEscritos['file:///cache/homya-meus-dados.json']).toHaveLength(2_000_000);
  expect(mockShareAsync).toHaveBeenCalledWith('file:///cache/homya-meus-dados.json', expect.objectContaining({ mimeType: 'application/json' }));
  expect(mockShare).not.toHaveBeenCalled();
});

test('sem compartilhamento no aparelho, cai no texto', async () => {
  mockDisponivel.mockResolvedValueOnce(false);
  await compartilharArquivo('a.json', '{}');
  expect(mockShare).toHaveBeenCalledWith({ title: 'a.json', message: '{}' });
  expect(mockShareAsync).not.toHaveBeenCalled();
});
