/* A página do carro (js/carro.js do PWA): a verba em litros, o km por litro de tanque cheio a tanque cheio, o etanol × gasolina,
   o aviso do km fora da sequência, a linha do gasto que se repete e a data escrita */
import { avisoDoKm, detalheDoItem, etanol, kmPorLitro, lerData, proximaVez, verbaDoCarro, type Abastecimento, type Carro, type ItemCarro } from '../src/dados/regras/carro';

const c: Carro = { id: 'c', name: 'Gol', active: true, private: false, kind: 'car', budget: 40, budget_unit: 'l', budget_period: 'week' };
let i = 0;
const ab = (on_day: string, amount: number, price: number, o: Partial<Abastecimento> = {}): Abastecimento => ({
  id: `a${i++}`,
  car_id: 'c',
  on_day,
  amount,
  price,
  km: null,
  full_tank: true,
  fuel: 'g',
  paid_by: 'eu',
  created_by: 'eu',
  created_at: `${on_day}T10:00:00Z`,
  ...o,
});

test('a verba em litros vira reais pelo preço do último abastecimento; a semana vai de segunda a domingo', () => {
  const ls = [ab('2026-10-12', 100, 6), ab('2026-10-20', 120, 6.5)]; // 21/10/2026 é quarta: a semana começa no dia 19
  expect(verbaDoCarro(c, ls, '2026-10-21')).toMatchObject({ verba: 260, gasto: 120, n: 1, sobra: 140, per: 'week' });
  expect(verbaDoCarro({ ...c, budget: 300, budget_unit: 'r', budget_period: 'month' }, ls, '2026-10-21')).toMatchObject({ verba: 300, gasto: 220, sobra: 80 });
  expect(verbaDoCarro({ ...c, budget: null }, ls, '2026-10-21')).toBeNull();
});

test('km por litro: de um tanque cheio ao outro, somando os parciais do meio; trecho misturado não conta', () => {
  const ls = [ab('2026-09-01', 300, 6, { km: 10000 }), ab('2026-09-08', 60, 6, { full_tank: false }), ab('2026-09-15', 240, 6, { km: 10500 })];
  expect(kmPorLitro(c, ls)).toBeCloseTo(500 / 50);
  const mix = [...ls, ab('2026-09-20', 50, 5, { full_tank: false, fuel: 'e' }), ab('2026-09-25', 60, 6, { km: 10800 })];
  expect(kmPorLitro(c, mix)).toBeCloseTo(500 / 50);
});

test('etanol: 70% da gasolina sem o km/L dos dois; só para quem já abasteceu com etanol', () => {
  expect(etanol(c, [ab('2026-09-01', 300, 6)])).toBeNull();
  expect(etanol(c, [ab('2026-09-01', 300, 6), ab('2026-09-05', 200, 4, { fuel: 'e' })])).toMatchObject({ ate: 4.2, proprio: false });
});

test('o km fora da sequência ganha aviso', () => {
  const ls = [ab('2026-10-01', 300, 6, { km: 50000 })];
  expect(avisoDoKm(c, ls, [], 49000, '2026-10-21')).toMatch(/O último foi 50\.000 km/);
  expect(avisoDoKm(c, ls, [], 51000, '2026-10-21')).toBeNull();
  expect(avisoDoKm(c, ls, [], 70000, '2026-10-21')).not.toBeNull();
});

test('a linha do gasto que se repete', () => {
  const it: ItemCarro = { id: 'i', car_id: 'c', title: 'Troca de óleo', active: true, every_months: 6, every_km: null, warn_days: 7, hist: [{ d: '2026-04-10', v: 280 }] };
  expect(detalheDoItem(it, proximaVez(it, c, [], [it], '2026-10-21'))).toEqual(['venceu 10/10', 'atrasado']);
  expect(detalheDoItem(it, proximaVez(it, c, [], [it], '2026-10-05'))).toEqual(['vence em 5 dias', 'hoje']);
  expect(detalheDoItem({ ...it, hist: [] }, null)[0]).toBe('toque para anotar a última vez');
});

test('a data escrita', () => {
  expect(lerData('10/03', '2026-10-21')).toBe('2026-03-10');
  expect(lerData('25/12', '2026-10-21')).toBe('2025-12-25');
  expect(lerData('10/3/25', '2026-10-21')).toBe('2025-03-10');
  expect(lerData('31/02', '2026-10-21')).toBeNull();
});
test('IA-058: mudança de combustível no tanque cheio final invalida o trecho misto', () => {
  const ls = [ab('2026-09-01', 300, 6, { km: 10000 }), ab('2026-09-10', 200, 4, { km: 10500, fuel: 'e' })];
  expect(kmPorLitro(c, ls)).toBeNull();
  expect(kmPorLitro(c, ls, 'g')).toBeNull();
  expect(kmPorLitro(c, ls, 'e')).toBeNull();
  const seguinte = [...ls, ab('2026-09-20', 200, 4, { km: 10900, fuel: 'e' })];
  expect(kmPorLitro(c, seguinte)).toBeCloseTo(400 / 50);
  expect(kmPorLitro(c, seguinte, 'e')).toBeCloseTo(400 / 50);
  expect(kmPorLitro(c, seguinte, 'g')).toBeNull();
});
