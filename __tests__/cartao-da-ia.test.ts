/* O cartão de sugestão da IA logo abaixo do cartão principal de cada tela (EST-31, Gus 10/12/2026): os casos por regra, o mais urgente primeiro, o "Agora não"
   de 30 dias e o Grátis (quantos pedidos restam; sem nenhum, o convite do Plus com o que perde). */
import { balaoDescansa, cartaoDaTela, casosDaTela, descansarVaga, esconder, textoDoGratis, usarIdeia, vagaDaLinha, casosDoBloco, type EntradaDoCartao } from '../src/dados/regras/cartaoDaIA';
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
const textoDe = (tela: Parameters<typeof casosDaTela>[0], d: Partial<EntradaDoCartao>, prefixo: string) => casosDaTela(tela, { ...vazio, ...d }, 'eu', HOJE, false, 10).find(c => c.id.startsWith(prefixo))?.fato ?? '';

describe('Hoje', () => {
  it('a tarefa que sempre atrasa vira revezamento; atrasadas e dia lotado reorganizam', () => {
    const atrasou = [1, 2, 3].map(n => feita({ on_time: false, completed_at: `2026-12-0${n}T10:00:00Z` }));
    const atrasadas = [1, 2, 3].map(n => t({ id: `a${n}`, recurrence_days: null, due_date: `2026-12-0${n}` }));
    const r = casosDaTela('hoje', { ...vazio, membros, tarefas: [t({}), ...atrasadas], conclusoes: atrasou }, 'eu', HOJE, false, 10);
    expect(r.map(c => c.id)).toEqual(['h-atrasa-t', 'h-atrasadas']);
    expect(r[0].fato).toBe('Lavar a louça atrasou 3 vezes este mês.');
    // revezando já, não sugere de novo
    expect(ids('hoje', { membros, tarefas: [t({ opts: { r: ['eu', 'ele'] } })], conclusoes: atrasou })).toEqual([]);
    expect(ids('hoje', { tarefas: Array.from({ length: 8 }, (_, i) => t({ id: `d${i}`, recurrence_days: i ? null : 1 })) })).toEqual(['h-lotado', 'h-bom-dia-2026-12-10']);
    expect(ids('hoje', {})).toEqual(['h-rotina']);
  });
});

