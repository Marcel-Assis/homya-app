/* Bolsos (v172): Casa, Pessoal e os que a pessoa cria (Empresa, Viagem). Cada item mora num bolso só,
   e a soma dos bolsos dá o Tudo, com quantos bolsos houver. Hoje é quarta, 21/10/2026. */
import { nomeDoBolsoNovo, porBolso, bolsoDe, bolsoParaGravar, bolsosDe, bolsoSugerido, dadosDoBolso, mesDinheiro, semBolsosCriados, totalDoMes, type DadosDinheiro } from '../src/dados/regras/dinheiro';
import type { Conta } from '../src/dados/regras/hoje';

const H = '2026-10-21', OUT = '2026-10-01', EU = 'eu', ELA = 'ela';
const conta = (id: string, amount: number, o: Partial<Conta> = {}): Conta => ({
  id, title: id, amount, due_day: 10, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-07-01',
  assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-07-01T12:00:00Z', created_by: EU, ...o,
});
const gasto = (id: string, amount: number, o = {}) => ({ id, user_id: EU, title: id, amount, category: null, day: '2026-10-15', private: false, bill_id: null, ...o });
const extra = (id: string, amount: number, o = {}) => ({ id, user_id: EU, title: id, amount, currency: null, month: OUT, recurring: false, private: false, ...o });
const eu = { user_id: EU, display_name: 'Gus', avatar: null } as DadosDinheiro['membros'][number];
const base = (o: Partial<DadosDinheiro> = {}): DadosDinheiro => ({
  contas: [], pagamentos: [], idas: [], gastos: [], rendas: [], extras: [], aportes: [], partes: [], acertos: [], carros: [], abastecimentos: [], itensCarro: [], cotacao: null, dividirMercado: false, membros: [eu], ...o,
});
const B = (n: string) => ({ private: true, pocket: n });

const d = base({
  contas: [conta('aluguel', 2000), conta('academia', 120, { private: true }), conta('contador', 350, B('Empresa')), conta('escola', 400, B('Viagem'))],
  gastos: [gasto('padaria', 20), gasto('farmacia', 48, { private: true }), gasto('papelaria', 90, B('Empresa')), gasto('uber', 30, B('Empresa')), gasto('remedio', 60, B('Viagem'))],
  extras: [extra('pro-labore', 2000, B('Empresa')), extra('reembolso', 600, B('Viagem'))],
  rendas: [{ user_id: EU, amount: 5000, shared: true, currency: null, months: {} }],
});

test('cada item mora num bolso só: Casa, Pessoal ou o criado', () => {
  expect(bolsoDe({ private: false, pocket: 'Empresa' })).toBe('casa'); // o da casa nunca tem bolso criado
  expect(bolsoDe({ private: true, pocket: null })).toBe('');
  expect(bolsoDe(B('Empresa'))).toBe('Empresa');
  expect(bolsoParaGravar('casa')).toEqual({ private: false, pocket: null });
  expect(bolsoParaGravar('')).toEqual({ private: true, pocket: null });
  expect(bolsoParaGravar('Empresa')).toEqual({ private: true, pocket: 'Empresa' });
  expect(bolsosDe(d, EU)).toEqual(['Empresa', 'Viagem']);
  expect(bolsoSugerido('Mercado')).toBe('casa');
  expect(bolsoSugerido('🍽️ Comer fora')).toBe('');
});

test('morando sozinho(a): a soma do que saiu em cada bolso dá o Tudo, com 2 ou mais bolsos criados', () => {
  const saiu = (x: DadosDinheiro, vista: 'casa' | 'tudo' = 'tudo') => mesDinheiro(x, OUT, EU, H, false, vista).saiu;
  const casa = saiu(d, 'casa'), pessoal = saiu(dadosDoBolso(d, '', EU)), empresa = saiu(dadosDoBolso(d, 'Empresa', EU)), familia = saiu(dadosDoBolso(d, 'Viagem', EU));
  expect(casa).toBe(2020);
  expect(pessoal).toBe(168);
  expect(empresa).toBe(470);
  expect(familia).toBe(460);
  expect(casa + pessoal + empresa + familia).toBe(saiu(d));
  // um bolso a mais não muda os outros
  const d2 = { ...d, gastos: [...d.gastos, gasto('curso', 200, B('Estudo'))] };
  expect(saiu(dadosDoBolso(d2, 'Empresa', EU))).toBe(470);
  expect(saiu(d2)).toBe(saiu(d) + 200);
});

