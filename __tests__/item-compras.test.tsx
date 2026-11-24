import { render, screen } from '@testing-library/react-native';
import { JanelaItem } from '@/components/compras/Item';
import type { Compra, ItemCompra, ItemLista } from '@/dados/regras/compras';

const mockData = { idas: [] as Compra[], itensIdas: [] as ItemCompra[], frequentes: [], membros: [], precosVistos: [], secoes: {}, compras: [] };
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

const compra = (id: string, store: string): Compra => ({
  id, store, purchased_on: '2026-11-24', total: 10, item_count: 1, priced_count: 1, created_by: null,
});

beforeEach(() => {
  mockData.idas = [];
  mockData.itensIdas = [];
});

const item = { id: 'item-auditoria', title: 'Arroz', quantity: null } as ItemLista;

test('controle V07: abrir item sem loja e sem histórico', async () => {
  await render(<JanelaItem item={item} aoFechar={jest.fn()} />);
  expect(screen.getByLabelText('Nome do item')).toBeTruthy();
  expect(screen.queryByText('Anotar um preço que você viu')).toBeNull();
});

test('V07 IA-001 F-001: abrir item sem preço com histórico de outra compra', async () => {
  mockData.idas = [compra('ida-auditoria', 'Mercado A')];
  await render(<JanelaItem item={item} aoFechar={jest.fn()} />);
  expect(screen.getByLabelText('Nome do item')).toBeTruthy();
  expect(screen.getByText('Anotar um preço que você viu')).toBeTruthy();
});

test('mostra o último preço quando só há preço em um mercado', async () => {
  mockData.idas = [compra('a', 'Mercado A')];
  mockData.itensIdas = [{ id: 'preco-a', purchase_id: 'a', title: 'Arroz', quantity: '1 kg', price: 10 }];
  await render(<JanelaItem item={item} aoFechar={jest.fn()} />);
  expect(screen.getByText('Último preço')).toBeTruthy();
  expect(screen.getByText('Anotar um preço que você viu')).toBeTruthy();
});

test('compara preços quando há preços em dois mercados', async () => {
  mockData.idas = [compra('a', 'Mercado A'), compra('b', 'Mercado B')];
  mockData.itensIdas = [
    { id: 'preco-a', purchase_id: 'a', title: 'Arroz', quantity: '1 kg', price: 10 },
    { id: 'preco-b', purchase_id: 'b', title: 'Arroz', quantity: '1 kg', price: 12 },
  ];
  await render(<JanelaItem item={item} aoFechar={jest.fn()} />);
  expect(screen.getByText('Mercado A')).toBeTruthy();
  expect(screen.getByText('Mercado B')).toBeTruthy();
  expect(screen.getByText('Anotar um preço que você viu')).toBeTruthy();
  expect(screen.queryByText('Último preço')).toBeNull();
});
