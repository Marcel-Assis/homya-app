import { render, screen } from '@testing-library/react-native';
import { JanelaItem } from '@/components/compras/Item';
import type { ItemLista } from '@/dados/regras/compras';

const mockData = { idas: [] as { id: string }[], itensIdas: [], frequentes: [], membros: [], precosVistos: [], secoes: {}, compras: [] };
jest.mock('@/dados/dados', () => ({ useDados: () => ({ dados: mockData }) }));
jest.mock('@/dados/compras', () => ({ useCompras: () => ({}) }));
jest.mock('lucide-react-native', () => ({ Plus: () => null, Receipt: () => null, Repeat: () => null, Store: () => null }));
jest.mock('@/components/ui', () => {
  const { Text, TextInput, View } = require('react-native');
  return {
    Botao: () => null,
    Campo: ({ rotulo }: { rotulo: string }) => <TextInput accessibilityLabel={rotulo} />,
    CirculoDoItem: () => null, Fichas: () => null, Grupo: View, Janela: View,
    Linha: ({ titulo }: { titulo: string }) => <Text>{titulo}</Text>, Texto: Text, useAviso: () => jest.fn(),
  };
});
jest.mock('@/components/compras/pecas', () => ({
  CampoDinheiro: () => null, Erro: () => null, Pacotes: () => null, Quantidade: () => null, Rotulo: () => null,
}));

const item = { id: 'item-auditoria', title: 'Arroz', quantity: null } as ItemLista;

test('controle V07: abrir item sem loja e sem histórico', async () => {
  mockData.idas = [];
  await render(<JanelaItem item={item} aoFechar={jest.fn()} />);
  expect(screen.getByLabelText('Nome do item')).toBeTruthy();
});

test('V07 IA-001 F-001: abrir item sem preço com histórico de outra compra', async () => {
  mockData.idas = [{ id: 'ida-auditoria' }];
  await render(<JanelaItem item={item} aoFechar={jest.fn()} />);
  expect(screen.getByLabelText('Nome do item')).toBeTruthy();
  expect(screen.getByText('Anotar um preço que você viu')).toBeTruthy();
});
