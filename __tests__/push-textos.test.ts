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
      X.contaPaga('Ana', 'Luz', 180, true),
      X.comprouOSeu('Léo', ['leite']),
      X.fecharODia(['Lavar a louça', 'Regar as plantas']),
      X.feitoPor('Ana', ['Lavar louça'], '', true),
      X.itensNaLista('Ana', ['Leite', 'Café', 'Pão', 'Ovos']),
      X.diaDeMercado(12),
      X.compraFeita('Ana', 12, 'Extra', 230),
      X.recado('Ana', 'O gás acaba amanhã'),
      X.compromisso('Dentista', 'hoje às 15h', 'Centro'),
      X.documentoVencendo('Passaporte', 30),
      X.agua('1,2 L', '2 L'),
      X.sequencia(5),
      X.sumiu(7, 4),
      X.resumoDaSemana({ tarefas: 12, por: [{ nome: 'Ana', n: 6 }, { nome: 'Beto', n: 6 }], atrasadas: 1, contas: 3, idas: 2, sozinho: false })!,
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
    expect(X.sumiu(7, 4)).toEqual({ title: 'Faz uma semana', body: 'Tem 4 tarefas esperando. Uma rapidinha já ajuda.' });
    expect(X.diaDeMercado(0).body).toBe('A lista está vazia. Que tal montar agora?');
  });

  it('a casa se mexendo diz por que importa e o fechar o dia (DEC-M-127, DEC-M-128)', () => {
    expect(X.contaPaga('Ana', 'Luz', 182.4, true)).toEqual({ title: 'Ana pagou Luz', body: 'R$ 182,40. Era a sua vez: não precisa fazer nada.' });
    expect(X.comprouOSeu('Léo', ['leite'])).toEqual({ title: 'Léo comprou leite', body: 'O que você pôs na lista. Um item a menos.' });
    expect(X.comprouOSeu('Léo', ['leite', 'café']).body).toBe('leite e café.');
    expect(X.feitoPor('Ana', ['Lavar a louça'], '', true)).toEqual({ title: 'Ana fez Lavar a louça', body: 'Era a sua vez. Uma coisa a menos para você.' });
    expect(X.fecharODia(['Lavar a louça']).body).toBe('Falta Lavar a louça. Marque o que fez, o resto vai para amanhã.');
    expect(X.fecharODia(['A', 'B', 'C'])).toEqual({ title: 'Fechar o dia?', body: 'Faltam 3 coisas: A, B e mais 1. Leva uns segundos.' });
  });

  it('o resumo da semana da casa, domingo 19h, em conversa (DEC-M-247)', () => {
    const casa = { tarefas: 12, por: [{ nome: 'Ana', n: 7 }, { nome: 'Beto', n: 5 }], atrasadas: 1, contas: 3, idas: 2, sozinho: false };
    expect(X.resumoDaSemana(casa)).toEqual({ title: 'Como foi a semana de vocês', body: 'Vocês fizeram 12 tarefas, pagaram 3 contas e foram 2 vezes ao mercado. Tudo bem dividido.' });
    expect(X.resumoDaSemana({ ...casa, tarefas: 14, por: [{ nome: 'Beto', n: 2 }, { nome: 'Ana', n: 12 }], atrasadas: 0 })!.body).toBe('Vocês fizeram 14 tarefas, pagaram 3 contas e foram 2 vezes ao mercado. Ana puxou a fila. Nada ficou para trás.');
    expect(X.resumoDaSemana({ ...casa, tarefas: 0, por: [], contas: 1, idas: 1 })!.body).toBe('Vocês pagaram 1 conta e foram 1 vez ao mercado. Quer ver como foi?');
    expect(X.resumoDaSemana({ tarefas: 5, por: [{ nome: 'Ana', n: 5 }], atrasadas: 2, contas: 2, idas: 0, sozinho: true })).toEqual({ title: 'Como foi a sua semana', body: 'Você fez 5 tarefas e pagou 2 contas. Quer ver como foi?' });
    expect(X.resumoDaSemana({ tarefas: 3, por: [{ nome: 'Ana', n: 3 }], atrasadas: 0, contas: 0, idas: 1, sozinho: true })!.body).toBe('Você fez 3 tarefas e foi 1 vez ao mercado. Nada ficou para trás.');
    expect(X.resumoDaSemana({ ...casa, tarefas: 0, contas: 0, idas: 0, atrasadas: 3 })).toBeNull(); // semana vazia: sem aviso
  });
});
