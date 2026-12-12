/* O aviso antes do fim do presente (DEC-M-082): só nos 2 últimos dias e só para quem está no presente. */
import { fraseDoPlano, oQueParaNoGratis, presenteAcabando, resumoDoPlus, soNoPresente } from '../src/dados/regras/planos';
import type { Plano } from '../src/dados/dados';
import { chegouOPlus } from '../src/dados/bemVindoPlus';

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

test('resumo do Plus: a loja manda, o Só Eu não passa para a casa e a frase diz até quando', () => {
  const loja = { user_id: 'eu', tier: 'plus', source: 'apple', until: '2027-01-13T11:00:00Z', lifetime: false, casa: true } as unknown as Plano;
  const p = { ...presente('2026-12-26T22:00:00Z'), tier: 'plus' } as Plano;
  const r = resumoDoPlus('eu', [p, loja], ['eu', 'rafa'], agora);
  expect(r).toMatchObject({ tipo: 'plus', fonte: 'apple', ate: '2027-01-13', renova: true, comigo: ['rafa'] });
  expect(fraseDoPlano(r!, ymd => ymd.slice(8) + '/' + ymd.slice(5, 7))).toBe('Plus Casa · renova em 13/01 pela Apple');
  const so = resumoDoPlus('eu', [{ ...loja, casa: false } as Plano], ['eu', 'rafa'], agora);
  expect(so).toMatchObject({ tipo: 'eu', comigo: [] });
  expect(fraseDoPlano(resumoDoPlus('eu', [p], ['eu'], agora)!, x => x)).toBe('Presente de 14 dias · até 2026-12-26');
  expect(resumoDoPlus('eu', [], ['eu'], agora)).toBeNull();
});

test('a tela do Pronto espera o plano desta compra', () => {
  expect(chegouOPlus('loja', 'presente')).toBe(false);
  expect(chegouOPlus('loja', 'apple')).toBe(true);
  expect(chegouOPlus('restaurar', 'play')).toBe(true);
  expect(chegouOPlus('presente', 'presente')).toBe(true);
  expect(chegouOPlus('loja', null)).toBe(false);
});