describe('Casa', () => {
  it('divisão desigual, sem dono, quem ainda não tem tarefa, a parada e sem rotina', () => {
    const semana = [...Array(6)].map((_, i) => feita({ user_id: i ? 'ele' : 'eu' }));
    const tarefas = [t({ id: 'a' }), t({ id: 'b' }), t({ id: 'c', assigned_to: 'eu', due_date: '2026-11-20' })];
    const r = casosDaTela('casa', { ...vazio, membros, tarefas, conclusoes: semana }, 'eu', HOJE, false, 10);
    expect(r.map(c => c.id)).toEqual(['c-desigual', 'c-sem-dono', 'c-parada-c', 'c-resumo-2026-12-01-2']);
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
    // sem dieta e com idas ao mercado, o cardápio da semana entra por último (urgência baixa)
    expect(r.map(c => c.id)).toEqual(['co-semana-cafe-leite', 'co-preco-cafe', 'co-vazia', 'co-cardapio']);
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
  it('a ideia usada sai por 30 dias e o balão da tela descansa até amanhã (DEC-M-118)', () => {
    const usada = usarIdeia({}, 'f-divida', 'financas', HOJE);
    expect(cartaoDaTela(casos, usada, HOJE)?.id).toBe('f-sem-contas');
    expect(balaoDescansa(usada, 'financas', HOJE)).toBe(true);
    expect(balaoDescansa(usada, 'hoje', HOJE)).toBe(false);
    expect(balaoDescansa(usada, 'financas', '2026-12-11')).toBe(false);
  });
  it('na linha em pergunta, o lugar (tela e bloco) descansa até amanhã depois de tocar ou fechar (Gus 21/12/2026)', () => {
    const vaga = vagaDaLinha('financas', 'financas-dividas');
    expect(vaga).toBe('financas-financas-dividas');
    expect(vagaDaLinha('financas')).toBe('financas-topo');
    expect(vagaDaLinha('hoje', undefined, true)).toBe('hoje-todos');
    const usada = usarIdeia({}, 'f-divida', vaga, HOJE);
    expect(balaoDescansa(usada, vaga, HOJE)).toBe(true);
    expect(balaoDescansa(usada, vagaDaLinha('financas'), HOJE)).toBe(false);
    expect(balaoDescansa(usada, vaga, '2026-12-11')).toBe(false);
    const resumo = descansarVaga({ velho: '2026-01-01' }, 'hoje-todos', HOJE);
    expect(resumo).toEqual({ 'usada-hoje-todos': '2026-12-11' });
  });
  it('cada linha da Mya mostra as ideias do seu bloco; a de cima, as outras (DEC-M-140)', () => {
    const comRenda = casosDaTela('financas', { ...vazio, dividas: [{ titulo: 'Cartão', resta: 2300 }] }, 'eu', HOJE, false, 10);
    expect(casosDoBloco(comRenda, 'financas', 'financas-dividas').map(c => c.id)).toEqual(['f-divida']);
    expect(casosDoBloco(comRenda, 'financas').some(c => c.id === 'f-divida' || c.id === 'f-sem-contas')).toBe(false);
    expect(comRenda.every(c => c.pergunta.endsWith('?'))).toBe(true);
  });
  it('no Grátis, quantos restam; sem nenhum, o convite do Plus com a perda', () => {
    // IA só no Plus (DEC-M-062): Grátis sem pedidos, o convite sem falar de pedidos gastos
    expect(textoDoGratis(casos[0], 0, 0).frase).toBe('Faltam R$ 2.300 para quitar Cartão. Com o Plus, a Mya mostra quanto adiantar por mês para acabar antes, sem apertar o mês.');
    expect(textoDoGratis(casos[0], 2, 3)).toMatchObject({ pilula: 'restam 2 grátis', botao: 'Ver como adiantar', plus: false });
    expect(textoDoGratis(casos[0], 0, 3)).toEqual({
      pilula: 'Plus',
      frase: 'Faltam R$ 2.300 para quitar Cartão. Com o Plus, a Mya mostra quanto adiantar por mês para acabar antes, sem apertar o mês. Seus 3 pedidos grátis já foram.',
      botao: 'Ver o que o Plus faz',
      plus: true,
    });
  });
});

/* os casos novos (Gus 10/12/2026: "as dicas precisam abranger todos os tipos de dados e nuances e situações de cada seção") */
describe('casos de cada seção, pelo que a casa tem', () => {
  const conta = (o: Record<string, unknown>) => ({ id: 'c1', title: 'Luz', amount: 100, due_day: 12, recurring: true, month: null, active: true, variable: false, private: false, installments: null, start_month: '2026-01-01', assigned_to: null, currency: null, split: null, yearly: false, created_at: '2026-01-01', ...o }) as never;
  it('Hoje: contas da semana vêm antes; compromisso cedo, aniversário e carro', () => {
    const contas = [conta({ id: 'a', due_day: 12 }), conta({ id: 'b', title: 'Água', due_day: 15 })];
    const compromissos = [
      { id: 'm', title: 'Médico', on_day: '2026-12-11', at_time: '08:00', end_day: null, private: false, created_by: 'eu', yearly: false },
      { id: 'n', title: 'Aniversário da Ana', on_day: '1990-12-14', at_time: null, end_day: null, private: false, created_by: 'eu', yearly: true },
    ];
    const itensCarro = [{ title: 'Troca de óleo', active: true, every_months: 6, hist: [{ d: '2026-06-01' }] }];
    const r = ids('hoje', { contas, compromissos, itensCarro, tarefas: [t({})] }, 18);
    expect(r).toEqual(['h-contas-semana-2026-12-01', 'h-cedo-m', 'h-aniversario-n-2026', 'h-carro-troca de oleo-2026-12']);
  });
  it('Finanças: atrasadas, limite quase no fim, aperto do mês e assinaturas', () => {
    const contas = [conta({ id: 'a', due_day: 2, amount: 3000 }), conta({ id: 'b', title: 'Netflix', due_day: 5, amount: 40 }), conta({ id: 'c', title: 'Spotify', due_day: 25 }), conta({ id: 'd', title: 'Disney', due_day: 26 })];
    const gastos = [{ title: 'Restaurante', day: '2026-12-05', bill_id: null, user_id: 'eu', amount: 280, category: 'Comer fora' }];
    const r = ids('financas', { contas, gastos, limites: { 'Comer fora': 300 }, mes: { renda: 2000, sobra: -1200, tipos: { 'Comer fora': 280 } } });
    expect(r).toEqual(['f-atrasadas-2026-12-01', 'f-aperto-2026-12-01', 'f-limite-comer fora-2026-12-01', 'f-assinaturas']);
    // sem renda contada, pede a renda; com folga e sem reserva, sugere guardar
    expect(ids('financas', { contas: contas.slice(2), mes: { renda: 0, sobra: 0, tipos: {} } })).toContain('f-sem-renda');
    expect(ids('financas', { contas: [conta({ due_day: 28 })], mes: { renda: 5000, sobra: 1800, tipos: {} }, guardando: 0 })).toContain('f-reserva');
    // a reserva usa o menor entre este mês e o próximo (teste de 10/12: o aluguel que começa em janeiro já conta)
    expect(ids('financas', { mes: { renda: 1500, sobra: 1500, sobraMensal: 200, tipos: {} }, guardando: 0 })).not.toContain('f-reserva');
    expect(textoDe('financas', { mes: { renda: 1500, sobra: 1500, sobraMensal: 785, tipos: {} }, guardando: 0 }, 'f-reserva')).toContain('R$ 785');
    // outro mês aberto em Finanças: a ideia fala daquele mês, sem reserva nem limite
    expect(ids('financas', { mes: { renda: 1500, sobra: 785, tipos: {}, nome: 'janeiro' }, guardando: 0 })).not.toContain('f-reserva');
    expect(textoDe('financas', { mes: { renda: 1000, sobra: -715, tipos: {}, nome: 'janeiro de 2027' } }, 'f-aperto')).toMatch(/^Janeiro de 2027 fecha/);
    expect(casosDaTela('financas', { ...vazio, mes: { renda: 1000, sobra: -715, tipos: {}, nome: 'janeiro de 2027' } }, 'eu', HOJE, false, 10).find(c => c.id.startsWith('f-aperto'))?.pedido).toMatch(/^Em janeiro de 2027/);
    // o limite usa o total do tipo como Finanças (o mercado entra): 950 de 1000
    expect(ids('financas', { limites: { Mercado: 1000 }, mes: { renda: 5000, sobra: 100, tipos: { Mercado: 950 } } })).toContain('f-limite-mercado-2026-12-01');
  });
  it('Compras: verba quase no fim, carrinho esquecido e dia do mercado', () => {
    const idas = [1, 2, 3].map(n => ({ id: `i${n}`, purchased_on: `2026-12-0${n}`, store: n === 1 ? 'Extra' : 'Dia', total: 300, item_count: 1, priced_count: 1, created_by: 'eu' }));
    const compras = [1, 2, 3].map(n => ({ id: `k${n}`, title: `Item ${n}`, quantity: null, checked: true, checked_at: '2026-12-08T10:00:00Z' }));
    const r = ids('compras', { idas, compras, itensIdas: [{ id: 'x', purchase_id: 'i1', title: 'Arroz', quantity: null, price: 20 }], mercado: { verba: 1000, dia: null }, habitos: [{ id: 'd', title: 'Dieta', kind: 'diet', status: 'active', created_by: 'eu', created_at: '2026-01-01' }] });
    expect(r).toEqual(['co-verba-2026-12-01', 'co-carrinho-2026-12-10', 'co-lojas', 'co-dia', 'co-mes-2026-12-01']);
  });
  it('Casa: carga desigual, cômodo sem limpeza e faxina sem passos', () => {
    const minhas = [1, 2, 3, 4].map(n => t({ id: `m${n}`, title: n === 1 ? 'Faxina geral' : `Tarefa ${n}`, assigned_to: 'eu', due_date: '2026-12-12', opts: { c: 'cozinha' } }));
    const r = ids('casa', { membros, tarefas: minhas, comodos: [{ id: 'cozinha', n: 'Cozinha' }, { id: 'banheiro', n: 'Banheiro' }] });
    expect(r).toEqual(['c-carga', 'c-sem-tarefa-ele', 'c-comodo-banheiro', 'c-passos-m1']);
  });
  it('Casa: com uma limpeza só, a Mya oferece os outros cômodos de uma vez (Gus 21/12/2026: "só veio a cozinha")', () => {
    const cozinha = [t({ id: 'k1', title: 'Limpar a cozinha', due_date: '2026-12-12', recurrence_days: 7, opts: { c: 'cozinha' } })];
    const comodos = [{ id: 'cozinha', n: 'Cozinha' }, { id: 'sala', n: 'Sala' }, { id: 'banheiro', n: 'Banheiro' }, { id: 'quartos', n: 'Quartos' }];
    const c = casosDaTela('casa', { ...vazio, membros, tarefas: cozinha, comodos }, 'eu', HOJE, false, 10).find(x => x.id === 'c-comodos');
    expect(c?.fato).toBe('Sala, Banheiro e Quartos não têm limpeza fixa.');
    expect(c?.pedido).toContain('Sala, Banheiro, Quartos');
    expect(casosDoBloco(casosDaTela('casa', { ...vazio, membros, tarefas: cozinha, comodos }, 'eu', HOJE, false, 10), 'casa', 'casa-comodos').map(x => x.id)).toContain('c-comodos');
  });
  it('Pessoal: treino e dieta sem plano, semana cheia e aniversários', () => {
    const habitos = [
      { id: 'g', title: 'Academia', kind: 'gym', status: 'active', created_by: 'eu', created_at: '2026-12-09T00:00:00Z', cfg: {} },
      { id: 'd', title: 'Dieta', kind: 'diet', status: 'active', created_by: 'eu', created_at: '2026-12-09T00:00:00Z', cfg: { meals: [] } },
    ];
    const compromissos = [11, 12, 13, 14].map(n => ({ id: `c${n}`, title: 'x', on_day: `2026-12-${n}`, at_time: null, end_day: null, private: true, created_by: 'eu', yearly: false }));
    expect(ids('pessoal', { habitos, compromissos })).toEqual(['p-semana-2026-12-10', 'p-treino-g', 'p-dieta-d', 'p-aniversarios']);
  });
});

/* o leque maior do balão da Mya (Gus 11/12/2026): ideias do dia a dia, sempre depois do que pede atenção */
describe('o leque do balão da Mya', () => {
  const hoje = '2026-12-10';
  const vazio = { tarefas: [], conclusoes: [], contas: [], pagamentos: [], membros: [], compras: [], frequentes: [], idas: [], itensIdas: [], gastos: [], habitos: [], entradas: [], dividas: [], guardarAtrasado: [] };
  const tarefa = (id: string, due_date: string) => ({ id, household_id: 'c', title: id, due_date, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, created_by: 'eu' });
  it('Hoje: de noite, a ordem de amanhã; de manhã, o resumo do dia', () => {
    const tarefas = ['a', 'b', 'c'].map(x => tarefa(x, '2026-12-11'));
    expect(casosDaTela('hoje', { ...vazio, tarefas } as never, 'eu', hoje, true, 20).map(c => c.id)).toContain('h-amanha-2026-12-11');
    const doDia = ['a', 'b'].map(x => tarefa(x, hoje));
    expect(casosDaTela('hoje', { ...vazio, tarefas: doDia } as never, 'eu', hoje, true, 9).map(c => c.id)).toContain('h-bom-dia-2026-12-10');
  });
  it('Compras: o que está acabando e fora da lista vem antes das ideias do dia a dia', () => {
    const frequentes = [{ id: 'f', title: 'Café', quantity: null, uses: 5, stock: 1 }];
    const compras = ['Arroz', 'Feijão', 'Leite', 'Ovos', 'Pão'].map((title, k) => ({ id: String(k), title, quantity: null, checked: false }));
    const ids = casosDaTela('compras', { ...vazio, frequentes, compras } as never, 'eu', hoje, true, 10).map(c => c.id);
    expect(ids.indexOf('co-acabando-cafe')).toBeLessThan(ids.indexOf('co-receitas-2026-12-01'));
  });
  it('Finanças: sem limites e com gastos, sugere limites', () => {
    const gastos = Array.from({ length: 10 }, (_, k) => ({ title: 'Padaria', day: '2026-12-0' + ((k % 9) + 1), bill_id: null, user_id: 'eu', amount: 10 }));
    expect(casosDaTela('financas', { ...vazio, gastos, limites: {} } as never, 'eu', hoje, true, 10).map(c => c.id)).toEqual(expect.arrayContaining(['f-sem-limites', 'f-resumo-2026-12-01']));
  });
});
