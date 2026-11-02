/* O Anotar: separa, adivinha o tipo e tira do texto o que entendeu. Hoje é terça, 21/10/2026. */
import { adivinhar, faltaNaParte, deUmaVez, foraDoLimite, semRepetir, lerQtd, lerQuando, lerTexto, parte, separar, tiposDe } from '../src/dados/regras/anotar';

const H = '2026-10-21';
const ctx = { lista: ['Leite'], frequentes: ['Ração do Thor'] };

test('separa por vírgula, ponto e vírgula e " e ", sem quebrar valor nem dias da semana', () => {
  expect(separar('leite, luz 150,50 dia 10; lixo terça e pão')).toEqual(['leite', 'luz 150,50 dia 10', 'lixo terça', 'pão']);
  expect(separar('academia seg, qua e sex')).toEqual(['academia seg, qua e sex']);
});

test('adivinha o tipo', () => {
  expect(adivinhar('leite', ctx, H)).toBe('compra');
  expect(adivinhar('2 kg de batata', ctx, H)).toBe('compra');
  expect(adivinhar('ração do thor', ctx, H)).toBe('compra');
  expect(adivinhar('luz 180', ctx, H)).toBe('conta');
  expect(adivinhar('aluguel dia 5 R$ 1.200', ctx, H)).toBe('conta');
  expect(adivinhar('dentista sexta 15h', ctx, H)).toBe('compromisso');
  expect(adivinhar('lavar o carro amanhã', ctx, H)).toBe('tarefa');
  expect(adivinhar('lixo terça', ctx, H)).toBe('tarefa');
});

test('lê dia, hora e repetição e limpa o título', () => {
  expect(lerQuando('lixo amanhã às 20h', H)).toMatchObject({ titulo: 'Lixo', dia: '2026-10-22', hora: '20:00' });
  expect(lerQuando('regar as plantas toda semana', H)).toMatchObject({ titulo: 'Regar as plantas', repete: 7 });
  expect(lerQuando('Faxina do sábado', H)).toMatchObject({ titulo: 'Faxina do sábado', dia: null });
  expect(lerQuando('estudar 2h', H)).toMatchObject({ hora: null });
  expect(lerQuando('pagar escola dia 10', H).dia).toBe('2026-11-10'); // o dia 10 já passou: o do mês que vem
});

test('lê a quantidade da compra', () => {
  expect(lerQtd('2 kg de batata')).toEqual({ titulo: 'Batata', qtd: '2 kg' });
  expect(lerQtd('ovos 30')).toEqual({ titulo: 'Ovos', qtd: '30 un' });
  expect(lerQtd('arroz tipo 1')).toEqual({ titulo: 'Arroz tipo 1', qtd: '' });
});

test('o texto inteiro vira partes prontas para gravar, e o que já está na lista é avisado', () => {
  const ps = lerTexto('leite, luz 150,50 dia 30, lixo amanhã 20h', ctx, H);
  expect(ps.map(p => p.tipo)).toEqual(['compra', 'conta', 'tarefa']);
  expect(ps[0]).toMatchObject({ ja: true, detalhe: 'já está na lista' });
  expect(ps[1]).toMatchObject({ titulo: 'Luz', valor: 150.5, diaVence: 30, inicio: '2026-10-01' });
  expect(ps[2]).toMatchObject({ titulo: 'Lixo', dia: '2026-10-22', hora: '20:00', detalhe: 'Amanhã · 20h' });
});

