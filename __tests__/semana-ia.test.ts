import { custoMicro, detalheDosHabitos, lerSemana, paraOPlano, pedidoDaSemana, segundaDaSemana, semHumor } from '../supabase/functions/semana-ia/regras';

describe('a semana com a IA (DEC-M-054)', () => {
  it('lê o JSON da IA, mesmo com texto em volta, e descarta o que não serve', () => {
    const s = lerSemana('Aqui: {"resumo":"Boa semana.","areas":[{"area":"Contas","como_foi":"3 pagas","sugestao":"Pague a luz até sexta"},{"area":"X"}]}');
    expect(s).toEqual({ resumo: 'Boa semana.', areas: [{ area: 'Contas', como_foi: '3 pagas', sugestao: 'Pague a luz até sexta' }] });
    expect(lerSemana('sem json')).toBeNull();
    expect(lerSemana('{"areas":[]}')).toBeNull();
  });
  it('o Grátis vê o resumo e 1 sugestão; o Plus, todas', () => {
    const s = { resumo: 'r', areas: [1, 2, 3].map(n => ({ area: `A${n}`, como_foi: '', sugestao: 's' })) };
    expect(paraOPlano(s, false).areas).toHaveLength(1);
    expect(paraOPlano(s, true).areas).toHaveLength(3);
  });
  it('manda os objetivos em palavras e só números da semana', () => {
    const p = JSON.parse(pedidoDaSemana({ gastos: 3 }, ['contas', 'invalido']));
    expect(p).toEqual({ objetivos: ['pagar as contas em dia'], semana: { gastos: 3 } });
  });
  it('a chave é a segunda-feira da semana que acaba no domingo (Brasília)', () => {
    expect(segundaDaSemana(new Date('2026-12-06T22:00:00Z'))).toBe('2026-11-30'); // domingo 19h
    expect(segundaDaSemana(new Date('2026-12-07T02:00:00Z'))).toBe('2026-11-30'); // ainda domingo 23h em Brasília
  });
  it('custo do Haiku em microdólares', () => {
    expect(custoMicro(2000, 500)).toBe(450);
  });
});

describe('a sugestão por hábito (DEC-M-063)', () => {
  it('lê as sugestões por hábito e o Grátis não recebe', () => {
    const s = lerSemana('{"resumo":"r","areas":[],"habitos":[{"nome":"Beber água","sugestao":"Lembrete às 16h no sábado"},{"nome":"X"}]}');
    expect(s?.habitos).toEqual([{ nome: 'Beber água', sugestao: 'Lembrete às 16h no sábado' }]);
    expect(paraOPlano(s!, false).habitos).toBeUndefined();
    expect(paraOPlano(s!, true).habitos).toHaveLength(1);
  });
  it('o detalhe de cada hábito: a semana, a média de 4 semanas e o fim de semana contra os outros dias', () => {
    const regs = [] as { goal_id: string; on_day: string; amount: number }[];
    for (let i = 1; i <= 35; i++) {
      const d = new Date(Date.UTC(2026, 11, 7 - 28 + i - 1)).toISOString().slice(0, 10);
      const dow = new Date(d + 'T12:00:00Z').getUTCDay();
      regs.push({ goal_id: 'a', on_day: d, amount: dow === 0 || dow === 6 ? 1000 : 2000 });
    }
    const [h] = detalheDosHabitos([{ id: 'a', title: 'Beber água', kind: 'water', target: 2000, unit: 'ml', period: 'day' }, { id: 'p', title: 'Peso', kind: 'number', target: 70, unit: 'kg', period: null }], regs, '2026-12-07');
    expect(h).toMatchObject({ nome: 'Beber água', media_fim_de_semana: 1000, media_dias_uteis: 2000 });
    expect(h.semana).toBeGreaterThan(1000);
    const p = JSON.parse(pedidoDaSemana({}, [], [h]));
    expect(p.detalhe_habitos[0].nome).toBe('Beber água');
  });
});

describe('o detalhe na unidade do alvo (Codex no #422)', () => {
  it('treino conta treinos (não soma os pesos) e estudo vira horas', () => {
    const regs = [
      { goal_id: 'g', on_day: '2026-12-08', amount: 40 },
      { goal_id: 'g', on_day: '2026-12-08', amount: 60 },
      { goal_id: 'e', on_day: '2026-12-09', amount: 90 },
    ];
    const [g, e] = detalheDosHabitos(
      [{ id: 'g', title: 'Treino', kind: 'gym', target: 3, unit: null, period: 'week' }, { id: 'e', title: 'Estudo', kind: 'study', target: 10, unit: 'h', period: 'week' }],
      regs,
      '2026-12-07',
    );
    expect(g).toMatchObject({ semana: 1, unidade: 'treinos' });
    expect(e).toMatchObject({ semana: 1.5, unidade: 'horas' });
  });
});

test('o humor antigo não vai no resumo da semana (DEC-M-200)', () => {
  const resumo = { tarefas: 3, habitos: [{ nome: 'Humor', registros: 5 }, { nome: 'Beber água', registros: 7 }] };
  expect(semHumor(resumo, ['Humor'])).toEqual({ tarefas: 3, habitos: [{ nome: 'Beber água', registros: 7 }] });
  expect(semHumor(resumo, [])).toBe(resumo);
});
