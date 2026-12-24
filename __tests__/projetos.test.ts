/* Projetos (Tarefas › Projetos): as etapas feitas à mão ou pela tarefa ligada, o progresso e o formulário. */
import { atividadeDoProjeto, estadoDaEtapa, etapasDeHoje, lerProjeto, progressoDoProjeto, projetoDaTarefa, projetosDe, quadroDoProjeto, ritmoDoProjeto, textoDoPrazo, trocarEtapa } from '../src/dados/regras/projetos';
import type { Etapa } from '../src/dados/regras/projetos';
import type { Entrada, Habito } from '../src/dados/regras/habitos/base';
import type { Conclusao } from '../src/dados/regras/hoje';

const g = (o: Partial<Habito>) =>
  ({ id: 'p', kind: 'steps', title: 'Reformar', status: 'active', private: false, created_by: 'eu', created_at: '2026-10-01', steps: [{ id: 'a', t: 'Escolher o piso' }, { id: 'b', t: 'Pintar', link: { k: 'task', title: 'Pintar a sala', at: '2026-10-10T00:00:00Z' } }], ...o }) as Habito;
const e = (note: string): Entrada => ({ id: 'e' + note, goal_id: 'p', user_id: 'eu', amount: 1, note, on_day: '2026-10-12', created_at: '2026-10-12T10:00:00Z' });
const c = (title: string, at: string): Conclusao => ({ id: 'c', task_id: null, title, user_id: 'ma', completed_at: at });

test('a etapa feita à mão e a que se marca pela tarefa ligada (só a conclusão depois de ligar)', () => {
  expect(estadoDaEtapa(g({}), { id: 'a', t: 'x' }, [e('a')], [])).toMatchObject({ uid: 'eu', dia: '2026-10-12' });
  const x = (g({}).steps as never[])[1];
  expect(estadoDaEtapa(g({}), x, [], [c('Pintar a sala', '2026-10-05T10:00:00Z')])).toBeNull();
  expect(estadoDaEtapa(g({}), x, [], [c('pintar a sala', '2026-10-15T10:00:00Z')])).toMatchObject({ uid: 'ma', sozinha: true });
});

test('progresso: N de M etapas e "tudo feito"', () => {
  expect(progressoDoProjeto(g({}), [e('a')], []).texto).toBe('1 de 2 etapas');
  expect(progressoDoProjeto(g({}), [e('a'), e('b')], []).texto).toBe('tudo feito');
});

test('a lista: o só seu de outra pessoa fica fora; abertos primeiro', () => {
  const ps = projetosDe([g({ id: '1', status: 'done' }), g({ id: '2' }), g({ id: '3', private: true, created_by: 'ma' }), { ...g({ id: '4' }), kind: 'habit' } as Habito], 'eu');
  expect(ps.map(x => x.id)).toEqual(['2', '1']);
});

test('o formulário pede nome e 2 etapas; a etapa igual mantém o id', () => {
  let n = 0;
  const id = () => `novo${++n}xxxxxx`;
  expect(lerProjeto(' ', ['a', 'b'], [], id).erro?.[0]).toBe('titulo');
  expect(lerProjeto('Mudança', ['só uma'], [], id).erro?.[0]).toBe('etapa');
  const r = lerProjeto('Mudança', ['Caixas', ' Escolher o piso '], [{ id: 'a', t: 'Escolher o piso' }], id);
  expect(r.steps?.map(x => x.id)).toEqual(['novo1xxx', 'a']);
});

test('a etapa guarda prazo, quem faz e o fazendo ao mudar o nome', () => {
  const r = lerProjeto('Reformar', ['Escolher o piso', 'Pintar'], [{ id: 'a', t: 'Escolher o piso', d: '2026-10-30', u: 'ma', s: 'doing' } as Etapa], () => 'nnnnnnnnnn');
  expect(r.steps?.[0]).toMatchObject({ id: 'a', d: '2026-10-30', u: 'ma', s: 'doing' });
});

test('o quadro: a fazer, fazendo e feito; trocar de coluna tira o campo vazio', () => {
  const x = g({ steps: [{ id: 'a', t: 'Piso' }, { id: 'b', t: 'Pintar', s: 'doing' }, { id: 'c', t: 'Luz' }] as Etapa[] });
  const Q = quadroDoProjeto(progressoDoProjeto(x, [e('c')], []));
  expect([Q.fazer, Q.fazendo, Q.feito].map(l => l.map(y => y.x.id))).toEqual([['a'], ['b'], ['c']]);
  expect(trocarEtapa(x.steps as never, 'b', { s: null })[1]).toEqual({ id: 'b', t: 'Pintar' });
});

