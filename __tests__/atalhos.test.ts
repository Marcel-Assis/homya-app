/* Atalhos editáveis do Dinheiro e do Pessoal (Gus 02/11): guardados na tela "hoje" com o prefixo da seção, sem tocar nos blocos do Hoje */
import { CARTOES_DO_HOJE, ATALHOS_DO_DINHEIRO, ATALHOS_DO_PESSOAL, aVistaNaSecao, atalhosDoDinheiro, atalhosDoPessoal, chaveDoAtalho, comOrdemNaSecao, ligadoNaSecao } from '../src/dados/regras/atalhos';
import { mudarNa } from '../src/dados/regras/telas';

const VAZIA = { on: [], off: [], order: [], at: 0 };
const D = ATALHOS_DO_DINHEIRO;
const P = ATALHOS_DO_PESSOAL;

test('quem nunca mexeu vê Gastos, Análises, Plano, Extrato e Carro no Dinheiro; o Mercado não (Compras é aba, Gus 16/11)', () => {
  const ex = atalhosDoDinheiro({ vista: 'tudo', carro: true, dep: false });
  expect(aVistaNaSecao(VAZIA, D, ex)).toEqual(['gastos', 'analises', 'plano', 'extrato', 'carro']);
  expect(aVistaNaSecao(VAZIA, D, atalhosDoDinheiro({ vista: 'tudo', carro: true, dep: false, bolsos: true })).slice(0, 4)).toEqual(['gastos', 'analises', 'plano', 'bolsos']);
});

test('o Mercado sai no Seu; o Carro sai na Da casa sem carro; o dependente não cria conta nem gasto', () => {
  expect(atalhosDoDinheiro({ vista: 'eu', carro: true, dep: false })).not.toContain('mercado');
  expect(atalhosDoDinheiro({ vista: 'casa', carro: false, dep: false })).not.toContain('carro');
  expect(atalhosDoDinheiro({ vista: 'eu', carro: false, dep: false })).toContain('carro');
  const dep = atalhosDoDinheiro({ vista: 'tudo', carro: false, dep: true });
  expect(dep).not.toContain('novogasto');
  expect(dep).not.toContain('novaconta');
  expect(dep).not.toContain('carro');
});

test('ligar Renda e tirar o Plano grava com o prefixo, sem mexer nos blocos do Hoje', () => {
  let c = mudarNa(VAZIA, chaveDoAtalho(D, 'renda'), true, false, 1);
  c = mudarNa(c, chaveDoAtalho(D, 'plano'), false, true, 2);
  c = mudarNa(c, 'mercado', false, true, 3); // o bloco Linha do mercado do Hoje
  expect(c.on).toEqual(['d_renda']);
  expect(c.off).toEqual(['d_plano', 'mercado']);
  expect(ligadoNaSecao(c, D, 'mercado')).toBe(false);
  expect(aVistaNaSecao(c, D, atalhosDoDinheiro({ vista: 'tudo', carro: true, dep: false }))).toEqual(['gastos', 'analises', 'extrato', 'carro', 'renda']);
});

test('a ordem de uma seção não apaga a da outra', () => {
  let c = comOrdemNaSecao(VAZIA, D, ['carro', 'analises'], 1);
  c = comOrdemNaSecao(c, P, ['respirar', 'semana'], 2);
  expect(c.order).toEqual(['d_carro', 'd_analises', 'p_respirar', 'p_semana']);
  expect(aVistaNaSecao(c, D, atalhosDoDinheiro({ vista: 'tudo', carro: true, dep: false })).slice(0, 3)).toEqual(['carro', 'analises', 'gastos']);
  const ex = atalhosDoPessoal({ habitos: true, passados: 0, calma: false });
  expect(aVistaNaSecao(c, P, ex)).toEqual(['respirar', 'semana', 'mes', 'listas', 'ideias']);
});

test('Pessoal: sem Hábitos ficam só os que não são de hábito; Pausados só com algum; Respirar sai quando já é hábito', () => {
  expect(atalhosDoPessoal({ habitos: false, passados: 3, calma: false })).toEqual(['listas', 'respirar', 'notas', 'tarefas']);
  expect(atalhosDoPessoal({ habitos: true, passados: 2, calma: true })).toContain('passados');
  expect(atalhosDoPessoal({ habitos: true, passados: 2, calma: true })).not.toContain('respirar');
});

test('Planos pessoais aparecem no resumo apenas quando existem e a pessoa não ocultou o cartão',()=>{
  expect(aVistaNaSecao(VAZIA,CARTOES_DO_HOJE,['tarefas'])).toEqual(['tarefas']);
  expect(aVistaNaSecao(VAZIA,CARTOES_DO_HOJE,['tarefas','planos'])).toContain('planos');
  const c=mudarNa(VAZIA,chaveDoAtalho(CARTOES_DO_HOJE,'planos'),false,true,1);
  expect(aVistaNaSecao(c,CARTOES_DO_HOJE,['tarefas','planos'])).toEqual(['tarefas']);
});
