/* O botão que aperta (Apertavel: Botao, o + do menu, o + do Anotar) guarda a classe no iPhone e no Android.
   Reproduz no Node o caminho nativo: o NativeWind (css-interop, runtime nativo) e o filtro do Reanimated 4, que troca por {}
   o estilo que tem viewDescriptors (filterOutAnimatedStyles). Antes, o NativeWind juntava a classe e a escala num objeto só
   e o botão ficava sem cantos, sem margem e com o texto fora do centro. */
jest.mock('react-native-reanimated', () => require('./apoio/reanimated-nativo.cjs'));
jest.mock('lucide-react-native', () => ({ ChevronDown: () => null, ChevronRight: () => null }));
jest.mock('@/components/ui/Icone', () => ({ Icone: () => null }));
import { registerCSS } from 'react-native-css-interop/test';
import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { Apertavel } from '@/components/ui/Movimento';

test('a classe chega ao botão que aperta, junto com o estilo dado', async () => {
  registerCSS('.rounded-full{border-radius:9999px} .px-5{padding-left:20px;padding-right:20px} .items-center{align-items:center}');
  await render(<Apertavel testID="b" className="rounded-full px-5 items-center" style={{ shadowOpacity: 0.45 }} onPress={() => {}} />);
  const st = StyleSheet.flatten(screen.getByTestId('b').props.style);
  expect(st).toMatchObject({ borderRadius: 9999, paddingLeft: 20, paddingRight: 20, alignItems: 'center', shadowOpacity: 0.45 });
});