test('o prazo em palavras', () => {
  const h = '2026-10-25';
  expect([textoDoPrazo(null, h), textoDoPrazo(h, h), textoDoPrazo('2026-10-26', h), textoDoPrazo('2026-10-24', h), textoDoPrazo('2026-10-12', h), textoDoPrazo('2026-11-03', h)]).toEqual([
    '',
    'vence hoje',
    'vence amanhã',
    'atrasada desde ontem',
    'atrasada desde 12/10',
    'até 03/11',
  ]);
});

test('a atividade de 3 meses no Grátis conta o que fica antes; o ritmo prevê o fim', () => {
  const x = g({ steps: [{ id: 'a', t: 'Piso' }, { id: 'b', t: 'Pintar' }, { id: 'c', t: 'Luz' }] });
  const velho = { ...e('a'), on_day: '2026-06-01' };
  const P = progressoDoProjeto(x, [velho, e('c')], []);
  expect(atividadeDoProjeto(P, '2026-07-25')).toMatchObject({ antes: 1 });
  expect(atividadeDoProjeto(P, '2026-07-25').lista.map(y => y.x.id)).toEqual(['c']);
  const R = ritmoDoProjeto(P, '2026-10-25');
  expect(R).toMatchObject({ porSemana: 0.25, faltam: 1, fim: '2026-11-22' });
  expect(ritmoDoProjeto(progressoDoProjeto(x, [], []), '2026-10-25').fim).toBeNull();
});

test('a tarefa ligada a uma etapa acha o projeto aberto', () => {
  expect(projetoDaTarefa('pintar a sala', [g({})])?.x.id).toBe('b');
  expect(projetoDaTarefa('pintar a sala', [g({ status: 'done' })])).toBeNull();
  expect(projetoDaTarefa('Lavar', [g({})])).toBeNull();
});

test('no Hoje: a etapa com prazo até hoje, sua ou de qualquer um, não feita; a vencida primeiro', () => {
  const x = g({ steps: [{ id: 'a', t: 'Piso', d: '2026-10-25' }, { id: 'b', t: 'Pintar', d: '2026-10-20' }, { id: 'c', t: 'Luz', d: '2026-10-25', u: 'ma' }, { id: 'd', t: 'Box', d: '2026-10-26' }, { id: 'e', t: 'Teto', d: '2026-10-24', u: 'eu' }, { id: 'f', t: 'Feita', d: '2026-10-25' }] as Etapa[] });
  const r = etapasDeHoje([x, g({ id: 'q', status: 'done', steps: [{ id: 'z', t: 'z', d: '2026-10-25' }] as Etapa[] })], 'eu', '2026-10-25', [{ ...e('f'), goal_id: 'p' }], []);
  expect(r.map(y => [y.x.id, y.atrasada])).toEqual([['b', true], ['e', true], ['a', false]]);
});

/* o Homya só da casa (DEC-M-228) tira os hábitos da vista, mas o projeto é da casa e fica, com as etapas marcadas */
test('soDaCasa guarda os projetos da casa e tira os hábitos e o projeto Só eu', () => {
  const { soDaCasa, ladoPessoal } = require('../src/dados/regras/soCasa') as typeof import('../src/dados/regras/soCasa');
  const habito = { ...g({ id: 'h' }), kind: 'water' } as Habito;
  const meu = g({ id: 's', private: true });
  const d = { habitos: [g({}), habito, meu], entradas: [e('a'), { ...e('x'), goal_id: 'h' }, { ...e('y'), goal_id: 's' }], tarefas: [], conclusoes: [], contas: [], compromissos: [], outros: [], listasProntas: [], idas: [], gastos: [], extras: [], notas: [], receitas: [], objetivos: [], carros: [] } as never;
  const casa = soDaCasa(d);
  expect(casa.habitos.map(x => x.id)).toEqual(['p']);
  expect(casa.entradas.map(x => x.goal_id)).toEqual(['p']);
  /* o Seu lado pessoal conta o hábito, e o projeto da casa fica de fora */
  expect(ladoPessoal(d, 'eu').habitos).toBe(1);
  /* o projeto Só eu continua guardado e conta no Seu lado pessoal (Codex no #531) */
  expect(ladoPessoal(d, 'eu').projetos).toBe(1);
});
