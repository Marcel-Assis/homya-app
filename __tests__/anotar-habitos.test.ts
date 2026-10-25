/* O Anotar registra nos hábitos: "comi uma coxinha" entra como fora do plano, "corri 5 km" na corrida, e o resto segue como antes */
import '../src/dados/regras/habitos';
import { type Ctx, type Habito } from '../src/dados/regras/habitos';
import { juntarLeituras, lerHabito, lerMinutos } from '../src/dados/regras/habitos/anotar';
import { adivinhar, faltaNaParte, lerTexto, parte, tiposDe, type Contexto } from '../src/dados/regras/anotar';

const H = (id: string, kind: string, title: string, o: Partial<Habito> = {}) =>
  ({ id, kind, title, target: null, unit: null, created_by: 'eu', status: 'active', private: false, created_at: '2026-01-0' + (id.length % 9) + 'T10:00:00Z', cfg: null, ...o }) as unknown as Habito;
const HABITOS = [
  H('d', 'diet', 'Dieta'),
  H('w', 'water', 'Água', { target: 2000 }),
  H('r', 'run', 'Corrida'),
  H('l', 'read', 'Leitura', { cfg: { books: [{ id: 'a', t: 'Torto arado', n: 264, at: 118 }], cur: 'a' } }),
  H('s', 'sleep', 'Sono', { target: 8 }),
  H('e', 'study', 'Estudo', { cfg: { subj: [{ id: 'm1', n: 'Matemática' }, { id: 'm2', n: 'História' }] } }),
  H('med', 'habit', 'Meditar'),
  H('p', 'number', 'Peso', { unit: 'kg' }),
];
const ctx = (entradas: object[] = [], habitos = HABITOS) =>
  ({ eu: 'eu', hoje: '2026-10-25', agora: new Date('2026-10-25T12:00:00'), habitos, entradas, conclusoes: [], tarefas: [], membros: [{ user_id: 'eu' }] }) as unknown as Ctx;
const anot = (c = ctx()): Contexto => ({ lista: [], frequentes: [], contas: [], habito: b => lerHabito(b, c) });

