/* Finanças: o valor de cada conta no mês, as atrasadas, a sobra e o livre para gastar. Hoje é quarta, 21/10/2026. */
import { aPagarDoMes, atrasadas, notasDoMes, extratoDoMes, dividasDaConta, emReal, faltaPagar, fixoEm, guardarValorAntigo, livreHoje, linhaDaConta, mesDinheiro, pagaNumToque, partesDaConta, tipoDoGasto, totalDoMes, valorDoMes, type DadosDinheiro, quantoCadaUmPoe } from '../src/dados/regras/dinheiro';
import { atualizarPrevisao, fontesParaPrevisao, movimentosPessoais, parcelasSimuladas, preverSaldo, testarCompra, type PlanoLocal } from '../src/dados/regras/previsaoPessoal';
import { carroVence } from '../src/dados/regras/carro';
import type { Conta, Pagamento } from '../src/dados/regras/hoje';

const H = '2026-10-21', OUT = '2026-10-01', SET = '2026-09-01', EU = 'eu', ELA = 'ela';
const conta = (id: string, o: Partial<Conta> = {}): Conta => ({
  id, title: id, amount: 100, due_day: 10, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-07-01',
  assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-07-01T12:00:00Z', created_by: EU, ...o,
});
const pg = (bill_id: string, month: string, amount: number, o: Partial<Pagamento> = {}): Pagamento => ({ id: bill_id + month, bill_id, month, amount, paid: true, paid_by: EU, paid_on: month, ...o });
const base = (o: Partial<DadosDinheiro> = {}): DadosDinheiro => ({
  contas: [], pagamentos: [], idas: [], gastos: [], rendas: [], extras: [], aportes: [], partes: [], acertos: [], carros: [], abastecimentos: [], itensCarro: [], cotacao: null, dividirMercado: false, membros: [{ user_id: EU, display_name: 'Gus', avatar: null }, { user_id: ELA, display_name: 'Ana', avatar: null }], ...o,
});
const gasto = (id: string, amount: number, day: string, o = {}) => ({ id, user_id: EU, title: id, amount, category: null, day, private: false, bill_id: null, ...o });
const ida = (id: string, total: number, purchased_on: string) => ({ id, purchased_on, store: null, total, item_count: 1, priced_count: 1, created_by: EU });

test('o valor do mês: o pago, o fixo, e na que varia o do mês anterior como estimativa', () => {
  const luz = conta('luz', { variable: true, amount: null });
  expect(valorDoMes(conta('net'), OUT, [], [], H)).toEqual({ v: 100, est: false });
  expect(valorDoMes(luz, OUT, [pg('luz', SET, 182.4)], [], H)).toEqual({ v: 182.4, est: true });
  expect(valorDoMes(luz, OUT, [pg('luz', OUT, 190)], [], H)).toEqual({ v: 190, est: false });
  expect(valorDoMes(luz, OUT, [], [], H).nada).toBe(true);
  expect(valorDoMes(conta('usd', { currency: 'USD' }), OUT, [], [], H).nada).toBe(true);
  // a que varia com o valor de costume escrito: ele fica como estimativa até a pessoa anotar ou pagar (Gus 04/11)
  const agua = conta('agua', { variable: true, amount: 80 });
  expect(valorDoMes(agua, OUT, [], [], H)).toEqual({ v: 80, est: true });
  expect(valorDoMes(agua, OUT, [pg('agua', SET, 95)], [], H)).toEqual({ v: 80, est: true });
  expect(valorDoMes(agua, OUT, [pg('agua', OUT, 92)], [], H)).toEqual({ v: 92, est: false });
});

test('mudar o valor fixo guarda o antigo nos meses sem pagamento', () => {
  const c = conta('net', { amount: 120 });
  const hist = guardarValorAntigo({ ...c, amount: 100 }, OUT, [pg('net', '2026-07-01', 100), pg('net', '2026-08-01', 100)]);
  expect(hist).toEqual([{ to: OUT, v: 100 }]);
  expect(fixoEm({ ...c, amount_hist: hist! }, SET)).toBe(100);
  expect(fixoEm({ ...c, amount_hist: hist! }, OUT)).toBe(120);
  expect(guardarValorAntigo({ ...c, start_month: OUT }, OUT, [])).toBeUndefined();
});

