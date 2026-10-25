/* O que comprar da dieta: a medida da compra que faz sentido (Gus, 25/10: "Leite 1,4 L · compra 1 de 12 un" e
   "Pão francês 7 un · compra 1 de 1 kg" estavam estranhos). */
import '../src/dados/regras/habitos';
import { cfgDieta, listaDaDieta } from '../src/dados/regras/habitos/dieta';
import { paraComparar } from '../src/dados/regras/medidas';

const dieta = (foods: { n: string; q: number; u: 'g' | 'ml' | 'un'; pk?: string }[]) =>
  cfgDieta({ cfg: { meals: [{ id: 'a', n: 'Café da manhã', at: '', foods: foods.map((f, i) => ({ id: 'f' + i, ...f })) }], wd: [0, 1, 2, 3, 4, 5, 6], per: 'w', ppl: 1 } });
const compra = (title: string, quantity: string, price: number) => paraComparar({ title, quantity, price }, '2026-10-20');
const linha = (L: ReturnType<typeof listaDaDieta>, n: string) => L.find(x => x.n === n)!;

test('o leite comprado em "12 un" vira caixas de 1 L, não "1 de 12 un"', () => {
  const L = listaDaDieta(dieta([{ n: 'Leite', q: 200, u: 'ml' }]), 'w', [compra('Leite', '12 un', 54)]);
  expect(linha(L, 'Leite').pack?.t).toBe('2 un de 1 L');
  expect(linha(L, 'Leite').pack?.qty).toBe('2 un');
});

test('o pão francês da dieta em unidades, comprado no quilo, vira o peso', () => {
  const L = listaDaDieta(dieta([{ n: 'Pão francês', q: 1, u: 'un' }]), 'w', [compra('Pão francês', '1 kg', 18)]);
  expect(linha(L, 'Pão francês').pack?.t).toBe('cerca de 350 g');
});

test('a batata-doce a granel não vira "2 de 1 kg"; o arroz em pacote continua "1 de 5 kg"', () => {
  const L = listaDaDieta(dieta([{ n: 'Batata-doce', q: 150, u: 'g' }, { n: 'Arroz', q: 100, u: 'g' }]), 'w', [compra('Batata-doce', '1 kg', 8), compra('Arroz', '5 kg', 28)]);
  expect(linha(L, 'Batata-doce').pack).toBeNull();
  expect(linha(L, 'Arroz').pack?.t).toBe('1 de 5 kg');
});
