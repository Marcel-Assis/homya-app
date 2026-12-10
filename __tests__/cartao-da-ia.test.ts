/* O cartão de sugestão da IA no fim de cada tela (EST-31, Gus 10/12/2026): os casos por regra, o mais urgente primeiro, o "Agora não"
   de 30 dias e o Grátis (quantos pedidos restam; sem nenhum, o convite do Plus com o que perde). */
import { cartaoDaTela, casosDaTela, esconder, textoDoGratis, type EntradaDoCartao } from '../src/dados/regras/cartaoDaIA';
import type { Conclusao, Membro, Tarefa } from '../src/dados/regras/hoje';

const HOJE = '2026-12-10';
const vazio: EntradaDoCartao = {
  tarefas: [], conclusoes: [], contas: [], pagamentos: [], membros: [], compras: [], frequentes: [], idas: [], itensIdas: [],
  gastos: [], habitos: [], entradas: [], dividas: [], guardarAtrasado: [],
};
const membros = [{ user_id: 'eu', display_name: 'Bia Souza' }, { user_id: 'ele', display_name: 'Rafa Lima' }] as Membro[];
const t = (o: Partial<Tarefa>): Tarefa => ({ id: 't', household_id: 'c', title: 'Lavar a louça', due_date: HOJE, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: 1, ...o });
const feita = (o: Partial<Conclusao>): Conclusao => ({ id: Math.random().toString(), task_id: 't', title: 'x', user_id: 'eu', completed_at: `${HOJE}T10:00:00Z`, private: false, ...o });
const ids = (tela: Parameters<typeof casosDaTela>[0], d: Partial<EntradaDoCartao>, hora = 10, sozinho = false) => casosDaTela(tela, { ...vazio, ...d }, 'eu', HOJE, sozinho, hora).map(c => c.id);

describe('Hoje', () => {
  it('a tarefa que sempre atrasa vira revezamento; atrasadas e dia lotado reorganizam', () => {
    const atrasou = [1, 2, 3].map(n => feita({ on_time: false, completed_at: `2026-12-0${n}T10:00:00Z` }));
    const atrasadas = [1, 2, 3].map(n => t({ id: `a${n}`, recurrence_days: null, due_date: `2026-12-0${n}` }));
    const r = casosDaTela('hoje', { ...vazio, membros, tarefas: [t({}), ...atrasadas], conclusoes: atrasou }, 'eu', HOJE, false, 10);
    expect(r.map(c => c.id)).toEqual(['h-atrasa-t', 'h-atrasadas']);
    expect(r[0].fato).toBe('Lavar a louça atrasou 3 vezes este mês.');
    // revezando já, não sugere de novo
    expect(ids('hoje', { membros, tarefas: [t({ opts: { r: ['eu', 'ele'] } })], conclusoes: atrasou })).toEqual([]);
    expect(ids('hoje', { tarefas: Array.from({ length: 8 }, (_, i) => t({ id: `d${i}`, recurrence_days: i ? null : 1 })) })).toEqual(['h-lotado']);
    expect(ids('hoje', {})).toEqual(['h-rotina']);
  });
});

describe('Casa', () => {
  it('divisão desigual, sem dono, quem ainda não tem tarefa, a parada e sem rotina', () => {
    const semana = [...Array(6)].map((_, i) => feita({ user_id: i ? 'ele' : 'eu' }));
    const tarefas = [t({ id: 'a' }), t({ id: 'b' }), t({ id: 'c', assigned_to: 'eu', due_date: '2026-11-20' })];
    const r = casosDaTela('casa', { ...vazio, membros, tarefas, conclusoes: semana }, 'eu', HOJE, false, 10);
    expect(r.map(c => c.id)).toEqual(['c-desigual', 'c-sem-dono', 'c-parada-c']);
    expect(r[0].fato).toBe('Rafa fez 83% das tarefas da casa nesta semana.');
    expect(r[2].fato).toBe('Lavar a louça está parada há 20 dias.');
    expect(ids('casa', { membros, tarefas: [t({ id: 'a', assigned_to: 'eu' }), t({ id: 'b', assigned_to: 'eu' }), t({ id: 'c', assigned_to: 'eu' })] })).toEqual(['c-sem-tarefa-ele']);
    expect(ids('casa', {}, 10, true)).toEqual(['c-limpeza']);
  });
});