test('fatura do cartão: os gastos pagos com ele somam na conta, pelo fechamento', () => {
  const card = conta('card', { category: 'Cartão', variable: true, amount: null, due_day: 20 });
  const gs = [gasto('a', 50, '2026-10-05', { bill_id: 'card' }), gasto('b', 30, '2026-10-15', { bill_id: 'card' })]; // fecha dia 13: o de 15/10 vai para novembro
  expect(valorDoMes(card, OUT, [], gs, H)).toMatchObject({ v: 50, fatura: 1 });
  expect(valorDoMes(card, '2026-11-01', [], gs, H)).toMatchObject({ v: 30, est: true });
});

test('atrasadas: só nos meses em que a casa já marcava contas, e depois do cadastro', () => {
  const d = base({ contas: [conta('net'), conta('nova', { created_at: '2026-09-15T12:00:00Z', start_month: SET })], pagamentos: [pg('net', '2026-08-01', 100)] });
  expect(atrasadas(d, H)).toEqual([]); // em setembro ninguém marcou conta
  d.pagamentos.push(pg('outra', SET, 1));
  expect(atrasadas(d, H).map(x => `${x.c.id} ${x.k}`)).toEqual(['net 2026-09-01']); // a "nova" venceu 10/09, antes de existir
});

test('a atrasada acompanha nos meses seguintes até ser paga ou deixada no mês dela (Gus 04/11)', () => {
  const NOV = '2026-11-01', DEZ = '2026-12-01';
  const d = base({ contas: [conta('net'), conta('luz', { due_day: 25 })], pagamentos: [pg('outra', SET, 1)] });
  const ids = (k?: string) => atrasadas(d, H, '', 'tudo', k).map(x => `${x.c.id} ${x.k}`);
  // em outubro, as de setembro; a luz de outubro ainda não venceu (dia 25), a net de outubro está na lista do mês
  expect(ids(OUT)).toEqual(['net 2026-09-01', 'luz 2026-09-01']);
  // abrindo novembro (ou dezembro), as de setembro continuam e entra a net de outubro, que já venceu; a luz de outubro não
  expect(ids(NOV)).toEqual(['net 2026-09-01', 'luz 2026-09-01', 'net 2026-10-01']);
  expect(ids(DEZ)).toEqual(ids(NOV));
  // deixada no mês dela (left_unpaid), sai de todos os meses; o mês dela continua sem pagar
  d.pagamentos.push(pg('net', SET, 100, { paid: false, paid_by: null, paid_on: null, left_unpaid: true }));
  expect(ids(NOV)).toEqual(['luz 2026-09-01', 'net 2026-10-01']);
  // só o valor anotado (sem deixar) continua atrasada
  d.pagamentos.push(pg('luz', SET, 80, { paid: false, paid_by: null, paid_on: null }));
  expect(ids(OUT)).toEqual(['luz 2026-09-01']);
  // até 12 meses para trás
  d.pagamentos.push(pg('outra', '2025-10-01', 1), pg('outra', '2025-11-01', 1));
  d.contas.push(conta('velha', { start_month: '2025-01-01', created_at: '2025-01-01T12:00:00Z' }));
  expect(atrasadas(d, H).filter(x => x.c.id === 'velha').map(x => x.k)).toEqual(['2025-10-01', '2025-11-01', '2026-09-01']);
});

