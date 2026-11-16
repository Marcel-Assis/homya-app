/* A semana da casa fecha com o mesmo placar nos dois apps. dados/casa-pwa.json foi tirado do modo demonstração do PWA (casa-em-dia,
   http://localhost:8099), com conclusões a mais para cada regra dos pontos válidos (o mesmo nome 3 vezes no dia, rápidas demais,
   mais de 60 pts num dia, "só eu", tarefa apagada, ida ao mercado): para cada uma das últimas 8 semanas, o weekStats, o goalOf,
   o autoGoalFor e o balanceOf do próprio PWA (js/house.js); para cada cômodo, o roomFill e o roomLast (js/agenda.js). */
import { comodosDaTarefa, emDia, equilibrio, infoDe, metaAutomatica, metaDa, placar, semana, ultimaVez, type CtxCasa } from '../src/dados/regras/casa';
import { somarDias } from '../src/lib/datas';
import pwa from './dados/casa-pwa.json';

type Bruto = Record<string, any>;
const D = pwa.d as unknown as Bruto;
jest.useFakeTimers({ now: new Date(pwa.agora), doNotFake: ['nextTick', 'setImmediate'] });
const ctx = (info: Bruto = D.house, metas: Record<string, number> = D.metas): CtxCasa => ({
  eu: pwa.eu,
  hoje: pwa.hoje,
  agora: new Date(pwa.agora),
  info: infoDe(info),
  membros: D.membros,
  tarefas: D.tarefas,
  conclusoes: D.conclusoes,
  metas,
  metasStats: D.stats?.weeks ?? null,
  votos: [],
});

describe('cada semana: pontos de cada um, total, meta e equilíbrio iguais aos do PWA', () => {
  for (const s of pwa.semanas) {
    test(s.ws, () => {
      const c = ctx(),
        w = semana(c, s.ws, somarDias(s.ws, 7));
      expect(w.total).toBe(s.total);
      expect(w.mtotal).toBe(s.mtotal);
      expect(w.lista.length).toBe(s.n);
      expect(Object.fromEntries(w.por.map(r => [r.m.user_id, r.p]))).toEqual(s.por);
      expect(metaDa(c, s.ws)).toBe(s.meta);
      expect(metaAutomatica(c, s.ws)).toBe(s.auto);
      const e = equilibrio(w.por, w.mtotal, 'da semana');
      expect(e && { ok: e.ok, text: e.texto }).toEqual(s.eq);
    });
  }
});

test('a meta desta semana: fixa, automática, e a automática batida não sobe mais', () => {
  const cur = pwa.semanas[0].ws;
  expect(metaDa(ctx({ ...D.house, goal_mode: 'fixed', week_goal: 300 }), cur)).toBe(pwa.fixa);
  const auto = { ...D.house, goal_mode: 'auto' };
  expect(metaDa(ctx(auto), cur)).toBe(pwa.auto.livre);
  expect(metaDa(ctx(auto, { ...D.metas, [cur]: 20 }), cur)).toBe(pwa.auto.batida);
  expect(metaDa(ctx(auto, { ...D.metas, [cur]: 9999 }), cur)).toBe(pwa.auto.alta);
  const p = placar(ctx());
  expect([p.total, p.meta]).toEqual([pwa.semanas[0].total, pwa.semanas[0].meta]);
});

describe('cada cômodo: quanto está em dia e quando foi cuidado, igual ao PWA', () => {
  for (const r of pwa.comodos) {
    test(r.id, () => {
      const c = ctx(),
        f = emDia(c, r.id),
        u = ultimaVez(c, r.id);
      /* o app novo não mede o cômodo sem tarefas abertas (Gus 16/11: a Cozinha sem tarefa aparecia "100% em dia"); o PWA media */
      const temTarefa = c.tarefas.some(t => t.status === 'open' && comodosDaTarefa(t).includes(r.id));
      expect(f && { p: f.p, ok: f.ok, bad: f.ruim }).toEqual(temTarefa ? r.fill : null);
      expect(u && { n: u.n, late: u.atrasado, txt: u.texto }).toEqual(r.last);
    });
  }
});

test('o cômodo sem tarefas abertas não aparece "em dia", mesmo com o feito no mês', () => {
  const c = ctx();
  expect(emDia(c, 'cozinha')).toBeNull();
  const comTarefa = { ...c, tarefas: [...c.tarefas, { ...c.tarefas[5], id: 'nova', opts: { c: 'cozinha' } }] } as CtxCasa;
  expect(emDia(comTarefa, 'cozinha')?.p).toBeCloseTo(pwa.comodos[0].fill!.p);
});