describe('Finanças, Compras e Pessoal', () => {
  it('dívida, gasto que se repete e sem contas', () => {
    const gastos = ['2026-09-05', '2026-10-05', '2026-11-05'].map(day => ({ title: 'Academia', day, bill_id: null, user_id: 'eu' }));
    expect(ids('financas', { dividas: [{ titulo: 'Cartão', resta: 2300 }], gastos })).toEqual(['f-divida', 'f-repete-academia', 'f-sem-contas']);
  });
  it('o que entra toda semana, o preço que subiu, lista cheia ou vazia', () => {
    const frequentes = [{ id: '1', title: 'Café', quantity: null, uses: 9 }, { id: '2', title: 'Leite', quantity: null, uses: 6 }, { id: '3', title: 'Pão', quantity: null, uses: 2 }];
    const idas = [{ id: 'i1', purchased_on: '2026-11-01' }, { id: 'i2', purchased_on: '2026-12-01' }] as EntradaDoCartao['idas'];
    const itensIdas = [{ id: 'a', purchase_id: 'i1', title: 'Café', quantity: null, price: 20 }, { id: 'b', purchase_id: 'i2', title: 'Café', quantity: null, price: 25 }];
    const r = casosDaTela('compras', { ...vazio, frequentes, idas, itensIdas }, 'eu', HOJE, false, 10);
    expect(r.map(c => c.id)).toEqual(['co-semana-cafe-leite', 'co-preco-cafe', 'co-vazia']);
    expect(r[0].fato).toBe('Café e Leite entram na lista quase toda semana.');
    expect(r[1].fato).toBe('Café subiu 25% desde a compra anterior.');
  });
  it('sequência em risco só de tarde, hábito parado, guardar atrasado, sem hábito', () => {
    const habitos = [{ id: 'h', title: 'Ler', kind: 'habit', status: 'active', created_by: 'eu', created_at: '2026-10-01T00:00:00Z' }];
    const entradas = ['2026-12-07', '2026-12-08', '2026-12-09'].map(on_day => ({ goal_id: 'h', user_id: 'eu', on_day }));
    expect(ids('pessoal', { habitos, entradas }, 18)).toEqual(['p-sequencia-h']);
    expect(ids('pessoal', { habitos, entradas }, 9)).toEqual([]);
    expect(ids('pessoal', { habitos, guardarAtrasado: [{ titulo: 'Viagem' }] })).toEqual(['p-parado-h', 'p-guardar']);
    /* sem hábito, o cartão do alto do Pessoal já convida a criar um: a IA não repete logo abaixo */
    expect(ids('pessoal', {})).toEqual([]);
  });
});

describe('um por tela, Agora não e Grátis', () => {
  const casos = casosDaTela('financas', { ...vazio, dividas: [{ titulo: 'Cartão', resta: 2300 }] }, 'eu', HOJE, false, 10);
  it('o escondido pula para o próximo e volta depois de 30 dias', () => {
    const fora = esconder({ velho: '2026-01-01' }, 'f-divida', HOJE);
    expect(fora).toEqual({ 'f-divida': '2027-01-09' });
    expect(cartaoDaTela(casos, fora, HOJE)?.id).toBe('f-sem-contas');
    expect(cartaoDaTela(casos, fora, '2027-01-09')?.id).toBe('f-divida');
  });
  it('no Grátis, quantos restam; sem nenhum, o convite do Plus com a perda', () => {
    expect(textoDoGratis(casos[0], 2, 3)).toMatchObject({ pilula: 'restam 2 grátis', botao: 'Ver como adiantar', plus: false });
    expect(textoDoGratis(casos[0], 0, 3)).toEqual({
      pilula: 'Plus',
      frase: 'Faltam R$ 2.300 para quitar Cartão. Com o Plus, a IA mostra quanto adiantar por mês para acabar antes, sem apertar o mês. Seus 3 pedidos grátis já foram.',
      botao: 'Ver o que o Plus faz',
      plus: true,
    });
  });
});
