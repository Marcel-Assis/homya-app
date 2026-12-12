/* O aviso antes do fim do presente (DEC-M-082): só nos 2 últimos dias e só para quem está no presente. */
import { oQueParaNoGratis, presenteAcabando, soNoPresente } from '../src/dados/regras/planos';
import type { Plano } from '../src/dados/dados';

const agora = new Date('2026-12-16T22:00:00Z');
const presente = (until: string) => ({ user_id: 'eu', source: 'presente', until, lifetime: false, casa: true }) as unknown as Plano;

test('aparece nos 2 últimos dias do presente', () => {
  expect(presenteAcabando('eu', [presente('2026-12-18T22:00:00Z')], agora)).toEqual({ ate: '2026-12-18', dias: 2 });
  expect(presenteAcabando('eu', [presente('2026-12-17T12:00:00Z')], agora)?.dias).toBe(1);
  expect(presenteAcabando('eu', [presente('2026-12-20T22:00:00Z')], agora)).toBeNull();
  expect(presenteAcabando('eu', [presente('2026-12-15T22:00:00Z')], agora)).toBeNull();
});

test('quem assinou não vê o aviso', () => {
  const pago = { user_id: 'eu', source: 'loja', until: '2027-12-01T00:00:00Z', lifetime: false, casa: true } as unknown as Plano;
  expect(presenteAcabando('eu', [presente('2026-12-18T22:00:00Z'), pago], agora)).toBeNull();
  expect(presenteAcabando('eu', [], agora)).toBeNull();
});

test('o que para no Grátis usa os números da casa', () => {
  const contas = Array.from({ length: 9 }, () => ({ active: true, recurring: true }));
  const tarefas = [{ status: 'open', recurrence_days: 7 }];
  const l = oQueParaNoGratis({ contas, tarefas });
  expect(l[0]).toBe('9 contas que voltam sozinhas todo mês (no Grátis, só 3)');
  expect(l).toHaveLength(3);
});

test('no presente dá para assinar; com loja ou admin, não', () => {
  const pago = { user_id: 'eu', source: 'apple', until: '2027-12-01T00:00:00Z', lifetime: false, casa: true } as unknown as Plano;
  expect(soNoPresente('eu', [presente('2026-12-26T22:00:00Z')], agora)).toBe(true);
  expect(soNoPresente('eu', [presente('2026-12-26T22:00:00Z'), pago], agora)).toBe(false);
  expect(soNoPresente('eu', [presente('2026-12-15T22:00:00Z')], agora)).toBe(false);
  expect(soNoPresente('eu', [], agora)).toBe(false);
});
