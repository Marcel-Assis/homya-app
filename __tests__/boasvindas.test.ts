/* Boas-vindas: os passos de cada caminho, o que some morando sozinho(a) e o que as respostas gravam */
import { aplicarDe, metasDe, metasLigadas, nomePronto, NOMES_SOZINHO, passosDe, resumoDe } from '../src/dados/regras/boasvindas';

test('criar tem 5 passos; sozinho(a) pula o nome da casa; o convite tem 2', () => {
  expect(passosDe('criar', false)).toEqual(['apelido', 'quem', 'casa', 'metas', 'resumo']);
  expect(passosDe('criar', true)).toEqual(['apelido', 'quem', 'metas', 'resumo']);
  expect(passosDe('entrar', false)).toEqual(['codigo', 'apelido']);
});

test('sozinho(a), "Dividir as tarefas" não aparece e não vale, mesmo marcado antes', () => {
  expect(metasDe(true).map(m => m[0])).not.toContain('dividir');
  expect(metasDe(false)).toHaveLength(8);
  expect(metasLigadas(['dividir', 'mercado'], true)).toEqual(['mercado']);
  expect(NOMES_SOZINHO).toContain(nomePronto(true, 0.5));
});

test('o resumo mostra só o que veio das respostas, mais os pontos', () => {
  expect(resumoDe([], false).map(r => r[0])).toEqual(['game']);
  expect(resumoDe(['lembrar', 'mercado', 'dividir'], false).map(r => r[0])).toEqual(['amanha', 'mercado', 'tres', 'game']);
});

test('o que fica gravado: pontos desligados sozinho(a), blocos que a pessoa desligou e as 3 tarefas', () => {
  expect(aplicarDe({ quem: 'alone', metas: ['cuidar'], res: {} })).toEqual({ sozinho: true, metas: ['cuidar'], ocultar: ['game'], blocosDesligados: [], tres: false });
  expect(aplicarDe({ quem: 'couple', metas: ['dividir', 'mercado'], res: {} })).toMatchObject({ ocultar: [], blocosDesligados: [], tres: true });
  expect(aplicarDe({ quem: 'family', metas: ['dividir', 'mercado'], res: { tres: false, mercado: false } })).toMatchObject({ blocosDesligados: ['mercado'], tres: false });
  expect(aplicarDe({ quem: 'alone', metas: [], res: { game: true } }).ocultar).toEqual([]);
});
