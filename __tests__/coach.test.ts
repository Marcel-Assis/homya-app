import { avaliarPropostas, custoDoRotativo, lerNegocia, rotaDaMya, totalDaProposta } from '../src/dados/regras/coach';

describe('negociar', () => {
  it('o total, a melhor que cabe, a mais cara e a que não dá', () => {
    const ps = [{ n: 18, v: 260 }, { n: 12, v: 330 }, { v: 2900, av: true }];
    expect(ps.map(totalDaProposta)).toEqual([4680, 3960, 2900]);
    const r = avaliarPropostas(ps, { folga: 400, reserva: 1300 });
    expect(r.lista.map(x => x.selo)).toEqual(['mais cara', 'melhor', 'não dá']);
    expect(r.frase).toBe('A B custa R$ 720 a menos que a A e cabe no mês: ainda sobram R$ 70.');
  });
  it('nenhuma cabe', () => {
    expect(avaliarPropostas([{ n: 6, v: 900 }], { folga: 300, reserva: 0 }).frase).toMatch(/Nenhuma proposta cabe/);
  });
  it('lê o que veio do banco sem quebrar', () => {
    expect(lerNegocia({ q: [true], p: [{ n: 0, v: 10 }, { v: 50, av: true }] })).toEqual({ q: [true, false, false], p: [{ n: undefined, v: 50, av: true }] });
    expect(lerNegocia(null).p).toEqual([]);
  });
});

describe('a rota da Mya', () => {
  const dividas = [
    { id: 'c', nome: 'Cartão', saldo: 3000, juros: 14, minimo: 150 },
    { id: 'e', nome: 'Empréstimo', saldo: 2400, juros: 3, minimo: 150 },
  ];
  it('o rotativo vem primeiro, com a pergunta de parcelar a fatura esta semana', () => {
    const r = rotaDaMya({ k: '2027-01-01', dividas, porMes: 900, ordem: 'juros', rotativo: true, parcelar: 'naosei', extra: 500 });
    expect(r.passos[0].titulo).toBe('Esta semana');
    expect(r.passos[1].texto).toMatch(/Cartão: R\$ 750 por mês/);
    expect(r.passos.some(p => p.extra)).toBe(true);
    expect(r.rota.meses).not.toBeNull();
  });
  it('o custo do rotativo em 1 ano', () => {
    expect(custoDoRotativo(14)).toEqual({ porMes: 14, emUmAno: 482 });
  });
});
