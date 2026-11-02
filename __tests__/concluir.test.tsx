/* O retorno de concluir (Gus 02/11): o círculo marca e vibra na hora, a linha fica à vista riscada enquanto o círculo estoura e só
   depois chama aoConcluir (antes a linha sumia na hora e o estouro não aparecia). Desmarcar e o círculo que abre uma janela antes
   continuam valendo na hora. */
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('react-native-reanimated', () => {
  const React = require('react');
  const { View } = require('react-native');
  const id = (v: unknown) => v;
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (C: unknown) => C },
    Easing: { out: id, quad: 0, cubic: 0, linear: 0 },
    FadeIn: { duration: () => ({}) },
    useAnimatedStyle: () => ({}),
    useSharedValue: (v: unknown) => React.useRef({ value: v }).current,
    withSpring: id,
    withTiming: id,
    withSequence: (...v: unknown[]) => v[v.length - 1],
    withDelay: (_: number, v: unknown) => v,
  };
});
jest.mock('react-native-worklets', () => ({ scheduleOnRN: (f: (...a: unknown[]) => void, ...a: unknown[]) => f(...a) }));
jest.mock('react-native-gesture-handler', () => ({ GestureDetector: ({ children }: { children: unknown }) => children, usePanGesture: () => ({}) }));
jest.mock('lucide-react-native', () => ({ Check: () => null, ChevronRight: () => null, ChevronDown: () => null }));
jest.mock('@/tema/TemaProvider', () => ({ useTema: () => ({ cores: new Proxy({}, { get: () => '#545CE7' }) }) }));
jest.mock('@/components/ui/Icone', () => ({ Icone: () => null }));
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinhaItem } from '@/components/ui/LinhaItem';

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  Platform.OS = 'ios';
});
afterEach(() => jest.useRealTimers());

test('concluir: vibra na hora e chama aoConcluir depois do estouro', async () => {
  const fim = jest.fn();
  await render(<LinhaItem titulo="Regar as plantas" aoConcluir={fim} />);
  await fireEvent.press(screen.getByLabelText('Concluir Regar as plantas'));
  expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
  expect(fim).not.toHaveBeenCalled();
  expect(screen.getByRole('checkbox', { checked: true })).toBeTruthy();
  await act(() => jest.advanceTimersByTime(450));
  expect(fim).toHaveBeenCalledTimes(1);
});

test('desmarcar e abrir antes valem na hora, sem vibrar', async () => {
  const volta = jest.fn();
  await render(<LinhaItem titulo="Leite" feito aoConcluir={() => {}} aoDesmarcar={volta} />);
  await fireEvent.press(screen.getByLabelText('Concluir Leite'));
  expect(volta).toHaveBeenCalledTimes(1);
  const abre = jest.fn();
  await render(<LinhaItem titulo="Luz" abreAntes aoConcluir={abre} />);
  await fireEvent.press(screen.getByLabelText('Concluir Luz'));
  expect(abre).toHaveBeenCalledTimes(1);
  expect(Haptics.impactAsync).not.toHaveBeenCalled();
});
