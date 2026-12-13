/* Editar linhas da Casa: quais linhas existem e a ordem que a pessoa escolheu (as chaves do PWA) */
import { chavesDaCasa, ordemNa } from '../src/dados/regras/linhasDaCasa';

test('as linhas que existem dependem do placar, de quem mora junto e de ter tarefa feita', () => {
  expect(chavesDaCasa({ jogo: true, mural: true, quem: true })).toEqual(['notas', 'pets', 'pontos', 'mural', 'filmes', 'analises']);
  expect(chavesDaCasa({ jogo: false, mural: false, quem: false })).toEqual(['notas', 'pets', 'filmes']);
});

test('a ordem da pessoa vem primeiro; o que ela não ordenou fica no fim e o que não existe some', () => {
  const c = { on: [], off: [], order: ['filmes', 'liga', 'notas'], at: 1 };
  expect(ordemNa(c, ['notas', 'pontos', 'mural', 'filmes'])).toEqual(['filmes', 'notas', 'pontos', 'mural']);
  expect(ordemNa({ ...c, order: [] }, ['notas', 'filmes'])).toEqual(['notas', 'filmes']);
});