describe('gasto e abastecimento', () => {
  const carro = { combustivel: 'g', preco: (f: string) => (f === 'g' ? 6.2 : 0) };
  test('valor sem dia de vencimento é gasto; com o nome do combustível e carro cadastrado, é abastecimento', () => {
    expect(adivinhar('padaria 12,50', ctx, H)).toBe('gasto');
    expect(adivinhar('uber 25', ctx, H)).toBe('gasto');
    expect(adivinhar('gastei 30 no cinema', ctx, H)).toBe('gasto');
    expect(adivinhar('luz 180', ctx, H)).toBe('conta');
    expect(adivinhar('luz 150,50 dia 10', ctx, H)).toBe('conta');
    expect(adivinhar('ovos 30', ctx, H)).toBe('compra');
    expect(adivinhar('gasolina 200', ctx, H)).toBe('gasto'); // sem carro, vira gasto (Transporte)
    expect(adivinhar('gasolina 200', { ...ctx, carro }, H)).toBe('abastecer');
    expect(adivinhar('abasteci 40 l 240', { ...ctx, carro }, H)).toBe('abastecer');
  });

  test('lê o valor, o dia e o nome do gasto', () => {
    expect(lerTexto('farmácia 47,80 ontem', ctx, H)[0]).toMatchObject({ tipo: 'gasto', titulo: 'Farmácia', valor: 47.8, dia: '2026-10-20', detalhe: 'R$ 47,80 · ontem' });
    expect(lerTexto('gastei 30 no uber', ctx, H)[0]).toMatchObject({ tipo: 'gasto', titulo: 'Uber', valor: 30, dia: H });
  });

  test('lê o combustível, os litros e o preço do litro (dos litros ou do último abastecimento)', () => {
    const c = { ...ctx, carro };
    expect(lerTexto('gasolina 200', c, H)[0]).toMatchObject({ tipo: 'abastecer', titulo: 'Gasolina', combustivel: 'g', valor: 200, preco: 6.2 });
    expect(lerTexto('abasteci etanol 40 l 180', c, H)[0]).toMatchObject({ combustivel: 'e', litros: 40, valor: 180, preco: 4.5 });
    expect(lerTexto('etanol 150', c, H)[0]).toMatchObject({ combustivel: 'e', preco: null, detalhe: 'R$ 150,00 · falta o preço do litro' });
  });

  test('o que falta para gravar vira a frase do erro', () => {
    const c = { ...ctx, carro };
    expect(faltaNaParte(parte('almoço', 'gasto', ctx, H))).toBe('Escreva quanto foi o gasto, como "almoço 25".');
    expect(faltaNaParte(parte('etanol 150', 'abastecer', c, H))).toMatch(/os litros/);
    expect(faltaNaParte(parte('gasolina 200', 'abastecer', c, H))).toBeNull();
    expect(tiposDe(ctx).map(t => t[0])).not.toContain('abastecer');
    expect(tiposDe(c).map(t => t[0])).toContain('abastecer');
  });
});

test('no Grátis, a tarefa e o gasto que passam do limite ficam de fora; compra, conta e o que já existe não contam', () => {
  const ps = ['lixo terça', 'regar plantas', 'almoço 25', 'leite', 'pão', 'uber 18'].map((b, i) => parte(b, (['tarefa', 'tarefa', 'gasto', 'compra', 'compra', 'gasto'] as const)[i], ctx, H));
  /* cabe mais 1 tarefa e 1 gasto */
  expect([...foraDoLimite(ps, () => 1)]).toEqual([1, 5]);
  /* no limite: só as compras entram ('leite' já está na lista e também não conta) */
  expect([...foraDoLimite(ps, () => 0)]).toEqual([0, 1, 2, 5]);
  /* sem limite (Plus ou planos desligados) */
  expect(foraDoLimite(ps, () => Infinity).size).toBe(0);
});

test('no Grátis, a conta e a tarefa que se repetem e passam do limite entram de uma vez (Gus, 02/11)', () => {
  const ps = ['luz dia 10 120', 'aluguel dia 5 1500', 'lixo toda semana', 'regar plantas', 'leite'].map((b, i) => parte(b, (['conta', 'conta', 'tarefa', 'tarefa', 'compra'] as const)[i], ctx, H));
  /* cabe mais 1 conta que se repete e nenhuma tarefa que se repete: a 2ª conta e o lixo entram de uma vez; a tarefa sem repetir e a compra, não mudam */
  expect([...deUmaVez(ps, k => (k === 'bills' ? 1 : 0))]).toEqual([1, 2]);
  expect(deUmaVez(ps, () => Infinity).size).toBe(0);
  expect(semRepetir(ps[1])).toMatchObject({ tipo: 'conta', umaVez: true });
  expect(semRepetir(ps[2])).toMatchObject({ tipo: 'tarefa', repete: null });
});

test('"ideia:" guarda uma anotação só sua: com o prefixo no começo, o texto inteiro; no meio, só aquela parte', () => {
  expect(lerTexto('ideia: festa surpresa, balões e bolo', ctx, H)).toEqual([
    expect.objectContaining({ tipo: 'nota', titulo: 'Festa surpresa, balões e bolo', texto: 'Festa surpresa, balões e bolo', detalhe: 'só você vê, em Anotações' }),
  ]);
  expect(lerTexto('Nota — senha do portão 4321', ctx, H)[0]).toMatchObject({ tipo: 'nota', texto: 'Senha do portão 4321' });
  const ps = lerTexto('leite, ideia: viagem para Paraty', ctx, H);
  expect(ps.map(p => p.tipo)).toEqual(['compra', 'nota']);
  expect(ps[1]).toMatchObject({ titulo: 'Viagem para Paraty' });
  /* "ideia:" sozinho não grava nada; "ideia viagem" (sem dois-pontos) continua tarefa */
  expect(separar('ideia:')).toEqual([]);
  expect(adivinhar('ideia viagem', ctx, H)).toBe('tarefa');
  /* trocar o tipo também chega em Anotação */
  expect(tiposDe(ctx, 'comprar presente').map(t => t[0])).toContain('nota');
  expect(parte('comprar presente', 'nota', ctx, H)).toMatchObject({ tipo: 'nota', texto: 'Comprar presente' });
});