test('a sobra e o livre para gastar batem com o homya.app', () => {
  const d = base({
    contas: [conta('aluguel', { amount: 2000, due_day: 5 }), conta('luz', { variable: true, amount: null, due_day: 24 }), conta('guardar', { amount: 300, category: 'Guardar' })],
    pagamentos: [pg('aluguel', OUT, 2000), pg('luz', SET, 150)],
    gastos: [gasto('padaria', 20, '2026-10-20'), gasto('dela', 40, '2026-10-19', { user_id: ELA, private: true })],
    idas: [ida('a', 400, '2026-10-10'), ida('b', 600, '2026-09-12')],
    rendas: [{ user_id: EU, amount: 5000, shared: true, currency: null, months: {} }, { user_id: ELA, amount: 4000, shared: false, currency: null, months: {} }],
    aportes: [{ user_id: ELA, amount: 1500 }],
  });
  const T = totalDoMes(d, OUT, EU, H);
  expect(T.M.renda).toBe(6500); // a dela é "só eu": a casa conta com o que ela põe
  expect(T.M.contas).toBe(2450);
  expect(T.mercado).toBe(600); // ao menos o do mês passado
  expect(T.mercadoPrevisto).toBe(true);
  expect(T.sobra).toBe(6500 - 2450 - 20 - 600);
  expect(T.saiu).toBe(2450 + 20 + 600 - 300); // o Guardar não é gasto
  expect(livreHoje(T.sobra, OUT, H)).toEqual({ hoje: 311.81, dias: 11, ate: 31 });
  expect(livreHoje(T.sobra, SET, H)).toBeNull();
  expect(faltaPagar(aPagarDoMes(d, T.M, EU, H), [])).toEqual({ v: 450, n: 2, semValor: 0, est: true });
});

test('no mês que passou, a conta sem lançamento não conta', () => {
  const d = base({ contas: [conta('a', { amount: 100 }), conta('b', { amount: 50 })], pagamentos: [pg('a', SET, 100)], rendas: [{ user_id: EU, amount: 1000, shared: true, currency: null, months: { [SET]: 800 } }] });
  const T = totalDoMes(d, SET, EU, H);
  expect(T.sobra).toBe(700);
});

test('a linha da conta: o estado e uma coisa só', () => {
  const m = base().membros;
  expect(linhaDaConta(conta('a', { due_day: 21 }), OUT, { v: 100, est: false }, undefined, H, EU, m)).toEqual({ detalhe: ['vence hoje'], estado: 'hoje' });
  expect(linhaDaConta(conta('a', { due_day: 5, assigned_to: ELA }), OUT, { v: 100, est: false }, undefined, H, EU, m)).toEqual({ detalhe: ['atrasada desde 05/10', 'Ana paga'], estado: 'atrasado' });
  expect(linhaDaConta(conta('a', { installments: 10 }), OUT, { v: 100, est: false }, undefined, H, EU, m).detalhe).toEqual(['atrasada desde 10/10', 'parcela 4/10']);
  expect(linhaDaConta(conta('a', { private: true }), OUT, { v: 100, est: false }, pg('a', OUT, 100, { paid_by: ELA }), H, EU, m).detalhe).toEqual(['paga por Ana', 'só eu']);
});

test('pagar num toque só com valor certo; o tipo do gasto vem do nome', () => {
  expect(pagaNumToque(conta('a'), { v: 100, est: false })).toBe(true);
  expect(pagaNumToque(conta('a'), { v: 100, est: true })).toBe(false);
  expect(pagaNumToque(conta('a', { split: { parts: [1, 2] } }), { v: 100, est: false })).toBe(false);
  expect(tipoDoGasto('Uber pro trabalho')).toBe('Transporte');
  expect(tipoDoGasto('Tênis novo')).toBe('🛍️ Compras');
  expect(tipoDoGasto('Chaveiro')).toBe('Outros');
});

test('conta dividida em partes iguais: os centavos que sobram ficam com o primeiro; quem pagou a mais recebe', () => {
  const cond = conta('cond', { amount: 100, split: { mode: 'eq', parts: [{ u: EU }, { u: ELA }, { u: 'ze' }] } });
  const m = [...base().membros, { user_id: 'ze', display_name: 'Zé', avatar: null }];
  const sr = partesDaConta(cond, OUT, 100, { partes: [], membros: m, cotacao: null })!;
  expect(sr.linhas.map(r => r.deve)).toEqual([33.34, 33.33, 33.33]);
  const partes = [{ id: 'p1', bill_id: 'cond', month: OUT, user_id: EU, amount: 100, paid_on: H }];
  expect(dividasDaConta(partesDaConta(cond, OUT, 100, { partes, membros: m, cotacao: null }))).toEqual([
    { de: ELA, para: EU, v: 33.33 },
    { de: 'ze', para: EU, v: 33.33 },
  ]);
});

