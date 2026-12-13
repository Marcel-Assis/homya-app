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
  comArtigo,
  comprasDaEntrada,
  contasDaEntrada,
  divisaoIgual,
  mensagemDoConvite,
  metasDoFoco,
} from '../src/dados/regras/boasvindas';
import { colunasDe, formDe } from '../src/dados/regras/tarefas';

test('entrada em 3 telas (12/12/2026): criar é uma tela só; o convite também', () => {
  expect(passosDe('criar')).toEqual(['entrada']);
  expect(passosDe('entrar')).toEqual(['codigo']);
});

test('as contas da entrada: o texto pela leitura do Anotar e as fichas que não estão no texto (dia 10, sem valor)', () => {
  const c = contasDaEntrada('luz 180 dia 10, internet 120 dia 15', ['Luz', 'Água'], '2026-12-12');
  expect(c.map(x => [x.titulo, x.valor, x.diaVence])).toEqual([
    ['Luz', 180, 10],
    ['Internet', 120, 15],
    ['Água', null, 10],
  ]);
  expect(c[0].inicio).toBe('2027-01-01'); // o dia 10 já passou em 12/12: a primeira é a de janeiro
  expect(contasDaEntrada('', [], '2026-12-12')).toEqual([]);
  expect(contasDaEntrada('', ['Gás'], '2026-12-05')[0]).toMatchObject({ titulo: 'Gás', diaVence: 10, inicio: '2026-12-01' });
});

test('as compras da entrada: sem repetir, com a primeira letra maiúscula', () => {
  expect(comprasDaEntrada('leite, pão e café', ['Leite', 'Ovos'])).toEqual(['Leite', 'Pão', 'Café', 'Ovos']);
});

test('o foco liga a necessidade certa', () => {
  expect(metasDoFoco('contas', false)).toEqual(['contas']);
  expect(metasDoFoco('tarefas', false)).toEqual(['dividir']);
  expect(metasDoFoco('tarefas', true)).toEqual(['lembrar']);
  expect(metasDoFoco('compras', true)).toEqual(['mercado']);
  expect(metasDoFoco('dinheiro', false)).toEqual(['gastos']);
});

test('o convite não leva nada das contas (Gus 12/12/2026), só quem chama, o código e o link', () => {
  const m = mensagemDoConvite('Gus', 'K7Q2MX', 'https://homya.app/?convite=K7Q2MX');
  expect(m).toBe('Gus te chamou para a casa no Homya. Entre com o código K7Q2MX: https://homya.app/?convite=K7Q2MX');
  expect(m).not.toMatch(/R\$|luz|conta/i);
  expect(mensagemDoConvite(' ', 'AB12', 'x')).toMatch(/^Você foi chamado/);
});

test('o motivo do convite com o artigo certo', () => {
  expect(comArtigo('Luz')).toBe('a luz');
  expect(comArtigo('Internet')).toBe('a internet');
  expect(comArtigo('Aluguel')).toBe('o aluguel');
  expect(comArtigo('Gás')).toBe('o gás');
  expect(comArtigo('Faxina')).toBe('a faxina');
});

test('meio a meio: só vira divisão com 2 pessoas ou mais (o banco pede 2 a 6 partes)', () => {
  expect(divisaoIgual(['a'])).toBeNull();
  expect(divisaoIgual(['a', 'b'])).toEqual({ mode: 'eq', parts: [{ u: 'a', v: null }, { u: 'b', v: null }] });
  expect(divisaoIgual(['1', '2', '3', '4', '5', '6', '7'])!.parts).toHaveLength(6);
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

describe('O dinheiro do mês nas boas-vindas (vender o Plus com a Finanças, Gus 12/12/2026)', () => {
  const { FOCOS, checkupComObjetivo } = jest.requireActual('@/dados/regras/boasvindas');
  const { PERGUNTAS } = jest.requireActual('@/dados/regras/checkup');
  it('a 2ª opção é o dinheiro e o objetivo vem da 1ª pergunta do check-up', () => {
    expect(FOCOS.map(([v]: [string]) => v)).toEqual(['contas', 'dinheiro', 'tarefas', 'compras']);
    expect(PERGUNTAS[0].id).toBe('objetivo');
    expect(checkupComObjetivo('dividas')).toBe('/financas/checkup?objetivo=dividas');
  });
  it('o destino depois das boas-vindas vale uma vez só', () => {
    const { guardarDestino, tomarDestino } = jest.requireActual('@/dados/destinoDepois');
    guardarDestino('/financas/checkup?objetivo=mes');
    expect(tomarDestino()).toBe('/financas/checkup?objetivo=mes');
    expect(tomarDestino()).toBeNull();
  });
});
