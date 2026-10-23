/* Pedir para outra pessoa ver um gasto ou uma conta: a mesma conta de money_review e os pedidos do sino. */
import { estadoRev, pedidosRev, revisaoDepois } from '../src/dados/regras/revisao';

const eu = 'u1',
  ela = 'u2',
  nome = (id: string) => (id === eu ? 'Gus' : 'Marcel'),
  agora = '2026-10-22T12:00:00Z';
const gasto = { id: 'g1', user_id: eu, title: 'Farmácia', amount: 47.9, category: null, day: '2026-10-20', private: false, bill_id: null };

test('pedir, responder e ver', () => {
  const r = revisaoDepois(null, 'ask', eu, { to: ela }, agora)!;
  expect(r).toEqual({ by: eu, to: ela, at: agora, st: 'ask' });
  expect(estadoRev(r, eu, nome)!.texto).toBe('Esperando Marcel ver');
  const ok = revisaoDepois(r, 'note', ela, { note: ' foi o remédio? ' }, agora)!;
  expect(ok).toMatchObject({ st: 'note', note: 'foi o remédio?' });
  expect(revisaoDepois(ok, 'seen', eu)).toBeNull();
});

test('no sino: quem recebeu responde; quem pediu vê a resposta; o "Só eu" não entra', () => {
  const pedido = { ...gasto, review: { by: ela, to: eu, at: agora, st: 'ask' as const } };
  expect(pedidosRev([], [pedido], eu, nome)[0]).toMatchObject({ t: 'g', responder: true, texto: 'Marcel pediu para você ver: Farmácia R$ 47,90' });
  const resposta = { ...gasto, review: { by: eu, to: ela, at: agora, st: 'ok' as const } };
  expect(pedidosRev([], [resposta], eu, nome)[0]).toMatchObject({ responder: false, texto: 'Marcel viu e está certo' });
  expect(pedidosRev([], [{ ...pedido, private: true }], eu, nome)).toEqual([]);
});
