/* Montar a casa (Casa em etapas, 31/10): as etapas de cada casa, o que vem marcado e as tarefas que nascem. */
import { COMODOS_PADRAO } from '../src/dados/regras/casa';
import {
  cabemTarefas,
  chaveDaIdeia,
  comodoNovo,
  diasDaSemana,
  etapasDaCasa,
  ideiasDoComodo,
  ideiasIniciais,
  outraEtapaDaCasa,
  tarefasDaCasa,
} from '../src/dados/regras/montarCasa';
import { IDEIAS } from '../src/dados/regras/tarefas';

const cozinha = COMODOS_PADRAO[0];

test('quem faz só morando junto; prêmio só com os pontos ligados', () => {
  expect(etapasDaCasa(true, true)).toEqual(['comodos', 'tarefas', 'quem', 'premio', 'pronto']);
  expect(etapasDaCasa(false, true)).toEqual(['comodos', 'tarefas', 'premio', 'pronto']);
  expect(etapasDaCasa(false, false)).toEqual(['comodos', 'tarefas', 'pronto']);
  expect(outraEtapaDaCasa(0, -1, 3)).toBe(0);
  expect(outraEtapaDaCasa(2, 1, 3)).toBe(2);
});

test('as comuns (até uma vez por semana) vêm marcadas; a que a casa já tem, não', () => {
  const ini = ideiasIniciais([cozinha], []);
  expect(ini).toContain('cozinha:louca');
  expect(ini).not.toContain('cozinha:forno');
  const ja = [{ id: 't', title: 'Lavar a louça', status: 'open', opts: { c: 'cozinha' } }] as never[];
  expect(ideiasIniciais([cozinha], ja)).not.toContain('cozinha:louca');
});

test('cômodo de nome parecido herda as ideias; cômodo novo não tem nenhuma', () => {
  const quarto = { id: 'x1', n: 'Quartos e closet' };
  expect(ideiasDoComodo(quarto, [quarto]).map(x => x.id)).toContain('cama');
  expect(ideiasDoComodo({ id: 'esc', n: 'Escritório' }, [{ id: 'esc', n: 'Escritório' }])).toEqual([]);
});

test('o cômodo escrito em Outro: nome limpo, id curto e sem repetir', () => {
  expect(comodoNovo('  Escritório ', COMODOS_PADRAO, 'ab-12-cd-34-ef')).toEqual({ id: 'ab12cd34', n: 'Escritório' });
  expect(comodoNovo('cozinha', COMODOS_PADRAO, 'x')).toBeNull();
  expect(comodoNovo('  ', COMODOS_PADRAO, 'x')).toBeNull();
});

test('as de toda semana se espalham pelos dias a partir de hoje', () => {
  expect(diasDaSemana(3, '2026-10-31')).toEqual([6, 0, 1]);
});

test('no rodízio, cada tarefa começa com uma pessoa; "Eu faço" põe em você', () => {
  const ks = ['cozinha:louca', 'cozinha:fogao', 'cozinha:micro'];
  const r = tarefasDaCasa(ks, [cozinha], '2026-10-31', 'r', ['a', 'b'], 'a');
  expect(r.map(t => t.assigned_to)).toEqual(['a', 'b', 'a']);
  expect(r[0].opts).toMatchObject({ c: 'cozinha', r: ['a', 'b'] });
  expect(r[1].opts?.w).toEqual([6]);
  expect(r[2].opts?.w).toEqual([0]);
  expect(r[2].due_date).toBe('2026-11-01');
  const v = tarefasDaCasa(ks, [cozinha], '2026-10-31', 'v', ['a', 'b'], 'a');
  expect(v.every(t => t.assigned_to === 'a')).toBe(true);
  expect(tarefasDaCasa(['sala:louca', 'zz:louca'], [cozinha], '2026-10-31', 'q', [], 'a')).toEqual([]);
  expect(chaveDaIdeia(IDEIAS[0], cozinha)).toBe('cozinha:louca');
});

test('o limite do Grátis', () => {
  expect(cabemTarefas(30, 25)).toBe(5);
  expect(cabemTarefas(30, 40)).toBe(0);
  expect(cabemTarefas(Infinity, 3)).toBe(Infinity);
});