test('num bolso criado, entra só o que entrou nele, e a sobra é a dele', () => {
  const T = totalDoMes(dadosDoBolso(d, 'Empresa', EU), OUT, EU, H);
  expect(T.M.renda).toBe(2000);
  expect(T.sobra).toBe(2000 - 470);
  expect(totalDoMes(dadosDoBolso(d, 'Viagem', EU), OUT, EU, H).sobra).toBe(600 - 460);
});

test('no Pessoal, a renda é a que sobra depois da Casa: o dinheiro da casa não conta duas vezes', () => {
  const livre = totalDoMes(d, OUT, EU, H, 'casa').sobra;
  expect(livre).toBe(5000 - 2020);
  const T = totalDoMes(dadosDoBolso(d, '', EU, livre), OUT, EU, H);
  expect(T.sobra).toBe(5000 - 2020 - 168);
});

test('morando junto: o Pessoal deixa de fora os bolsos criados, e o "só eu" da outra pessoa não entra em nenhum', () => {
  const dj = { ...d, membros: [eu, { ...eu, user_id: ELA, display_name: 'Ana' }], gastos: [...d.gastos, gasto('dela', 70, { user_id: ELA, ...B('Empresa') })] };
  const p = semBolsosCriados(dj);
  expect(p.contas.map(c => c.id)).toEqual(['aluguel', 'academia']);
  expect(p.gastos.map(g => g.id)).toEqual(['padaria', 'farmacia']);
  expect(dadosDoBolso(dj, 'Empresa', EU).gastos.map(g => g.id)).toEqual(['papelaria', 'uber']);
});

test('Análises › Por bolso: cada bolso com o que saiu, e a soma dá o Tudo', () => {
  const P = porBolso(d, OUT, EU, H);
  expect(P.map(x => x.nome)).toEqual(['Casa', 'Empresa', 'Viagem', 'Pessoal']);
  expect(P.reduce((s, x) => s + x.v, 0)).toBeCloseTo(totalDoMes(d, OUT, EU, H).saiu, 2);
});

test('compras: a do mercado da casa fica na Casa; a de outro bolso sai dela e entra no bolso, sem entrar no previsto do mercado', () => {
  const ida = (id: string, total: number, o = {}) => ({ id, purchased_on: '2026-10-12', store: null, total, item_count: 1, priced_count: 1, created_by: EU, ...o });
  const dc = { ...d, idas: [ida('casa', 300), ida('emp', 80, B('Empresa')), ida('minha', 40, { private: true, pocket: null })] };
  expect(mesDinheiro(dc, OUT, EU, H, false, 'casa').mercado).toBe(300);
  expect(mesDinheiro(dadosDoBolso(dc, 'Empresa', EU), OUT, EU, H).mercado).toBe(80);
  expect(mesDinheiro(dadosDoBolso(dc, '', EU), OUT, EU, H).mercado).toBe(40);
  expect(mesDinheiro(dc, OUT, EU, H).mercado).toBe(420);
  expect(bolsosDe(dc, EU)).toEqual(['Empresa', 'Viagem']);
  const P = porBolso(dc, OUT, EU, H);
  expect(P.reduce((s, x) => s + x.v, 0)).toBeCloseTo(totalDoMes(dc, OUT, EU, H).saiu, 2);
});

test('o + das fichas cria o bolso pelo nome: arruma a maiúscula e não deixa repetir Casa, Pessoal ou Tudo', () => {
  expect(nomeDoBolsoNovo('  empresa  do  Gus ')).toEqual({ nome: 'Empresa do Gus' });
  expect(nomeDoBolsoNovo('')).toEqual({ erro: 'Escreva o nome do bolso, como Empresa.' });
  expect(nomeDoBolsoNovo('pessoal')).toEqual({ erro: 'Pessoal já existe. Escolha outro nome.' });
  expect('nome' in nomeDoBolsoNovo('x'.repeat(40)) && (nomeDoBolsoNovo('x'.repeat(40)) as { nome: string }).nome.length).toBe(30);
});

test('a renda do mês do bolso (v174) entra como a renda dele, e as entradas somam a ela', () => {
  const T = totalDoMes(dadosDoBolso(d, 'Empresa', EU, undefined, { income: 3000, currency: null }), OUT, EU, H);
  expect(T.M.renda).toBe(3000 + 2000);
  expect(T.sobra).toBe(5000 - 470);
  // sem renda configurada, fica como antes
  expect(totalDoMes(dadosDoBolso(d, 'Empresa', EU, undefined, null), OUT, EU, H).M.renda).toBe(2000);
});
