/* O caminho entre as páginas: a página abre no alto quando a pessoa chega, guarda a rolagem quando ela volta, e o voltar diz de onde veio. */
import { chavesDo, chegouVoltando, nomeDoVoltar } from '../src/lib/caminho';

test('as chaves do caminho, só as rotas', () => {
  expect(chavesDo({ history: [{ type: 'route', key: 'eu' }, { type: 'drawer', key: 'x' }, { type: 'route', key: 'treino' }] })).toEqual(['eu', 'treino']);
  expect(chavesDo(undefined)).toEqual([]);
});

test('voltar de Supino para Treino guarda a rolagem; abrir Treino de novo começa no alto', () => {
  /* Eu → Treino → Supino, e o voltar */
  expect(chegouVoltando(['eu', 'treino', 'supino'], ['eu', 'treino'])).toBe(true);
  /* Eu → Treino: chegou */
  expect(chegouVoltando(['eu'], ['eu', 'treino'])).toBe(false);
  /* Treino já estava no caminho e a pessoa abriu de novo pelo Hoje: vai para o fim, chegou */
  expect(chegouVoltando(['treino', 'index'], ['index', 'treino'])).toBe(false);
  /* trocar de aba sem voltar (Hoje → Finanças): não é volta */
  expect(chegouVoltando(['index', 'carro'], ['index', 'dinheiro'])).toBe(false);
});

test('o voltar diz o nome de onde a pessoa veio; aberta direto (link, aviso), o do endereço', () => {
  const nomes = new Map([['index', 'Hoje'], ['eu', 'Pessoal'], ['treino', 'Treino']]);
  expect(nomeDoVoltar(['index', 'carro'], nomes, 'Finanças')).toBe('Hoje');
  expect(nomeDoVoltar(['eu', 'treino', 'supino'], nomes, 'Pessoal')).toBe('Treino');
  expect(nomeDoVoltar(['carro'], nomes, 'Finanças')).toBe('Finanças');
  expect(nomeDoVoltar(['x', 'carro'], nomes, 'Finanças')).toBe('Finanças');
});
