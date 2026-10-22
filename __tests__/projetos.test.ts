/* Projetos (Tarefas › Projetos): as etapas feitas à mão ou pela tarefa ligada, o progresso e o formulário. */
import { estadoDaEtapa, lerProjeto, progressoDoProjeto, projetosDe } from '../src/dados/regras/projetos';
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
