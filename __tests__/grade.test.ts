/* Tarefas › Dia em grade de horas: lado a lado até 2, o "+N", a hora de começar e os hábitos com hora. Hoje é quarta, 21/10/2026. */
import type { Tarefa } from '../src/dados/regras/hoje';
import type { Habito } from '../src/dados/regras/habitos/base';
import { gradeDoDia, habitosNoDia } from '../src/dados/regras/grade';
import type { ItemAgenda } from '../src/dados/regras/tarefas';

const H = '2026-10-21';
const it = (titulo: string, hora: string | null, p: Partial<Tarefa> = {}, atrasado = false): ItemAgenda => ({
  tipo: 'tarefa', id: titulo, titulo, hora, atrasado, previsto: false, t: { id: titulo, title: titulo, due_date: H, due_time: hora, recurrence_days: null, opts: null, status: 'open', ...p } as Tarefa,
});
const membros = [{ user_id: 'a', display_name: 'Gus' }] as never[];
const g = (p: Partial<Habito>) => ({ id: p.kind ?? 'g', title: 'x', status: 'active', created_by: 'a', private: true, cfg: null, ...p }) as Habito;

test('o que tem hora vai para a grade, sem hora fica em cima e as atrasadas ficam na lista', () => {
  const r = gradeDoDia([it('Louça', '09:00'), it('Lixo', null), it('Varanda', null, {}, true)], [], null);
  expect(r.blocos.map(b => [b.titulo, b.s, b.e])).toEqual([['Louça', 540, 570]]);
  expect(r.semHora.map(i => i.titulo)).toEqual(['Lixo']);
  expect(r.atrasadas.map(i => i.titulo)).toEqual(['Varanda']);
  expect([r.h0, r.h1]).toEqual([8, 20]);
});

test('o fim da tarefa vem do Termina; dois no mesmo horário dividem a largura; o terceiro vira "+N"', () => {
  const r = gradeDoDia([it('A', '10:00', { opts: { e: '11:00' } }), it('B', '10:15'), it('C', '10:30'), it('D', '12:00')], [], null);
  const a = r.blocos.find(b => b.titulo === 'A')!;
  expect([a.e, a.col, a.n]).toEqual([660, 0, 2]);
  const mais = r.blocos.find(b => b.k === 'varios')!;
  expect(mais.titulo).toBe('+2 · B, C');
  expect([mais.col, mais.n]).toEqual([1, 2]);
  expect(r.blocos.find(b => b.titulo === 'D')!.n).toBe(1);
});

test('a grade começa uma hora antes do primeiro ou do agora', () => {
  expect(gradeDoDia([it('Remédio', '06:30')], [], null).h0).toBe(5);
  expect(gradeDoDia([], [], 14 * 60).h0).toBe(13);
});

test('os hábitos com hora: água só os próximos de hoje, sono na noite certa, refeições nos dias da dieta', () => {
  const agua = g({ kind: 'water', target: 2000, cfg: { every: 240, from: '08:00', to: '20:00' } });
  expect(habitosNoDia([agua], 'a', membros, H, H, 13 * 60, () => 500).map(x => x.titulo + ' ' + (x as { det: string }).det)).toEqual(['Água 16:00', 'Água 20:00']);
  expect(habitosNoDia([agua], 'a', membros, H, H, 13 * 60, () => 2000)).toEqual([]);
  const sono = g({ kind: 'sleep', sleep: { mode: 'times', bed: '23:00', wake: '07:00', days: [1, 2, 3, 4, 5] } } as never);
  expect(habitosNoDia([sono], 'a', membros, H, H, null, () => 0).map(x => [x.titulo, x.s, x.e])).toEqual([['Acordar', 390, 420], ['Dormir', 1380, 1440]]);
  // sexta: acorda no plano, mas sábado não, então não tem "Dormir"
  expect(habitosNoDia([sono], 'a', membros, '2026-10-23', H, null, () => 0).map(x => x.titulo)).toEqual(['Acordar']);
  const dieta = g({ kind: 'diet', cfg: { wd: [3], meals: [{ id: 'm', n: 'Almoço', at: '12:00', foods: [{ n: 'Arroz' }] }] } });
  expect(habitosNoDia([dieta], 'a', membros, H, H, null, () => 0).map(x => (x as { det: string }).det)).toEqual(['12:00 · Arroz']);
  expect(habitosNoDia([dieta], 'a', membros, '2026-10-22', H, null, () => 0)).toEqual([]);
  // de outra pessoa não entra
  expect(habitosNoDia([{ ...agua, created_by: 'b' }], 'a', membros, H, H, null, () => 0)).toEqual([]);
});
