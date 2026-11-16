/* Atalhos do alto da Casa: quais existem, quais aparecem e em que ordem, guardados na tela "casa" sem tocar nas linhas */
import { atalhoLigado, atalhosAVista, atalhosNaOrdem, atalhosQueExistem, chaveNaTela, comOrdemDosAtalhos } from '../src/dados/regras/atalhosDaCasa';
import { ordemNa } from '../src/dados/regras/linhasDaCasa';
import { mudarNa } from '../src/dados/regras/telas';

const VAZIA = { on: [], off: [], order: [], at: 0 };

test('quem nunca mexeu vê Tarefas, Faxina e Quem mora, nessa ordem (Compras virou aba do menu, Gus 16/11)', () => {
  const ex = atalhosQueExistem({ jogo: true, mural: true });
  expect(atalhosAVista(VAZIA, ex)).toEqual(['tarefas', 'faxina', 'moradores']);
});

test('Pontos só com o placar e Mural só com quem mora junto', () => {
  const ex = atalhosQueExistem({ jogo: false, mural: false });
  expect(ex).not.toContain('pontos');
  expect(ex).not.toContain('mural');
  expect(ex).toContain('notas');
});

test('ligar Anotações e tirar a Faxina; a chave grava com o prefixo, sem virar linha da Casa', () => {
  let c = mudarNa(VAZIA, chaveNaTela('notas'), true, false, 1);
  c = mudarNa(c, chaveNaTela('faxina'), false, true, 2);
  expect(c.on).toEqual(['a_notas']);
  expect(c.off).toEqual(['a_faxina']);
  expect(atalhoLigado(c, 'notas')).toBe(true);
  expect(atalhosAVista(c, atalhosQueExistem({ jogo: true, mural: true }))).toEqual(['tarefas', 'moradores', 'notas']);
  // a linha Anotações da Casa continua ligada (outra chave)
  expect(c.off).not.toContain('notas');
});

test('reordenar guarda a ordem dos atalhos e mantém a das linhas da Casa', () => {
  const c = { ...VAZIA, order: ['filmes', 'notas'] };
  const n = comOrdemDosAtalhos(c, ['faxina', 'compras', 'tarefas'], 5);
  expect(n.order).toEqual(['filmes', 'notas', 'a_faxina', 'a_compras', 'a_tarefas']);
  expect(ordemNa(n, ['notas', 'filmes'])).toEqual(['filmes', 'notas']);
  const ex = atalhosQueExistem({ jogo: true, mural: true });
  expect(atalhosAVista(n, ex)).toEqual(['faxina', 'tarefas', 'moradores']);
  expect(atalhosNaOrdem(n, ex).slice(0, 4)).toEqual(['faxina', 'compras', 'tarefas', 'moradores']);
});

test('nunca passa de 30 chaves (o limite do banco)', () => {
  const c = { ...VAZIA, order: Array.from({ length: 25 }, (_, i) => `l${i}`) };
  expect(comOrdemDosAtalhos(c, ['compras', 'tarefas', 'faxina', 'notas', 'mural', 'filmes', 'gastos']).order).toHaveLength(30);
});
