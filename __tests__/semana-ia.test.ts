import { custoMicro, lerSemana, paraOPlano, pedidoDaSemana, segundaDaSemana } from '../supabase/functions/semana-ia/regras';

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
