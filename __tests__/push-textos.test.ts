import * as X from '../supabase/functions/push/textos';

describe('os textos dos avisos, mais amigáveis (DEC-M-107)', () => {
  it('hora, lista e o bom dia', () => {
    expect(X.hora('19:00:00')).toBe('19h');
    expect(X.hora('07:30')).toBe('7h30');
    expect(X.lista(['A'])).toBe('A');
    expect(X.lista(['A', 'B', 'C'])).toBe('A, B e C');
    expect(X.lista(['A', 'B', 'C', 'D', 'E'])).toBe('A, B, C e mais 2');
    expect(X.bomDia('Ana Paula')).toBe('Bom dia, Ana');
    expect(X.bomDia('')).toBe('Bom dia');
  });

  it('nenhum aviso sai com o título "Homya" nem com emoji', () => {
    const todos = [
      X.tarefasDoDia('Ana', ['Lavar louça', 'Lixo', 'Regar plantas'], 1),
      X.resumoDaManha('Ana', ['3 tarefas (1 de antes)', '1 conta vence hoje', 'amanhã é dia de mercado']),
      X.horarioDaTarefa('Lavar louça', '', '19:00', 0),
      X.prazoDeHoje(['Lavar louça']),
      X.tarefaParaVoce('Ana', 'Lavar louça', 'para hoje'),
      X.feitoPor('Ana', ['Lavar louça'], ' (+10 pts)'),
      X.contaVencendo([{ titulo: 'Luz', hoje: true, valor: 'R$ 180,00' }]),
      X.contaPaga('Ana', 'Luz', 180),
      X.itensNaLista('Ana', ['Leite', 'Café', 'Pão', 'Ovos']),
      X.diaDeMercado(12),
      X.compraFeita('Ana', 12, 'Extra', 230),
      X.recado('Ana', 'O gás acaba amanhã'),
      X.compromisso('Dentista', 'hoje às 15h', 'Centro'),
      X.documentoVencendo('Passaporte', 30),
      X.agua('1,2 L', '2 L'),
      X.sequencia(5),
      X.sumiu(7, 4),
      X.semanaDaCasa(120, 100, [{ nome: 'Ana', pts: 60 }, { nome: 'Beto', pts: 60 }]),
      X.votacao('Ana', 'Regar plantas', ''),
    ];
    for (const t of todos) {
      expect(t.title).not.toBe('Homya');
      expect(t.title.length).toBeGreaterThan(3);
      expect(`${t.title} ${t.body}`).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it('os textos do print aprovado', () => {
    expect(X.tarefasDoDia('Ana', ['Lavar louça', 'Lixo', 'Regar plantas'], 0)).toEqual({ title: 'Bom dia, Ana', body: 'Hoje tem Lavar louça, Lixo e Regar plantas.' });
    expect(X.horarioDaTarefa('Lavar louça', '', '19:00', 2)).toEqual({ title: 'Lavar louça, às 19h', body: 'Chegou a hora. Toque quando terminar.' });
    expect(X.horarioDaTarefa('Lavar louça', 'amanhã', '09:30', 600).title).toBe('Lavar louça, amanhã às 9h30');
    expect(X.contaVencendo([{ titulo: 'Luz', hoje: true, valor: 'R$ 180,00' }])).toEqual({ title: 'Luz vence hoje', body: 'R$ 180,00. Se já pagou, toque e a casa fica sabendo.' });
    expect(X.contaPaga('Ana', 'Luz', 180)).toEqual({ title: 'Ana pagou: Luz', body: 'R$ 180,00. Uma conta a menos este mês.' });
    expect(X.compraFeita('Ana', 12, 'Extra', 230).body).toBe('12 itens no Extra, R$ 230,00. A lista já foi atualizada.');
    expect(X.semanaDaCasa(120, 100, [{ nome: 'Ana', pts: 60 }, { nome: 'Beto', pts: 60 }])).toEqual({ title: 'A casa bateu a meta!', body: '120 de 100 pontos. Ana fez 60 e Beto 60.' });
    expect(X.sumiu(7, 4)).toEqual({ title: 'Faz uma semana', body: 'Tem 4 tarefas esperando. Uma rapidinha já ajuda.' });
    expect(X.diaDeMercado(0).body).toBe('A lista está vazia. Que tal montar agora?');
  });
});
