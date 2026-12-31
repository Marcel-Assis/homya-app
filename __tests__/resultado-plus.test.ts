/* a prévia do Plus em cada aba (estratégia do Plus, Gus 05/12/2026): os dados de verdade que cada cartão desenha e o texto em volta */
import { constancia, mercadoDoMes, precoEnquadrado, precoPorMercado, semanaDaCasa, textoDoCartao, cartaoEscondido, PROMESSA_DO_PLUS, perdasDoGratis, numerosDaCasa, economiaEmReais } from '@/dados/regras/resultadoPlus';

describe('prévia do Plus', () => {
  it('o texto de Finanças: a promessa e o mês que sai da tela no dia 1', () => {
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

describe('Finanças básica no Grátis (Gus, 21/12/2026, DEC-M-216)', () => {
  const { financasLiberadas, linhaDoPresente } = require('@/dados/regras/planos');
  const { diasParaFecharOMes } = require('@/dados/regras/resultadoPlus');
  it('Finanças básica para todos, e nunca com Finanças desligado', () => {
    expect(financasLiberadas([])).toBe(true);
    expect(financasLiberadas(null)).toBe(true);
    expect(financasLiberadas(['bills'])).toBe(false);
  });
  it('os dias para o mês fechar contam hoje', () => {
    expect(diasParaFecharOMes('2026-12-06')).toBe(26);
    expect(diasParaFecharOMes('2026-02-28')).toBe(1);
  });
  it('a linha do tempo do presente de 14 dias com as datas', () => {
    const nomes = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    const somar = (s: string, n: number) => {
      const d = new Date(s + 'T12:00:00');
      d.setDate(d.getDate() + n);
      return d.toISOString().slice(0, 10);
    };
    const l = linhaDoPresente('2026-12-30', (k: string) => nomes[Number(k.slice(5, 7)) - 1], somar);
    expect(l.map(([q]: [string]) => q)).toEqual(['Hoje', '13 de janeiro']);
    expect(l[1][1]).toMatch(/sem cobrar/);
  });
});

describe('Levar para a planilha', () => {
  const { csvDoMes } = require('@/dados/regras/planilha');
  it('CSV com ponto e vírgula, centavos com vírgula, data brasileira e aspas quando precisa', () => {
    const csv: string = csvDoMes({ saiu: [{ d: '2026-12-05', t: 'Luz; casa', v: 186.4, c: 'Moradia', sub: 'Conta paga' }], entrou: [{ d: '', t: 'Sua renda', v: 6500, sub: 'Todo mês', entrou: true }] });
    const l = csv.replace('﻿', '').trim().split('\n');
    expect(l[0]).toBe('Data;Descrição;Tipo;Detalhe;Entrou ou saiu;Valor (R$)');
    expect(l[1]).toBe(';Sua renda;Entrada;Todo mês;Entrou;6500,00');
    expect(l[2]).toBe('05/12/2026;"Luz; casa";Moradia;Conta paga;Saiu;-186,40');
  });
});

describe('Dividir pela renda', () => {
  const { pctPelaRenda } = require('@/dados/regras/dividirGasto');
  it('a parte de cada um na soma das rendas, fechando 100', () => {
    expect(pctPelaRenda(['a', 'b'], (u: string) => (u === 'a' ? 6000 : 4000))).toEqual({ a: '60', b: '40' });
    expect(pctPelaRenda(['a', 'b', 'c'], () => 1000)).toEqual({ a: '33,4', b: '33,3', c: '33,3' });
    expect(pctPelaRenda(['a', 'b'], (u: string) => (u === 'a' ? 5000 : null))).toBeNull();
  });
});

describe('O mês fechou', () => {
  const { mesQueFechou } = require('@/dados/regras/dinheiroSeda');
  it('só do dia 1 ao 3, com sobra, comparação e limites', () => {
    const r = mesQueFechou({ hoje: '2027-01-02', saiu: 4000, renda: 6500, saiuAntes: 5000, passaram: ['Mercado'], nomeMes: 'dezembro' });
    expect(r.titulo).toBe('Dezembro fechou: saiu R$ 4.000,00');
    expect(r.linhas).toEqual(['Sobraram R$ 2.500,00 da renda.', 'Saiu 20% menos que no mês anterior.', 'Passou do limite em Mercado.']);
    expect(mesQueFechou({ hoje: '2027-01-04', saiu: 4000, renda: 6500, saiuAntes: 0, passaram: [], nomeMes: 'dezembro' })).toBeNull();
  });
  it('a sobra é a do cartão: o guardado não conta como sobra (Gus 13/12/2026)', () => {
    const r = mesQueFechou({ hoje: '2027-01-02', saiu: 4000, renda: 6500, saiuAntes: 0, passaram: [], nomeMes: 'dezembro', sobra: 1900 });
    expect(r.linhas[0]).toBe('Sobraram R$ 1.900,00 da renda.');
  });
});

describe('o mês numa tela (Finanças)', () => {
  const { mesNumaTela } = require('@/dados/regras/dinheiroSeda');
  it('o limite menor que a conta aberta não diminui o previsto nem aumenta a sobra', () => {
    const m = mesNumaTela({}, { Moradia: 2400 }, [{ c: 'Moradia', L: 1000 }], 3000);
    expect(m.linhas[0]).toMatchObject({ tipo: 'Moradia', previsto: 2400, tom: 'erro' });
    expect(m.sobra).toBe(600);
  });
  it('com o limite maior, o previsto é o limite e o tom avisa perto dele', () => {
    const m = mesNumaTela({ Mercado: 700 }, { Mercado: 700 }, [{ c: 'Mercado', L: 800 }], 3000);
    expect(m.linhas[0]).toMatchObject({ previsto: 800, tom: 'alerta' });
    expect(m.sobra).toBe(2200);
  });
});

describe('o que fica de fora no Grátis (Gus 06/12: todo convite mostra a perda)', () => {
  const base = { saiu: 0, itens: 0, divida: null, mesesAntes: 0, idasComPreco: 0, mes: 'dezembro', faltam: 25 };
  it('sem dado nenhum: o mês que fecha e a IA', () => {
    expect(perdasDoGratis(base)).toEqual([
      'Em 25 dias, dezembro sai da tela, e o Grátis não guarda para comparar.',
      'A Mya, que monta tudo por uma frase, fica no Plus.',
    ]);
  });
  it('com os números da casa: no máximo 3, o que mais pesa primeiro', () => {
    const l = perdasDoGratis({ ...base, saiu: 1234.5, itens: 12, divida: { quem: 'Ana', valor: 293 }, mesesAntes: 4, idasComPreco: 3 });
    expect(l).toEqual([
      'R$ 1.234,50 já saíram em dezembro, somando 12 itens. No Grátis, você não vê para onde foi.',
      'Ana deve R$ 293,00 na casa. No Grátis, o acerto não aparece.',
      '4 meses anotados ficam fechados. Nada é apagado: volta tudo no Plus.',
    ]);
  });
  it('o mês que fecha amanhã e a pessoa que deve', () => {
    const l = perdasDoGratis({ ...base, divida: { quem: 'Você', valor: 10 }, faltam: 1 });
    expect(l[0]).toBe('Você deve R$ 10,00 na casa. No Grátis, o acerto não aparece.');
    expect(l[1]).toBe('Dezembro sai da tela amanhã, e o Grátis não guarda para comparar.');
  });
});

describe('"Na sua casa, hoje" na tela do Plus (DEC-M-265)', () => {
  const base = { saiu: 0, mes: 'dezembro', k: '2026-12-01', moradores: 2, conclusoes: [], contas: [], idasComPreco: 0 };
  it('sem nada anotado, não inventa: a seção some', () => {
    expect(numerosDaCasa(base)).toEqual([]);
  });
  it('conta só o que é do mês, no singular e no plural, e para em 3', () => {
    const l = numerosDaCasa({
      ...base,
      saiu: 1084.3,
      conclusoes: [{ completed_at: '2026-12-03T10:00:00Z' }, { completed_at: '2026-11-30T10:00:00Z' }],
      contas: [
        { active: true, recurring: false, month: '2026-12-01' },
        { active: true, recurring: false, month: '2026-11-01' },
        { active: true, recurring: true, month: null },
      ],
      idasComPreco: 4,
    });
    expect(l.map(x => x.chave)).toEqual(['saiu', 'feitas', 'contas']);
    expect(l[0].numero.replace(/\s/g, ' ')).toBe('R$ 1.084,30');
    expect(l[1]).toMatchObject({ numero: '1', hoje: 'tarefa feita em dezembro.' });
    expect(l[2]).toMatchObject({ numero: '1', hoje: 'conta entrou só neste mês.' });
  });
  it('quem mora sozinho não vê "quem fez cada parte"', () => {
    expect(numerosDaCasa({ ...base, moradores: 1, conclusoes: [{ completed_at: '2026-12-03T10:00:00Z' }], idasComPreco: 1 }).map(x => x.chave)).toEqual(['precos']);
  });
  it('a economia do anual é a conta certa', () => {
    expect(economiaEmReais()).toBe(78.9);
  });
});
