/* O Anotar: separa, adivinha o tipo e tira do texto o que entendeu. Hoje é terça, 21/10/2026. */
import { adivinhar, lerQtd, lerQuando, lerTexto, separar } from '../src/dados/regras/anotar';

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
