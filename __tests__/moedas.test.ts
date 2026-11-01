/* As moedas do Plus (v170): as frases da tela batem com as regras do banco e o andamento de cada regra. */
import {
  REGRAS_DAS_MOEDAS,
  TETO_DO_MES,
  andamento,
  detalheDoItem,
  estadoDoExemplo,
  fraseDoTeto,
  linhaDoExtrato,
  ritmoAte,
} from '@/dados/regras/moedas';

describe('moedas', () => {
  test('as regras têm os valores do banco (private.coin_award)', () => {
    expect(Object.fromEntries(REGRAS_DAS_MOEDAS.map(r => [r.k, r.moedas]))).toEqual({ dia: 5, semana: 15, desafio: 20, mes: 50, sequencia: 100 });
    expect(TETO_DO_MES).toBe(400);
    /* o máximo do mês com todas as regras (31 dias, 5 semanas) passa do teto: o teto é quem segura */
    expect(31 * 5 + 5 * 15 + 5 * 20 + 50 + 100).toBeGreaterThan(TETO_DO_MES);
  });

  test('o teto do mês diz quanto falta e quando volta', () => {
    expect(fraseDoTeto(230)).toBe('Ainda dá para ganhar 170 este mês. O máximo é 400 e volta no dia 1.');
    expect(fraseDoTeto(400)).toBe('Você chegou ao máximo do mês. Volta no dia 1.');
  });

  test('o ritmo até o objetivo', () => {
    expect(ritmoAte(0, 300)).toBe('Pronto para trocar.');
    expect(ritmoAte(500, 0)).toBe('Faltam 500 moedas.');
    expect(ritmoAte(300, 300)).toBe('Faltam 300, umas 5 semanas no seu ritmo.');
    expect(ritmoAte(1160, 340)).toBe('Faltam 1.160, uns 3 meses no seu ritmo.');
  });

  test('o andamento de cada regra', () => {
    const e = estadoDoExemplo();
    expect(andamento('semana', e)).toEqual({ texto: '3 de 5 dias nesta semana', pct: 0.6 });
    expect(andamento('semana', { ...e, diasSemana: 6 }).texto).toBe('Semana completa');
    expect(andamento('desafio', e).texto).toBe('A casa está em 120 de 200 pts');
    expect(andamento('desafio', { ...e, casaSemana: null }).texto).toBe('Entre numa casa para contar');
    expect(andamento('mes', e).texto).toBe('640 de 1.000 pts no mês');
    expect(andamento('sequencia', e).texto).toBe('22 dias seguidos. Aos 30, +100');
    expect(andamento('sequencia', { ...e, sequencia: 30 }).texto).toBe('30 dias seguidos. Aos 100, +300');
    expect(andamento('sequencia', { ...e, sequencia: 400 }).pct).toBe(1);
  });

  test('o extrato diz o motivo e quando libera', () => {
    const e = estadoDoExemplo();
    expect(linhaDoExtrato(e.extrato[0], e.catalogo, '2026-11-01')).toEqual({ nome: 'Dia ativo', detalhe: '31/10 · libera em 07/11', valor: '+5', ganho: true });
    expect(linhaDoExtrato(e.extrato[4], e.catalogo, '2026-11-01')).toEqual({ nome: 'Cupom de R$ 15 no mercado', detalhe: '25/10', valor: '-150', ganho: false });
  });

  test('o item diz o estoque e quanto falta', () => {
    const [cupom, , vale10] = estadoDoExemplo().catalogo;
    expect(detalheDoItem(cupom, 1840)).toBeUndefined();
    expect(detalheDoItem(vale10, 1840)).toBe('Restam 12 de 20 neste mês · faltam 1.160');
    expect(detalheDoItem(cupom, 100)).toBe('Faltam 50');
    expect(detalheDoItem({ ...vale10, restam: 0 }, 5000)).toBe('Esgotou neste mês. Volta no dia 1');
  });
});