test('comi uma coxinha: fora do plano, com as kcal da base', () => {
  const l = lerHabito('comi uma coxinha', ctx())!;
  expect(l.goal).toBe('d');
  expect(l.acao).toMatchObject({ k: 'fora', xs: [{ n: 'Coxinha', q: 1, u: 'un', k: 232 }] });
  expect(l.detalhe).toBe('232 kcal fora do plano');
  expect(l.falta).toBeNull();
  expect(lerHabito('comi 2 coxinhas', ctx())!.acao).toMatchObject({ xs: [{ q: 2, k: 464 }] });
  expect(lerHabito('almocei 300 g de arroz', ctx())!.acao).toMatchObject({ xs: [{ n: 'Arroz', q: 300, u: 'g', k: 384 }] });
});
test('o que a base não conhece pede as kcal; com as kcal, grava', () => {
  expect(lerHabito('comi um bolinho da tia', ctx())!.falta).toMatch(/escreva as kcal/);
  expect(lerHabito('comi um bolinho da tia 180 kcal', ctx())!.acao).toMatchObject({ xs: [{ n: 'Bolinho da tia', k: 180 }] });
});
test('com valor em reais é gasto, e sem dieta a comida não vira registro', () => {
  expect(lerHabito('comi coxinha 8 reais', ctx())).toBeNull();
  expect(lerHabito('comi uma coxinha', ctx([], HABITOS.filter(g => g.kind !== 'diet')))).toBeNull();
});
test('água: ml, litros e copos; sem número, um copo', () => {
  expect(lerHabito('bebi 500 ml de água', ctx())!.acao).toEqual({ k: 'agua', ml: 500 });
  expect(lerHabito('1,5 L de água', ctx())!.acao).toEqual({ k: 'agua', ml: 1500 });
  expect(lerHabito('tomei 2 copos de água', ctx())!.acao).toEqual({ k: 'agua', ml: 500 });
  expect(lerHabito('bebi água', ctx())!.acao).toEqual({ k: 'agua', ml: 250 });
  expect(lerHabito('bebi 500 ml de água', ctx([{ id: 'x', goal_id: 'w', user_id: 'eu', amount: 750, note: null, on_day: '2026-10-25' }]))!.detalhe).toBe('fica 1,3 L hoje de 2 L');
});
test('corrida com distância e tempo, e o tempo como se fala', () => {
  const l = lerHabito('corri 5 km em 30 min', ctx())!;
  expect(l.acao).toEqual({ k: 'corrida', km: 5, min: 30 });
  expect(l.detalhe).toBe('30 min · 6:00/km');
  expect(lerHabito('corri 10 km', ctx())!.acao).toEqual({ k: 'corrida', km: 10, min: 0 });
  expect([lerMinutos('1h30'), lerMinutos('1 hora e meia'), lerMinutos('45 min'), lerMinutos('32:30')]).toEqual([90, 90, 45, 32.5]);
});
test('leitura: páginas lidas ou até a página, no livro de agora', () => {
  expect(lerHabito('li 20 páginas', ctx())!.acao).toEqual({ k: 'paginas', n: 20, pg: null, livro: 'a' });
  const ate = lerHabito('li até a página 150', ctx())!;
  expect(ate.acao).toEqual({ k: 'paginas', n: 32, pg: 150, livro: 'a' });
  expect(ate.detalhe).toBe('em Torto arado · até a página 150');
  expect(lerHabito('li até a página 400', ctx())!.falta).toMatch(/264 páginas/);
});
test('sono: as horas ou o horário; a noite já anotada não entra de novo', () => {
  expect(lerHabito('dormi 7h', ctx())!.acao).toEqual({ k: 'sono', h: 7, bed: null, wake: null });
  expect(lerHabito('dormi das 23h às 7h', ctx())!.acao).toMatchObject({ bed: '23:00', wake: '07:00' });
  expect(lerHabito('dormi 7:30', ctx())!.acao).toMatchObject({ h: 7.5 });
  expect(lerHabito('dormi 7h', ctx([{ id: 'n', goal_id: 's', user_id: 'eu', amount: 6, note: null, on_day: '2026-10-25' }]))!.ja).toBe(true);
});
test('estudo na matéria do nome', () => {
  expect(lerHabito('estudei 40 min de história', ctx())!.acao).toEqual({ k: 'estudo', min: 40, sid: 'm2' });
  expect(lerHabito('estudei 1h30', ctx())!.detalhe).toBe('estudo de hoje');
});
test('do seu jeito, pelo nome: meditei marca o Meditar; peso 80,5 no Peso', () => {
  expect(lerHabito('meditei', ctx())!.acao).toEqual({ k: 'marcar', n: 1 });
  expect(lerHabito('meditei', ctx([{ id: 'm', goal_id: 'med', user_id: 'eu', amount: 1, note: null, on_day: '2026-10-25' }]))!.ja).toBe(true);
  expect(lerHabito('peso 80,5', ctx())!.acao).toEqual({ k: 'numero', n: 80.5 });
  expect(lerHabito('peso', ctx())).toBeNull();
  expect(lerHabito('lavar louça', ctx())).toBeNull();
});
test('no Anotar: o tipo Hábito, a troca só quando cabe e o resto como antes', () => {
  const c = anot();
  expect(lerTexto('comi uma coxinha, leite, luz dia 10 120', c).map(p => p.tipo)).toEqual(['habito', 'compra', 'conta']);
  const p = parte('comi uma coxinha', 'habito', c);
  expect(p).toMatchObject({ tipo: 'habito', titulo: 'Coxinha', detalhe: '232 kcal fora do plano' });
  expect(tiposDe(c, 'comi uma coxinha').map(t => t[0])).toContain('habito');
  expect(tiposDe(c, 'lavar louça').map(t => t[0])).not.toContain('habito');
  expect(parte('lavar louça', 'habito', c).tipo).toBe('tarefa');
  expect(adivinhar('comi coxinha 8 reais', c)).toBe('gasto');
  expect(faltaNaParte(parte('comi um bolinho da tia', 'habito', c))).toMatch(/kcal/);
});
test('partes no mesmo hábito viram uma gravação só', () => {
  const c = ctx();
  const J = juntarLeituras(['comi uma coxinha', 'comi 2 pães de queijo', 'bebi 500 ml', 'bebi 300 ml', 'meditei', 'comi um bolinho da tia'].map(b => lerHabito(b, c)!));
  expect(J.map(l => l.goal)).toEqual(['d', 'w', 'med']);
  expect(J[0].acao).toMatchObject({ k: 'fora', xs: [{ n: 'Coxinha' }, { n: 'Pão de queijo', q: 2 }] });
  expect(J[1].acao).toEqual({ k: 'agua', ml: 800 });
});
test('"e meia" não separa a parte', () => {
  expect(lerTexto('estudei 1 hora e meia, corri 5 km e li 10 páginas', anot()).map(p => p.titulo)).toEqual(['1h30 de estudo', '5 km de corrida', '10 páginas']);
});
test('ajustar na linha: a quantidade refaz as kcal; as kcal escritas valem', () => {
  const c = ctx();
  expect(lerHabito('comi uma coxinha', c, { q: 2 })!.acao).toMatchObject({ xs: [{ q: 2, k: 464 }] });
  expect(lerHabito('comi uma coxinha', c, { q: 2, k: 400 })!.acao).toMatchObject({ xs: [{ q: 2, k: 400 }] });
  const bolo = lerHabito('comi um bolinho da tia', c, { k: 180 })!;
  expect(bolo.falta).toBeNull();
  expect(bolo.campos.map(x => x.k)).toEqual(['q', 'k']);
  expect(lerHabito('corri 5 km em 30 min', c, { km: 6 })!.detalhe).toBe('30 min · 5:00/km');
  expect(lerHabito('dormi 7h', c, { h: 8 })!.titulo).toBe('Noite de 8h');
  expect(lerHabito('estudei 40 min', c, { sid: 'm1', min: 50 })!.acao).toEqual({ k: 'estudo', min: 50, sid: 'm1' });
});
test('com dois hábitos do mesmo tipo, a linha deixa escolher em qual entra', () => {
  const c = ctx([], [...HABITOS, H('w2', 'water', 'Água do treino')]);
  const l = lerHabito('bebi 500 ml', c)!;
  expect(l.goal).toBe('w');
  expect(l.escolhas[0]).toMatchObject({ k: 'goal', opcoes: [['w', 'Água'], ['w2', 'Água do treino']] });
  expect(lerHabito('bebi 500 ml', c, { goal: 'w2' })!.goal).toBe('w2');
  expect(lerHabito('bebi 500 ml', ctx())!.escolhas).toEqual([]);
  const livros = ctx([], HABITOS.map(g => (g.kind === 'read' ? { ...g, cfg: { books: [{ id: 'a', t: 'Torto arado', n: 264, at: 118 }, { id: 'b', t: 'Itamar', n: 100, at: 10 }], cur: 'a' } } : g)));
  const li = lerHabito('li 20 páginas', livros)!;
  expect(li.escolhas.find(e => e.k === 'livro')!.opcoes.map(o => o[0]).sort()).toEqual(['a', 'b']);
  expect(lerHabito('li 20 páginas', livros, { livro: 'b' })!.detalhe).toBe('em Itamar');
});
