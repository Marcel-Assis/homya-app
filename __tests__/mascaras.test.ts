/* as máscaras dos campos de número (src/lib/mascaras.ts): digitar só algarismos e o campo põe a vírgula, os dois-pontos e as barras */
import { lerValor } from '../src/dados/regras/compras';
import { lerNumero } from '../src/dados/regras/habitos/base';
import { minutosDaCorrida } from '../src/dados/regras/habitos/corrida';
import { aplicarMascara, type Mascara } from '../src/lib/mascaras';

/* digita tecla por tecla, como no teclado ('<' apaga a última) */
function digitar(m: Mascara, teclas: string, inicio = '') {
  let texto = inicio,
    livre = false;
  for (const k of teclas) {
    const novo = k === '<' ? texto.slice(0, -1) : texto + k;
    const r = aplicarMascara(m, texto, novo, texto ? livre : false);
    texto = r.texto;
    livre = r.livre;
  }
  return texto;
}

describe('decimal: da direita para a esquerda, com duas casas', () => {
  test('5, 2, 0 vira 5,20', () => {
    expect(digitar('decimal', '5')).toBe('0,05');
    expect(digitar('decimal', '52')).toBe('0,52');
    expect(digitar('decimal', '520')).toBe('5,20');
  });
  test('o milhar ganha o ponto e os leitores entendem', () => {
    const t = digitar('decimal', '123456');
    expect(t).toBe('1.234,56');
    expect(lerValor(t)).toBe(1234.56);
    expect(lerNumero(t)).toBe(1234.56);
  });
  test('apagar tira o último algarismo', () => {
    expect(digitar('decimal', '520<')).toBe('0,52');
    expect(digitar('decimal', '5<')).toBe('');
  });
  test('zero à esquerda não entra', () => expect(digitar('decimal', '00012')).toBe('0,12'));
  test('tocar a vírgula deixa escrever livre', () => {
    expect(digitar('decimal', '5,')).toBe('5,');
    expect(digitar('decimal', '5,2')).toBe('5,2');
    expect(digitar('decimal', '80.5')).toBe('80,5');
    expect(lerNumero(digitar('decimal', '5,2'))).toBe(5.2);
  });
  test('apagar tudo volta para a máscara', () => expect(digitar('decimal', '5,<<<7')).toBe('0,07'));
  test('valor que já vem escrito de outro jeito fica livre para editar', () => {
    expect(digitar('decimal', '0', '1500')).toBe('15000');
    expect(digitar('decimal', '<', '12,5')).toBe('12,');
    expect(digitar('decimal', '<', '12,50')).toBe('1,25');
  });
  test('valor já preenchido com milhar segue a mesma máscara do campo vazio (DEC-M-258)', () => {
    expect(digitar('decimal', '<', '3200,00')).toBe('320,00');
    expect(digitar('decimal', '<<<<<<350000', '3200,00')).toBe('3.500,00');
  });
});

describe('tempo: minutos, m:ss e h:mm:ss', () => {
  test('até 2 algarismos são minutos', () => {
    expect(digitar('tempo', '32')).toBe('32');
    expect(minutosDaCorrida('32')).toBe(32);
  });
  test('32:30 e 1:05:00', () => {
    expect(digitar('tempo', '3230')).toBe('32:30');
    expect(minutosDaCorrida(digitar('tempo', '3230'))).toBe(32.5);
    expect(digitar('tempo', '10500')).toBe('1:05:00');
    expect(minutosDaCorrida(digitar('tempo', '10500'))).toBe(65);
  });
  test('apagar anda para trás', () => expect(digitar('tempo', '3230<')).toBe('3:23'));
});

describe('hora e data', () => {
  test('hora', () => {
    expect(digitar('hora', '7')).toBe('7');
    expect(digitar('hora', '730')).toBe('7:30');
    expect(digitar('hora', '1930')).toBe('19:30');
    expect(digitar('hora', '19305')).toBe('19:30');
  });
  test('data', () => {
    expect(digitar('data', '15')).toBe('15');
    expect(digitar('data', '1503')).toBe('15/03');
    expect(digitar('data', '15032027')).toBe('15/03/2027');
    expect(digitar('data', '150<')).toBe('15');
  });
});
