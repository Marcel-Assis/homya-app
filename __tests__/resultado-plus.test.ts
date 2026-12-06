/* a prévia do Plus em cada aba (estratégia do Plus, Gus 05/12/2026): os dados de verdade que cada cartão desenha e o texto em volta */
import { constancia, mercadoDoMes, precoEnquadrado, precoPorMercado, semanaDaCasa, textoDoCartao, cartaoEscondido, PROMESSA_DO_PLUS } from '@/dados/regras/resultadoPlus';

describe('prévia do Plus', () => {
  it('o texto do Dinheiro: a promessa e o mês que sai da tela no dia 1', () => {
    const t = textoDoCartao('dinheiro', 'dezembro', 'janeiro');
    expect(t.titulo).toBe(PROMESSA_DO_PLUS);
    expect(t.perda).toContain('No dia 1º de janeiro, dezembro sai da sua tela');
  });
  it('o preço por pessoa com mais de um morador, e por dia no anual', () => {
    expect(precoEnquadrado(2, 19.9)).toBe('R$ 19,90 por mês para a casa toda, R$ 9,95 por pessoa.');
    expect(precoEnquadrado(1, 19.9)).toBe('R$ 19,90 por mês.');
  });
  it('a semana da casa: os últimos 7 dias por morador, a maior parte primeiro; sozinho, nada', () => {
    const agora = new Date('2026-12-05T12:00:00Z');
    const c = (u: string, dias: number) => ({ user_id: u, completed_at: new Date(agora.getTime() - dias * 864e5).toISOString() });
    const membros = [{ user_id: 'g', display_name: 'Gus' }, { user_id: 'm', display_name: 'Marcel Assis' }];
    const r = semanaDaCasa([c('g', 1), c('m', 2), c('m', 3), c('m', 10)], membros, agora)!;
    expect(r.total).toBe(3);
    expect(r.linhas.map(l => [l.nome, l.feitas])).toEqual([['Marcel', 2], ['Gus', 1]]);
    expect(semanaDaCasa([c('g', 1)], membros, agora)).toBeNull();
  });
  it('o mercado do mês e o produto com a maior diferença entre mercados', () => {
    const idas = [
      { id: 'a', store: 'Atacadão', purchased_on: '2026-12-02', total: 300 },
      { id: 'b', store: 'Pão de Açúcar', purchased_on: '2026-12-04', total: 200 },
      { id: 'c', store: 'Atacadão', purchased_on: '2026-11-20', total: 100 },
    ];
    expect(mercadoDoMes(idas, '2026-12-01')).toEqual({ total: 500, compras: 2 });
    const itens = [
      { purchase_id: 'a', title: 'Café', price: 19.9 },
      { purchase_id: 'b', title: 'Café', price: 24.5 },
      { purchase_id: 'a', title: 'Leite', price: 5 },
      { purchase_id: 'b', title: 'Leite', price: 5.5 },
      { purchase_id: 'c', title: 'Café', price: 30 },
    ];
    const p = precoPorMercado(idas, itens)!;
    expect(p.produto).toBe('Café');
    expect(p.lojas).toEqual([{ loja: 'Atacadão', preco: 19.9 }, { loja: 'Pão de Açúcar', preco: 24.5 }]);
    expect(p.economia).toBeCloseTo(4.6);
    expect(precoPorMercado(idas, [{ purchase_id: 'a', title: 'Arroz', price: 10 }])).toBeNull();
    /* tamanhos diferentes: compara por litro (2 L por R$ 10 é mais barato que 1 L por R$ 6) */
    const q = precoPorMercado(idas, [
      { purchase_id: 'a', title: 'Leite', price: 10, quantity: '2 L' },
      { purchase_id: 'b', title: 'Leite', price: 6, quantity: '1 L' },
    ])!;
    expect(q.lojas.map(l => l.loja)).toEqual(['Atacadão', 'Pão de Açúcar']);
    expect(q.suf).toBe('/L');
    expect(q.economia).toBeCloseTo(1);
  });
  it('a constância: dias com registro seu nos últimos 30', () => {
    const e = (d: string, u = 'g') => ({ goal_id: 'h', on_day: d, user_id: u });
    const r = constancia([{ id: 'h', title: 'Ler' }], [e('2026-12-05'), e('2026-12-05'), e('2026-11-10'), e('2026-11-01'), e('2026-12-04', 'm')], 'g', '2026-12-05');
    expect(r).toEqual([{ id: 'h', nome: 'Ler', dias: 2, parte: 2 / 30 }]);
  });
  it('"Agora não" esconde até a data guardada', () => {
    expect(cartaoEscondido('2027-01-04', '2026-12-05')).toBe(true);
    expect(cartaoEscondido(null, '2026-12-05')).toBe(false);
  });
});

describe('variacoesDePreco (o preço desde a última vez, no Plus)', () => {
  const { variacoesDePreco, textoDaVariacao } = require('@/dados/regras/compras');
  const vez = (dia: string, preco: number, qtd: string | null = null) => ({ dia, loja: 'A', qtd, preco, marca: null });
  it('compara o último com o anterior na mesma medida e põe a compra mais nova primeiro', () => {
    const r = variacoesDePreco([
      { chave: 'cafe', titulo: 'Café', vezes: [vez('2026-12-03', 20, '500 g'), vez('2026-11-10', 16, '500 g')], menor: 16, media: 18 },
      { chave: 'arroz', titulo: 'Arroz', vezes: [vez('2026-12-04', 23.5), vez('2026-11-20', 25)], menor: 23.5, media: 24 },
      { chave: 'sal', titulo: 'Sal', vezes: [vez('2026-12-04', 3), vez('2026-11-20', 3)], menor: 3, media: 3 },
      { chave: 'leite', titulo: 'Leite', vezes: [vez('2026-12-04', 5)], menor: 5, media: 5 },
    ]);
    expect(r.map((v: { chave: string; pct: number }) => [v.chave, v.pct])).toEqual([['arroz', -6], ['cafe', 25]]);
    expect(textoDaVariacao(25)).toBe('+25%');
    expect(textoDaVariacao(-6)).toBe('−6%');
  });
});

describe('Finanças no Plus (Gus, 06/12/2026)', () => {
  const { financasLiberadas, linhaDoTeste } = require('@/dados/regras/planos');
  const { diasParaFecharOMes } = require('@/dados/regras/resultadoPlus');
  it('Finanças só no Plus ou com os planos desligados, e nunca com Dinheiro desligado', () => {
    expect(financasLiberadas([], true, 'free')).toBe(false);
    expect(financasLiberadas([], true, 'plus')).toBe(true);
    expect(financasLiberadas([], false, 'free')).toBe(true);
    expect(financasLiberadas(['bills'], false, 'plus')).toBe(false);
  });
  it('os dias para o mês fechar contam hoje', () => {
    expect(diasParaFecharOMes('2026-12-06')).toBe(26);
    expect(diasParaFecharOMes('2026-02-28')).toBe(1);
  });
  it('a linha do tempo do teste com as datas', () => {
    const nomes = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    const somar = (s: string, n: number) => {
      const d = new Date(s + 'T12:00:00');
      d.setDate(d.getDate() + n);
      return d.toISOString().slice(0, 10);
    };
    const l = linhaDoTeste('2026-12-30', (k: string) => nomes[Number(k.slice(5, 7)) - 1], somar);
    expect(l.map(([q]: [string]) => q)).toEqual(['Hoje', '4 de janeiro', '6 de janeiro']);
  });
});
