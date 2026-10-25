/* Jejum intermitente: o relógio, o registro ao encerrar e os dias da semana que bateram a janela */
import '../src/dados/regras/habitos';
import { progresso, type Ctx, type Habito } from '../src/dados/regras/habitos';
import { diasBatidos, emJejum, horasTexto, jejumEncerrado, terminaAs } from '../src/dados/regras/habitos/jejum';
import { montarHabito } from '../src/dados/regras/habitos/form';

const g = (on: string | null, h = 16) => ({ id: 'j', kind: 'fast', title: 'Jejum', target: 5, created_by: 'eu', status: 'active', created_at: '2026-10-01T10:00:00Z', cfg: { h, on } }) as unknown as Habito;
const ctx = (entradas: object[] = [], agora = new Date('2026-10-22T09:00:00')) => ({ eu: 'eu', hoje: '2026-10-22', agora, habitos: [], entradas, conclusoes: [], membros: [{ user_id: 'eu' }] }) as unknown as Ctx;

test('o relógio conta desde o começo e diz quando termina', () => {
  const on = new Date('2026-10-21T20:00:00').toISOString(),
    agora = new Date('2026-10-22T09:20:00');
  expect(horasTexto(emJejum(g(on), agora)!)).toBe('13h20');
  expect(terminaAs(g(on), agora)).toBe('12:00');
  expect(terminaAs(g(on), new Date('2026-10-21T21:00:00'))).toBe('amanhã às 12:00');
  expect(emJejum(g(null), agora)).toBeNull();
});

test('encerrar grava as horas no dia; só conta na semana quem bateu a janela', () => {
  const on = new Date('2026-10-21T20:00:00').toISOString();
  expect(jejumEncerrado(g(on), new Date('2026-10-22T12:30:00'), '2026-10-22')?.amount).toBe(16.5);
  const e = (on_day: string, amount: number) => ({ id: on_day, goal_id: 'j', user_id: 'eu', amount, on_day, created_at: on_day + 'T12:00:00Z' });
  const c = ctx([e('2026-10-20', 16.2), e('2026-10-21', 14), e('2026-10-22', 17)]);
  expect(diasBatidos(g(null), c)).toBe(2);
  expect(progresso(g(null), c)).toMatchObject({ cur: 2, alvo: 5 });
  expect(progresso(g(on), c).anel?.rotulo).toBe('13h00');
});

test('o formulário guarda a janela e é sempre só seu', () => {
  const r = montarHabito({ kind: 'fast', title: 'Jejum intermitente', jh: '18', jd: '3' }, null, false, '2026-10-22');
  if ('erro' in r) throw new Error(r.erro.frase);
  expect(r.row).toMatchObject({ kind: 'fast', target: 3, private: true, cfg: { h: 18, on: null } });
  expect('erro' in montarHabito({ kind: 'fast', title: 'Jejum', jh: '4', jd: '3' }, null, false)).toBe(true);
});

test('etapas do jejum: a de agora e a próxima', () => {
  const { etapaDoJejum } = require('../src/dados/regras/habitos/jejum');
  expect(etapaDoJejum(2).etapa[1]).toBe('Digestão');
  expect(etapaDoJejum(13.3)).toMatchObject({ i: 2, prox: { nome: 'Cetose' } });
  expect(etapaDoJejum(13.3).prox.falta).toBeCloseTo(2.7);
  expect(etapaDoJejum(60).prox).toBeNull();
});
