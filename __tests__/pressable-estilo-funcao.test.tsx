/* O Pressable com estilo em função (style={({ pressed }) => [...]}) guarda o estilo no iPhone e no Android.
   Reproduz no Node o caminho nativo do NativeWind (css-interop): antes do patch (patches/react-native-css-interop+0.2.7.patch),
   a função era descartada e a linha virava coluna (ícone, título, valor e › empilhados nas listas da Seda, print do Gus 08/12/2026). */
import { registerCSS } from 'react-native-css-interop/test';
import { render, screen } from '@testing-library/react-native';
import { Pressable as PressableRN, StyleSheet, Text } from 'react-native';
import { cssInterop } from 'react-native-css-interop';

/* no app, o jsx do NativeWind troca todo Pressable por este embrulhado (runtime/components.js); no teste, embrulhamos à mão */
const Pressable = cssInterop(PressableRN, { className: 'style' }) as typeof PressableRN;

const estilo = ({ pressed }: { pressed: boolean }) => [{ flexDirection: 'row' as const, gap: 12 }, pressed && { opacity: 0.6 }];

test('o estilo em função chega ao Pressable (a linha fica em linha)', async () => {
  await render(
    <Pressable testID="p" onPress={() => {}} style={estilo}>
      <Text>a</Text>
    </Pressable>,
  );
  expect(StyleSheet.flatten(screen.getByTestId('p').props.style)).toMatchObject({ flexDirection: 'row', gap: 12 });
});

test('apertado, o estilo em função ainda vale', async () => {
  await render(
    <Pressable testID="a" testOnly_pressed onPress={() => {}} style={estilo}>
      <Text>a</Text>
    </Pressable>,
  );
  expect(StyleSheet.flatten(screen.getByTestId('a').props.style)).toMatchObject({ flexDirection: 'row', opacity: 0.6 });
});

test('a classe e o estilo em função se somam', async () => {
  registerCSS('.px-5{padding-left:20px;padding-right:20px}');
  await render(
    <Pressable testID="q" className="px-5" onPress={() => {}} style={estilo}>
      <Text>a</Text>
    </Pressable>,
  );
  expect(StyleSheet.flatten(screen.getByTestId('q').props.style)).toMatchObject({ paddingLeft: 20, flexDirection: 'row', gap: 12 });
});