test('carro: a troca de óleo vence pela data ou pelo km, o que vier primeiro, e entra em "A pagar" do mês', () => {
  const car = { id: 'c', name: 'Gol', active: true, private: false };
  const oleo = { id: 'o', car_id: 'c', title: 'Troca de óleo', active: true, every_months: 6, every_km: 5000, hist: [{ d: '2026-06-01', v: 280, km: 50000 }] };
  const ab = (on_day: string, km: number) => ({ id: on_day, car_id: 'c', on_day, amount: 200, km, paid_by: EU, created_by: EU });
  // 50 km por dia desde junho: os 5.000 km chegam em ~100 dias (9/09), antes dos 6 meses (1/12)
  const ls = [ab('2026-06-01', 50000), ab('2026-07-01', 51500), ab('2026-08-01', 53050)];
  expect(carroVence([car], ls, [oleo], OUT, H, () => true).map(x => [x.it.title, x.vence])).toEqual([['Troca de óleo', '2026-09-09']]);
  expect(carroVence([car], ls, [oleo], SET, H, () => true)).toEqual([]); // só no mês de hoje
  expect(emReal(10, 'USD', { USD: 5.42 })).toBe(54.2);
  expect(emReal(10, 'EUR', null)).toBeNull();
});

test('sem a cotação do dia, a conta em dólar da casa continua em Seu, fora do total', () => {
  const d = base({ contas: [conta('curso', { amount: 19.9, currency: 'USD' })] });
  const M = mesDinheiro(d, OUT, EU, H, false, 'eu');
  const xs = aPagarDoMes(d, M, EU, H);
  expect(xs.map(x => [x.c.id, x.falta, !!x.a.moeda, !!x.a.nada])).toEqual([['curso', 0, true, true]]);
  expect(faltaPagar(xs, []).v).toBe(0);
});

test('só o que saiu: a conta com o valor só anotado ou deixada sem pagar não conta como gasto (pente fino, 13/12/2026)', () => {
  const deixada = pg('net', OUT, 100, { paid: false, paid_by: null, paid_on: null, left_unpaid: true });
  const anotada = pg('luz', OUT, 90, { paid: false, paid_by: null, paid_on: null });
  const d = base({ contas: [conta('net'), conta('luz', { variable: true, amount: null, due_day: 25 }), conta('agua')], pagamentos: [deixada, anotada, pg('agua', OUT, 100)] });
  expect(totalDoMes(d, OUT, EU, H, 'tudo', true).saiu).toBe(100); // só a água, paga
  // a deixada fica na lista do mês, sem faltar e sem atrasar; a anotada ainda falta
  const M = mesDinheiro(d, OUT, EU, H);
  expect(aPagarDoMes(d, M, EU, H).map(x => [x.c.id, x.falta])).toEqual([['net', 0], ['luz', 90]]);
  const l = linhaDaConta(d.contas[0], OUT, M.vals[0], deixada, H, EU, d.membros);
  expect(l.estado).toBe('normal');
  expect(l.detalhe[0]).toBe('deixada sem pagar');
});

test('extrato: a dividida paga inteira sem partes (a outra pessoa saiu da casa) aparece no extrato e bate com o que saiu', () => {
  const cond = conta('cond', { split: { mode: 'eq', parts: [{ u: EU }, { u: ELA }] } as Conta['split'] });
  const d = base({ contas: [cond], pagamentos: [pg('cond', OUT, 100)], membros: [{ user_id: EU, display_name: 'Gus', avatar: null }] });
  const E = extratoDoMes(d, mesDinheiro(d, OUT, EU, H), EU);
  expect(E.saiu.map(x => [x.t, x.v])).toEqual([['cond', 100]]);
  expect(E.totalSaiu).toBe(totalDoMes(d, OUT, EU, H, 'tudo', true).saiu);
});

