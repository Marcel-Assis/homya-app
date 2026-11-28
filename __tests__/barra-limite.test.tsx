jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (Componente: unknown) => Componente },
    useAnimatedStyle: (estilo: () => object) => estilo(),
  };
});
jest.mock('@/components/ui/Movimento', () => ({ useAte: (alvo: number) => ({ value: alvo }) }));
jest.mock('@/tema/TemaProvider', () => ({
  useTema: () => ({ cores: jest.requireActual('@/tema/tokens').coresDe('claro', 'indigo') }),
}));

import { render, screen } from '@testing-library/react-native';
import { Barra } from '@/components/ui/Graficos';
import { coresDe } from '@/tema/tokens';

const cores = coresDe('claro', 'indigo');

test.each([
  [0.75, 75, '75% do limite'],
  [1, 100, '100% do limite'],
])('limite em %s mantém a cor configurada', async (pct, agora, texto) => {
  await render(<Barra limite pct={pct} rotulo="Verba" cor="grafico-2" />);
  const trilho = screen.getByRole('progressbar', { name: 'Verba' });
  expect(trilho).toHaveAccessibilityValue({ min: 0, max: 100, now: agora, text: texto });
  expect(trilho.children[0]).toHaveStyle({ width: `${agora}%`, backgroundColor: cores['grafico-2'] });
});

test.each([
  [1.27, '127% do limite, acima do limite'],
  [Infinity, 'Acima do limite'],
])('limite excedido em %s preenche em vermelho e anuncia o excesso', async (pct, texto) => {
  await render(<Barra limite pct={pct} rotulo="Verba" />);
  const trilho = screen.getByRole('progressbar', { name: 'Verba' });
  expect(trilho).toHaveAccessibilityValue({ min: 0, max: 100, now: 100, text: texto });
  expect(trilho.children[0]).toHaveStyle({ width: '100%', backgroundColor: cores.destructive });
});

test('meta concluída mantém o verde de sucesso', async () => {
  await render(<Barra pct={1.27} rotulo="Guardar" cor="grafico-2" />);
  const trilho = screen.getByRole('progressbar', { name: 'Guardar' });
  expect(trilho).toHaveAccessibilityValue({ min: 0, max: 100, now: 100 });
  expect(trilho.props.accessibilityValue.text).toBeUndefined();
  expect(trilho.children[0]).toHaveStyle({ width: '100%', backgroundColor: cores.success });
});
