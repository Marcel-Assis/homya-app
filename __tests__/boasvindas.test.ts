/* Boas-vindas: os passos de cada caminho, o que some morando sozinho(a) e o que as respostas gravam */
import { aplicarDe, metasDe, primeirosPassos, type CtxPassos, metasLigadas, nomePronto, NOMES_SOZINHO, passosDe, resumoDe } from '../src/dados/regras/boasvindas';

test('criar tem 5 passos; sozinho(a) pula o nome da casa; o convite tem 2', () => {
  expect(passosDe('criar', false)).toEqual(['apelido', 'quem', 'casa', 'metas', 'resumo']);
  expect(passosDe('criar', true)).toEqual(['apelido', 'quem', 'metas', 'resumo']);
  expect(passosDe('entrar', false)).toEqual(['codigo', 'apelido']);
});

test('sozinho(a), "Dividir as tarefas" não aparece e não vale, mesmo marcado antes', () => {
  expect(metasDe(true).map(m => m[0])).not.toContain('dividir');
  expect(metasDe(false)).toHaveLength(9);
  expect(metasLigadas(['dividir', 'mercado'], true)).toEqual(['mercado']);
  expect(NOMES_SOZINHO).toContain(nomePronto(true, 0.5));
});

test('o resumo mostra só o que veio das respostas, mais os pontos', () => {
  expect(resumoDe([], false).map(r => r[0])).toEqual(['game']);
  expect(resumoDe(['lembrar', 'mercado', 'dividir'], false).map(r => r[0])).toEqual(['amanha', 'mercado', 'cinco', 'tres', 'game']);
});

test('o que fica gravado: pontos desligados sozinho(a), blocos que a pessoa desligou e as 3 tarefas', () => {
  expect(aplicarDe({ quem: 'alone', metas: ['cuidar'], res: {} })).toEqual({ sozinho: true, metas: ['cuidar'], ocultar: ['game'], blocosDesligados: [], tres: false, cinco: false });
  expect(aplicarDe({ quem: 'couple', metas: ['dividir', 'mercado'], res: {} })).toMatchObject({ ocultar: [], blocosDesligados: [], tres: true, cinco: true });
  expect(aplicarDe({ quem: 'family', metas: ['dividir', 'mercado'], res: { tres: false, mercado: false, cinco: false } })).toMatchObject({ blocosDesligados: ['mercado'], tres: false, cinco: false });
  expect(aplicarDe({ quem: 'alone', metas: [], res: { game: true } }).ocultar).toEqual([]);
});

const nada = { tarefas: false, compras: false, contas: false, gastos: false, agenda: false, habito: false, juntar: false };
const ctxP = (o: Partial<CtxPassos> = {}): CtxPassos => ({ sozinho: false, dinheiro: true, compras: true, habitos: true, tem: nada, ...o });

test('primeiros passos: na ordem das respostas, até 3, completados pelo padrão (tarefas, compras, contas)', () => {
  expect(primeirosPassos(['agenda', 'cuidar'], ctxP()).map(p => p.k)).toEqual(['agenda', 'cuidar', 'lembrar']);
  expect(primeirosPassos([], ctxP()).map(p => [p.k, p.ex])).toEqual([['lembrar', 'dentista quinta 15h'], ['mercado', 'leite, pão, café'], ['contas', 'luz dia 10']]);
});

test('primeiros passos: o que não vale fica fora (dependente sem Dinheiro, dividir morando sozinho) e o feito vem marcado', () => {
  expect(primeirosPassos(['dividir', 'contas', 'gastos'], ctxP({ sozinho: true, dinheiro: false })).map(p => p.k)).toEqual(['lembrar', 'mercado']);
  expect(primeirosPassos([], ctxP({ tem: { ...nada, compras: true } })).map(p => p.feito)).toEqual([false, true, false]);
});

test('"Chegar a um objetivo grande" vira o primeiro passo de criar um projeto, feito quando ele existe', () => {
  const c = { sozinho: true, dinheiro: true, compras: true, habitos: true, tem: { tarefas: false, compras: false, contas: false, gastos: false, agenda: false, habito: false, juntar: false } };
  expect(primeirosPassos(['grande'], c)[0]).toMatchObject({ k: 'grande', feito: false });
  expect(primeirosPassos(['grande'], { ...c, tem: { ...c.tem, projeto: true } })[0].feito).toBe(true);
});