test('plano: a conta sem tipo vai para Essencial com o nome dela (Gus 13/12/2026)', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { planoDoMes } = require('../src/dados/regras/plano');
  const d = base({ contas: [conta('Aluguel do galpão', { category: null }), conta('net', { category: 'Streaming' })], rendas: [{ user_id: EU, amount: 5000, shared: true, currency: null, months: null }] });
  const X = planoDoMes(d, null, OUT, EU, H, 'tudo');
  const [n, w] = X.gs;
  expect(n.its.map((x: { c: string }) => x.c)).toContain('Aluguel do galpão');
  expect(w.its.map((x: { c: string }) => x.c)).toEqual(['Streaming']);
});

describe('previsão pessoal por data', () => {
  test('carrega o saldo entre meses, mas não confunde saldo e resultado, nem perde o mínimo antes do salário', () => {
    const r = preverSaldo('2026-12-30', '2027-01-02', 100, [
      { nome: 'salário', dia: '2027-01-02', v: 200 },
      { nome: 'luz', dia: '2027-01-02', v: -120 },
      { nome: 'mercado', dia: '2026-12-31', v: -10.15 },
      { nome: 'depois', dia: '2027-01-03', v: -999 },
    ]);
    expect(r).toMatchObject({ saldo: 169.85, entradas: 200, gastos: 130.15, resultado: 69.85, menor: -30.15, diaMenor: '2027-01-02' });
    expect(r.meses.map(m => m.saldo)).toEqual([89.85, 169.85]);
  });

  test('não duplica o que já saiu, nem uma compra no cartão, nem o pagamento de outro morador', () => {
    const d = base({
      contas: [conta('cartão', { assigned_to: EU }), conta('paga'), conta('outra', { assigned_to: ELA }),
        conta('cond', { split: { mode: 'eq', parts: [{ u: EU }, { u: ELA }] } }),
        conta('loja', { private: true, pocket: 'Loja' })],
      pagamentos: [pg('paga', OUT, 100)],
      gastos: [gasto('compra', 20, '2026-10-22', { bill_id: 'cartão' }), gasto('pix', 10, '2026-10-23'), gasto('já saiu', 50, H)],
    });
    const { movs } = movimentosPessoais(d, EU, [], H, '2026-10-31');
    expect(movs.map(x => x.v).sort((a,b) => a-b)).toEqual([-100, -50, -10]);
    expect(movs.filter(x => x.dia === H)).toHaveLength(2);
  });

  test('traz o primeiro dia de agosto antecipado para julho sem repetir a entrada de hoje nem inflar a renda variável', () => {
    const fontes = [{ id: 's', nome: 'S', jeito: 'partes' as const, util: true, partes: [{dia: 1, v: 800}, {dia: 20, v: 400}] }];
    const r = movimentosPessoais(base(), EU, [...fontes, {...fontes[0], varia: true}], '2026-07-20', '2026-07-31');
    expect(r.movs).toEqual([{dia: '2026-07-31', nome: 'S', v: 800}]);
  });

  test('inclui a próxima manutenção de outro mês uma vez e preserva os centavos da conta parcialmente paga', () => {
    const d = base({
      carros: [{id: 'c', active: true, private: true}],
      itensCarro: [{ id: 'i', car_id: 'c', title: 'Óleo', active: true, every_km: null, every_months: 2, hist: [{d: '2026-09-20', v: 79.9}] }],
      contas: [conta('cond', { recurring: false, month: OUT, split: { mode: 'eq', parts: [{ u: EU }, { u: ELA }] } })],
      partes: [{id: 'p', bill_id: 'cond', month: OUT, user_id: EU, amount: 20.15, paid_on: H}],
    });
    const {movs} = movimentosPessoais(d, EU, [], H, '2026-11-30');
    expect(movs.map(x => x.v)).toEqual([-29.85, -79.9]);
  });

  test('avisa quando uma conta pessoal ainda não tem valor, sem inventar despesa', () => {
    const d = base({contas: [conta('água', { private: true, variable: true, amount: null })]});
    expect(movimentosPessoais(d, EU, [], H, '2026-10-31')).toMatchObject({movs: [], semValor: 1});
    expect(preverSaldo(H, '2026-10-31', -70, [])).toMatchObject({saldo: -70, menor: -70, resultado: 0});
  });
});

