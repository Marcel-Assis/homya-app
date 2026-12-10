/* Boas-vindas: os passos de cada caminho, o que some morando sozinho(a) e o que as respostas gravam */
import {
  aplicarDe,
  colunasDaTarefaPronta,
  metasDe,
  metasNaPergunta,
  nomeDoCadastro,
  primeirosPassos,
  quandoDaTarefa,
  TAREFAS_PRONTAS,
  type CtxPassos,
  metasLigadas,
  nomePronto,
  NOMES_SOZINHO,
  passosDe,
  resumoDe,
} from '../src/dados/regras/boasvindas';
import { colunasDe, formDe } from '../src/dados/regras/tarefas';

test('criar tem 5 passos (com as tarefas da casa); sozinho(a) pula o nome da casa; com o nome da Apple ou do Google, o apelido sai', () => {
  expect(passosDe('criar', false)).toEqual(['apelido', 'quem', 'casa', 'cor', 'tarefas', 'metas']);
  expect(passosDe('criar', true)).toEqual(['apelido', 'quem', 'cor', 'tarefas', 'metas']);
  expect(passosDe('criar', false, true)).toEqual(['quem', 'casa', 'cor', 'tarefas', 'metas']);
  expect(passosDe('entrar', false)).toEqual(['codigo', 'apelido', 'cor']);
  expect(passosDe('entrar', false, true)).toEqual(['codigo', 'cor']);
});

test('o nome do cadastro: o primeiro nome, nunca o e-mail', () => {
  expect(nomeDoCadastro({ full_name: 'Bia Souza' })).toBe('Bia');
  expect(nomeDoCadastro({ given_name: 'Léo', full_name: 'Leonardo Lima' })).toBe('Léo');
  expect(nomeDoCadastro({ name: 'bia@teste.invalid' })).toBe('');
  expect(nomeDoCadastro(null)).toBe('');
});

test('a pergunta das necessidades não repete as tarefas da casa', () => {
  expect(metasNaPergunta(false).map(m => m[0])).not.toContain('dividir');
  expect(metasNaPergunta(false)).toHaveLength(8);
});

test('as tarefas prontas: 4 marcadas, e o "quando" em palavras', () => {
  expect(TAREFAS_PRONTAS.filter(t => t.marcada).map(t => t.titulo)).toEqual(['Lavar a louça', 'Tirar o lixo', 'Limpar o banheiro', 'Lavar roupa']);
  expect(quandoDaTarefa({ semana: [0, 1, 2, 3, 4, 5, 6], hora: '21:00' })).toBe('todo dia · 21h');
  expect(quandoDaTarefa({ semana: [5, 2], hora: '19:30' })).toBe('ter e sex · 19:30');
  expect(quandoDaTarefa({ semana: [6], hora: '' })).toBe('sábado');
  expect(quandoDaTarefa({ semana: [0, 6], hora: '' })).toBe('fim de semana');
});

test('a tarefa pronta vira colunas: todo dia, dias da semana, e o revezamento só morando junto', () => {
  const eu = '00000000-0000-4000-a000-0000000000b1';
  const louca = colunasDaTarefaPronta({ titulo: 'Lavar a louça', semana: [0, 1, 2, 3, 4, 5, 6], hora: '21:00' }, 'revezar', false, '2026-12-05', eu);
  expect(louca).toMatchObject({ recurrence_days: 1, due_time: '21:00', assigned_to: eu, opts: { rj: true } });
  const lixo = colunasDaTarefaPronta({ titulo: 'Tirar o lixo', semana: [2, 5], hora: '' }, 'livre', false, '2026-12-05', eu);
  expect(lixo).toMatchObject({ recurrence_days: 7, opts: { w: [2, 5] }, assigned_to: null, due_date: '2026-12-08' });
  expect(colunasDaTarefaPronta({ titulo: 'Lavar roupa', semana: [3], hora: '' }, 'revezar', true, '2026-12-05', eu).opts).not.toHaveProperty('rj');
});

