/* A renda em fontes e partes (Finanças completa, lote 1, Gus 12/12/2026): recebe em partes, em dias diferentes, e fontes que
   variam (a média de 3 meses). Dezembro de 2026: dia 5 é sábado, dia 20 é domingo. */
import {
  caiuNoMes, detalheDaFonte, deveEntrar, diaDaParte, diasDeEntrada, errosDaFonte, fontesDaRendaAntiga, lerFontes, mediaDe3Meses,
  perguntaDoCaiu, previsaoDaFonte, rendaCerta, resumoDasFontes, type Fonte,
} from '../src/dados/regras/renda';

const DEZ = '2026-12-01';
const salario: Fonte = { id: 's', nome: 'Salário', jeito: 'partes', partes: [{ dia: 5, v: 2000 }, { dia: 20, v: 1100 }] };
const quarto: Fonte = { id: 'q', nome: 'Aluguel do quarto', jeito: 'uma', partes: [{ dia: 10, v: 400 }] };
const freela: Fonte = { id: 'f', nome: 'Freelas', jeito: 'cai', partes: [{ dia: 1, v: 500 }] };
const caiu = [
  { source: 'f', amount: 700, month: '2026-11-01' },
  { source: 'f', amount: 900, month: '2026-10-01' },
  { source: 'f', amount: 800, month: '2026-09-01' },
  { source: 'f', amount: 5000, month: '2026-05-01' }, // mais de 3 meses atrás: fora da média
  { source: null, amount: 100, month: '2026-11-01' },
];

describe('fontes de renda', () => {
  it('a média de 3 meses só olha os 3 meses antes, e só os que caíram', () => {
    expect(mediaDe3Meses('f', caiu, DEZ)).toBe(800);
    expect(mediaDe3Meses('f', caiu, '2026-11-01')).toBe(850);
    expect(mediaDe3Meses('s', caiu, DEZ)).toBeNull();
  });
  it('a previsão: a fixa é a soma das partes; a que varia, a média (ou o valor de costume sem histórico)', () => {
    expect(previsaoDaFonte(salario, caiu, DEZ)).toEqual({ v: 3100, media: false });
    expect(previsaoDaFonte(freela, caiu, DEZ)).toEqual({ v: 800, media: true });
    expect(previsaoDaFonte(freela, [], DEZ)).toEqual({ v: 500, media: false });
    expect(deveEntrar([salario, quarto, freela], caiu, DEZ)).toBe(4300);
  });
  it('incomes.amount leva só o que entra certo: as que variam entram pelo que caiu, sem contar duas vezes', () => {
    expect(rendaCerta([salario, quarto, freela])).toBe(3500);
    expect(rendaCerta([{ ...salario, varia: true }, quarto])).toBe(400);
  });
  it('dia útil: sábado e domingo voltam para a sexta; o dia 31 num mês curto vira o último dia', () => {
    expect(diaDaParte(salario, salario.partes[0], DEZ)).toBe('2026-12-05');
    expect(diaDaParte({ ...salario, util: true }, salario.partes[0], DEZ)).toBe('2026-12-04');
    expect(diaDaParte({ ...salario, util: true }, salario.partes[1], DEZ)).toBe('2026-12-18');
    expect(diaDaParte(quarto, { dia: 31, v: 1 }, '2027-02-01')).toBe('2027-02-28');
  });
  it('os textos da lista e do alto', () => {
    expect(detalheDaFonte(salario, false)).toEqual({ detalhe: 'em partes · dia 5 e dia 20', abaixo: '2.000 + 1.100' });
    expect(detalheDaFonte(quarto, false)).toEqual({ detalhe: 'todo dia 10', abaixo: null });
    expect(detalheDaFonte(freela, true)).toEqual({ detalhe: 'varia · quando cair', abaixo: 'média de 3 meses' });
    expect(diasDeEntrada([salario, quarto, freela], DEZ)).toBe(3);
    expect(resumoDasFontes([salario, quarto, freela], DEZ)).toBe('3 fontes · 3 dias de entrada');
  });
  it('"Freelas caiu?": pergunta da que varia e ainda não caiu; "Ainda não" esconde no mês', () => {
    expect(perguntaDoCaiu([salario, freela], caiu, '2026-12-03', [])).toEqual({ f: freela, sugestao: 800 });
    expect(perguntaDoCaiu([salario, freela], caiu, '2026-12-03', ['f|2026-12-01'])).toBeNull();
    expect(perguntaDoCaiu([freela], [...caiu, { source: 'f', amount: 650, month: DEZ }], '2026-12-03', [])).toBeNull();
    // a parte que varia só pergunta depois do dia dela
    const comissao: Fonte = { ...salario, varia: true };
    expect(perguntaDoCaiu([comissao], [], '2026-12-04', [])).toBeNull();
    expect(perguntaDoCaiu([comissao], [], '2026-12-05', [])?.sugestao).toBe(3100);
    expect(caiuNoMes(freela, caiu, '2026-11-01')).toBe(700);
  });
  it('quem tinha a renda de antes ganha uma fonte Salário, que pode mudar depois', () => {
    expect(fontesDaRendaAntiga(3000)).toEqual([{ id: 'salario', nome: 'Salário', jeito: 'uma', partes: [{ dia: 5, v: 3000 }] }]);
    expect(fontesDaRendaAntiga(0)).toEqual([]);
  });
  it('lerFontes limpa o que veio do banco', () => {
    expect(lerFontes(null)).toEqual([]);
    expect(lerFontes([{ id: 'a', nome: 'X', jeito: 'zz', partes: [{ dia: 40, v: -3 }] }, { nome: 'sem id' }])).toEqual([{ id: 'a', nome: 'X', jeito: 'uma', partes: [{ dia: 31, v: 0 }] }]);
  });
  it('o erro de cada campo fica embaixo do campo', () => {
    expect(errosDaFonte('', 'uma', [{ dia: '0', v: null }])).toEqual({ nome: 'Dê um nome, como Salário ou Freelas.', partes: { 0: { dia: 'De 1 a 31.', v: 'Escreva o valor, como 2.000,00.' } } });
    expect(errosDaFonte('Freelas', 'cai', [{ dia: '', v: null }])).toEqual({ partes: {} });
  });
});
