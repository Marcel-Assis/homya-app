import { acabando, avisoDoGratis, horarioDaMya, ideiasDoHorario, precoQueSubiu, type DadosMya } from '../supabase/functions/push/mya';
import { financasParaAviso } from '../src/dados/regras/myaAvisos';

const base = (x: Partial<DadosMya> = {}): DadosMya => ({
  hoje: '2026-12-12',
  eu: 'eu',
  membros: [
    { user_id: 'eu', display_name: 'Ana Souza' },
    { user_id: 'b', display_name: 'Beto' },
  ],
  sozinho: false,
  tarefas: [],
  feitas: [],
  ...x,
});
const t = (id: string, due_date: string, extra = {}) => ({ id, title: `Tarefa ${id}`, due_date, ...extra });

describe('as ideias da Mya no celular (DEC-M-108)', () => {
  it('o horário da casa: só nos 15 primeiros minutos da hora', () => {
    expect(horarioDaMya('09:05', 3)).toBe('9');
    expect(horarioDaMya('09:20', 3)).toBeNull();
    expect(horarioDaMya('10:00', 6)).toBe('10-sab');
    expect(horarioDaMya('10:00', 5)).toBeNull();
    expect(horarioDaMya('18:10', 0)).toBe('18-dom');
    expect(horarioDaMya('19:00', 2)).toBe('19');
    expect(horarioDaMya('19:00', 0)).toBe('19-dom');
  });

  it('9h: atrasadas antes do dia cheio; as "só eu" dos outros e as de outra pessoa não contam', () => {
    const tarefas = [t('1', '2026-12-10'), t('2', '2026-12-11'), t('3', '2026-12-09'), t('4', '2026-12-08', { assigned_to: 'b' }), t('5', '2026-12-08', { private: true, created_by: 'b' })];
    const [i] = ideiasDoHorario('9', base({ tarefas }));
    expect(i.title).toBe('3 tarefas atrasadas');
    expect(i.pedido).toMatch(/Reorganiza/);
    const cheio = Array.from({ length: 6 }, (_, k) => t(`h${k}`, '2026-12-12'));
    expect(ideiasDoHorario('9', base({ tarefas: cheio }))[0].body).toBe('São 6 tarefas hoje. A Mya pode passar algumas para amanhã. Toque para ver.');
    expect(ideiasDoHorario('9', base({ tarefas: cheio.slice(0, 5) }))).toEqual([]);
  });

  it('domingo 18h: a casa dividiu diferente, com os nomes', () => {
    const feitas = [...Array(9).fill({ user_id: 'eu', completed_at: '2026-12-10T10:00:00Z' }), ...Array(2).fill({ user_id: 'b', completed_at: '2026-12-11T10:00:00Z' })];
    const [i] = ideiasDoHorario('18-dom', base({ feitas }));
    expect(i.body).toBe('Esta semana você fez 9 tarefas e Beto 2. A Mya sugere um revezamento justo.');
    expect(ideiasDoHorario('18-dom', base({ feitas, sozinho: true }))).toEqual([]);
  });

  it('sábado 10h: a tarefa fixa parada há 2 semanas', () => {
    const [i] = ideiasDoHorario('10-sab', base({ tarefas: [{ id: 'x', title: 'Limpar o banheiro', due_date: '2026-11-27', recurrence_days: 7 }] }));
    expect(i.title).toBe('Faz 2 semanas sem Limpar o banheiro');
  });

  it('o que costuma acabar: 3 compras ou mais, passou do tempo e não está na lista', () => {
    const itens = ['2026-11-12', '2026-11-19', '2026-11-26', '2026-12-03'].flatMap(dia => [{ title: 'Leite', dia }, { title: 'Café', dia }]);
    expect(acabando({ itens, naLista: [] }, '2026-12-12')).toEqual({ nomes: ['Leite', 'Café'], cada: 7, faz: 9 });
    expect(acabando({ itens, naLista: ['leite', 'CAFÉ'] }, '2026-12-12')).toBeNull();
    const [i] = ideiasDoHorario('10-sab', base({ compras: { itens, naLista: [] } }));
    expect(i).toMatchObject({ title: 'Leite e Café devem estar acabando', body: 'Vocês compram a cada 7 dias e já faz 9. Pôr na lista?' });
  });

  it('18h: o hábito parado há exatamente 7 dias (uma vez só)', () => {
    const habitos = [{ id: 'h', title: 'Ler', created_at: '2026-11-01T00:00:00Z', ultimo: '2026-12-05' }];
    expect(ideiasDoHorario('18', base({ habitos }))[0]).toMatchObject({ title: 'Ler está parado', de: 'eu' });
    expect(ideiasDoHorario('18', base({ habitos: [{ ...habitos[0], ultimo: '2026-12-04' }] }))).toEqual([]);
  });

  it('19h: o limite (80%) e o mês apertado (do dia 20), com o número que Finanças guardou', () => {
    const financas = { mes: '2026-12', limite: { cat: 'Mercado', gasto: 520, limite: 600 }, falta: 180 };
    const [i] = ideiasDoHorario('19', base({ financas }));
    expect(i).toMatchObject({ title: 'Mercado quase no limite', body: 'Já foram R$ 520 de R$ 600 e faltam 19 dias. A Mya mostra onde ajustar.', mensal: true });
    expect(ideiasDoHorario('19', base({ financas: { ...financas, limite: null } }))).toEqual([]); // antes do dia 20
    expect(ideiasDoHorario('19', base({ hoje: '2026-12-21', financas: { ...financas, limite: null } }))[0].title).toBe('O mês está apertado');
    expect(ideiasDoHorario('19', base({ financas: { ...financas, mes: '2026-11' } }))).toEqual([]); // número de outro mês
  });

  it('domingo 19h: a semana da pessoa', () => {
    expect(ideiasDoHorario('19-dom', base({ semana: { tarefas: 18, contas: 3 } }))[0].body).toBe('Você fez 18 tarefas e pagou 3 contas. Toque para ver o que vem na próxima.');
  });

  it('depois da compra: o item que mais subiu, 15% ou mais', () => {
    const i = precoQueSubiu(
      [{ title: 'Café', price: 18.9 }, { title: 'Arroz', price: 25 }],
      [{ title: 'café', price: 15.7, dia: '2026-12-01' }, { title: 'Arroz', price: 24, dia: '2026-12-01' }],
      'p1',
    );
    expect(i).toMatchObject({ chave: 'co-preco-p1', title: 'Café subiu 20%', body: 'Antes R$ 15,70, agora R$ 18,90. A Mya compara os mercados onde vocês compram.' });
    expect(precoQueSubiu([{ title: 'Arroz', price: 25 }], [{ title: 'Arroz', price: 24, dia: '2026-12-01' }], 'p2')).toBeNull();
    // o dobro levado não é alta (price é o total da linha)
    expect(precoQueSubiu([{ title: 'Leite', price: 10, quantity: '2' }], [{ title: 'Leite', price: 5, quantity: '1', dia: '2026-12-01' }], 'p3')).toBeNull();
    expect(precoQueSubiu([{ title: 'Leite', price: 12, quantity: '2' }], [{ title: 'Leite', price: 10, quantity: '2', dia: '2026-12-01' }], 'p4')?.title).toBe('Leite subiu 20%');
  });

  it('Grátis: só com ideia de verdade, mostrando o que a Mya teria feito', () => {
    expect(avisoDoGratis(base())).toBeNull();
    const tarefas = Array.from({ length: 5 }, (_, k) => t(`a${k}`, '2026-12-01'));
    const financas = { mes: '2026-12', limite: { cat: 'Mercado', gasto: 522, limite: 600 }, falta: null };
    expect(avisoDoGratis(base({ tarefas, financas }))).toEqual({
      title: 'A Mya teve 2 ideias para vocês',
      body: 'Ela reorganizaria 5 tarefas atrasadas e avisaria que mercado chegou a 87% do limite. Veja com o Plus.',
    });
  });

  it('o app guarda o tipo mais perto do limite e quanto falta, só no mês de hoje', () => {
    const mes = { renda: 5000, sobra: -180.4, tipos: { Mercado: 520.3, Lazer: 100 } };
    expect(financasParaAviso({ Mercado: 600, Lazer: 400 }, mes, '2026-12-12')).toEqual({ mes: '2026-12', casa: null, limite: { cat: 'Mercado', gasto: 520, limite: 600 }, falta: 180 });
    expect(financasParaAviso({}, { ...mes, sobra: 10 }, '2026-12-12')).toEqual({ mes: '2026-12', casa: null, limite: null, falta: null });
    expect(financasParaAviso({ Mercado: 600 }, { ...mes, nome: 'janeiro' }, '2026-12-12')).toBeNull();
    expect(financasParaAviso({}, mes, '2026-12-12', 'c1')?.casa).toBe('c1');
  });
});