test('sozinho(a), "Dividir as tarefas" não aparece e não vale, mesmo marcado antes', () => {
  expect(metasDe(true).map(m => m[0])).not.toContain('dividir');
  expect(metasDe(false)).toHaveLength(9);
  expect(metasLigadas(['dividir', 'mercado'], true)).toEqual(['mercado']);
  expect(NOMES_SOZINHO).toContain(nomePronto(true, 0.5));
});

test('o resumo mostra só o que veio das respostas, mais os pontos', () => {
  expect(resumoDe([], false).map(r => r[0])).toEqual(['game']);
  expect(resumoDe(['lembrar', 'mercado', 'dividir'], false).map(r => r[0])).toEqual(['amanha', 'mercado', 'cinco', 'game']);
});

test('o que fica gravado: pontos desligados sozinho(a), blocos que a pessoa desligou e os 5 itens', () => {
  expect(aplicarDe({ quem: 'alone', metas: ['cuidar'], res: {} })).toEqual({ sozinho: true, metas: ['cuidar'], ocultar: ['game'], blocosDesligados: [], cinco: false });
  expect(aplicarDe({ quem: 'couple', metas: ['dividir', 'mercado'], res: {} })).toMatchObject({ ocultar: [], blocosDesligados: [], cinco: true });
  expect(aplicarDe({ quem: 'family', metas: ['dividir', 'mercado'], res: { mercado: false, cinco: false } })).toMatchObject({ blocosDesligados: ['mercado'], cinco: false });
  expect(aplicarDe({ quem: 'alone', metas: [], res: { game: true } }).ocultar).toEqual([]);
});

const nada = { tarefas: false, compras: false, contas: false, gastos: false, agenda: false, habito: false, juntar: false };
const ctxP = (o: Partial<CtxPassos> = {}): CtxPassos => ({ sozinho: false, dinheiro: true, compras: true, habitos: true, tem: nada, ...o });

test('primeiros passos: na ordem das respostas, até 3, completados pelo padrão (tarefas, compras, contas)', () => {
  expect(primeirosPassos(['agenda', 'cuidar'], ctxP()).map(p => p.k)).toEqual(['agenda', 'cuidar', 'lembrar']);
  expect(primeirosPassos([], ctxP()).map(p => [p.k, p.ex])).toEqual([['lembrar', 'dentista quinta 15h'], ['mercado', 'leite, pão, café'], ['contas', 'luz dia 10']]);
});

test('primeiros passos: o que não vale fica fora (dependente sem Finanças, dividir morando sozinho) e o feito vem marcado', () => {
  expect(primeirosPassos(['dividir', 'contas', 'gastos'], ctxP({ sozinho: true, dinheiro: false })).map(p => p.k)).toEqual(['lembrar', 'mercado']);
  expect(primeirosPassos([], ctxP({ tem: { ...nada, compras: true } })).map(p => p.feito)).toEqual([false, true, false]);
});

test('"Chegar a um objetivo grande" vira o primeiro passo de criar um projeto, feito quando ele existe', () => {
  const c = { sozinho: true, dinheiro: true, compras: true, habitos: true, tem: { tarefas: false, compras: false, contas: false, gastos: false, agenda: false, habito: false, juntar: false } };
  expect(primeirosPassos(['grande'], c)[0]).toMatchObject({ k: 'grande', feito: false });
  expect(primeirosPassos(['grande'], { ...c, tem: { ...c.tem, projeto: true } })[0].feito).toBe(true);
});

test('editar a tarefa e escolher outro "Quem faz" tira o revezamento com quem entrar (opts.rj)', () => {
  const eu = '00000000-0000-4000-a000-0000000000b1';
  const c = colunasDaTarefaPronta({ titulo: 'Tirar o lixo', semana: [2, 5], hora: '' }, 'revezar', false, '2026-12-05', eu);
  const t = { ...c, id: 't', household_id: 'h', status: 'open', recurrence_days: c.recurrence_days } as unknown as Parameters<typeof formDe>[0];
  const f = formDe(t, '2026-12-05');
  expect(f.revezarAoEntrar).toBe(true);
  expect(colunasDe({ ...f, titulo: 'Lixo' }, c.opts).opts).toMatchObject({ rj: true });
  expect(colunasDe({ ...f, quem: '', revezar: [], revezarAoEntrar: false }, c.opts).opts).not.toHaveProperty('rj');
});