describe('reserva e compras na previsão pessoal', () => {
  test('histórico limitado, sem duplicar ao alterar a reserva', () => {
    let p: PlanoLocal = { historico: [], reserva: 0, entradas: [], diaRenda: null };
    for (let i = 0; i < 32; i++) p = atualizarPrevisao(p, H, i, 0, null);
    p = atualizarPrevisao(p, H, 31, 10, 1);
    expect(p.historico).toHaveLength(30);
    expect(p.historico[1].saldo).toBe(30);
    expect(p.reserva).toBe(10);
  });

  test('o dia local só completa salário sem fonte explícita', () => {
    const fs = [{ nome: 'Salário', id: 's', jeito: 'uma' as const, partes: [{ dia: 5, v: 1000 }] }];
    expect(fontesParaPrevisao(fs, true, null)).toEqual([]);
    expect(fontesParaPrevisao(fs, true, 1)[0].partes[0].dia).toBe(1);
    expect(fontesParaPrevisao(fs, false, 1)[0].partes[0].dia).toBe(5);
  });

  test('espera a renda do mês seguinte, sem antecipá-la para cobrir uma conta', () => {
    const m = [{ dia: '2026-11-01', nome: 'Luz', v: -80 }, { dia: '2026-11-05', nome: 'Salário', v: 300 }];
    expect(testarCompra(H, 150, 50, 90, 1, m)).toMatchObject({ inicio: '2026-11-05', menor: 70 });
    expect(testarCompra(H, 100, 50, 90, 1, m)).toBeNull();
    expect(testarCompra(H, 150, 50, 20, 1, m)?.inicio).toBe(H);
  });

  test('preserva centavos e volta ao dia original depois de fevereiro', () => {
    expect(parcelasSimuladas('2027-01-31', 100, 3)).toEqual([
      { dia: '2027-01-31', v: 33.34 }, { dia: '2027-02-28', v: 33.33 }, { dia: '2027-03-31', v: 33.33 },
    ]);
  });

  test('verifica até a última parcela mesmo depois dos 90 dias', () => {
    expect(testarCompra(H, 1200, 0, 1200, 12, [{ dia: '2027-07-01', nome: 'Seguro', v: -1 }])).toBeNull();
    expect(testarCompra(H, 1200, 0, 1200, 12, [])).toMatchObject({ inicio: H, menor: 0, fim: '2027-09-30' });
  });
});

test('as notas fiscais do mês aparecem nos pagos: só as com CNPJ, do mês, a mais nova em cima, e na vista certa', () => {
  const n = (id: string, dia: string, o: object = {}) => ({ ...ida(id, 50, dia), cnpj: '12345678000199', private: false, ...o });
  const d = base({ idas: [n('a', '2026-10-03'), n('b', '2026-10-15'), n('set', '2026-09-28'), { ...ida('sem', 20, '2026-10-10'), cnpj: null, private: false }, n('minha', '2026-10-12', { private: true })] as never });
  expect(notasDoMes(d, '2026-10-01', 'casa', EU).map(p => p.id)).toEqual(['b', 'a']);
  expect(notasDoMes(d, '2026-10-01', 'tudo', EU).map(p => p.id)).toEqual(['b', 'minha', 'a']);
  expect(notasDoMes(d, '2026-10-01', 'tudo', ELA).map(p => p.id)).toEqual(['b', 'a']);
});

/* quanto cada um põe na casa (Gus 24/12/2026, DEC-M-231): o valor que a pessoa disse vale mais que a renda que a casa vê;
   sem valor, a renda que a casa vê; a renda só da pessoa nunca entra */
test('quanto cada um põe: o valor dito, senão a renda que a casa vê; o salário só da pessoa não conta', () => {
  const d = base({
    rendas: [{ user_id: EU, amount: 5000, shared: true, currency: null, months: {} }, { user_id: ELA, amount: 4000, shared: false, currency: null, months: {} }],
    aportes: [{ user_id: EU, amount: 2500 }],
  });
  expect(totalDoMes(d, OUT, EU, H).M.renda).toBe(2500);
  expect(quantoCadaUmPoe(d, OUT).map(x => [x.uid, x.v])).toEqual([[EU, 2500], [ELA, null]]);
});
