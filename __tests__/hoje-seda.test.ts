/* O Hoje na Homya Seda (Gus, 04/12/2026, DEC-M-020, prints v13): só o dia. Regras sem tela de src/dados/regras/hojeSeda.ts. */
import { cartaoSeuDia, categoriaDoItem,
  corDoTipo, colunaDaHora, ordemDaAgenda, resumoDaFrase, segmentos, sugestoesDoHoje } from '../src/dados/regras/hojeSeda';
import type { ItemHoje } from '../src/dados/regras/hoje';

const tarefa = (titulo: string, hora: string | null, estado: 'atrasado' | 'hoje' | 'normal' = 'hoje', due = '2026-12-03') =>
  ({ tipo: 'tarefa', id: titulo, titulo, detalhe: [], estado, hora, t: { id: titulo, due_date: due, assigned_to: 'eu', private: titulo === 'Resolver CIN' } }) as unknown as ItemHoje;
const conta = (titulo: string, valor: number | null, estado: 'atrasado' | 'hoje' = 'hoje', est = false) =>
  ({ tipo: 'conta', id: titulo, titulo, detalhe: [], estado, hora: null, valor, est, simples: true, mes: '2026-12-01', c: { id: titulo, private: false } }) as unknown as ItemHoje;

test('a coluna da hora: "08h", "19h30", "TODO dia" sem hora e o dia de quando venceu', () => {
  expect(colunaDaHora('08:00:00')).toEqual({ semana: '', dia: '08h' });
  expect(colunaDaHora('19:30')).toEqual({ semana: '', dia: '19h30' });
  expect(colunaDaHora(null)).toEqual({ semana: 'SEM\nHORA', dia: '' });
  expect(colunaDaHora(null, '2026-12-01')).toEqual({ semana: 'TER', dia: '1' });
});

test('a agenda: o que venceu primeiro, depois o que passou, o sem hora no lugar do agora e o que vem', () => {
  const L = [tarefa('Lixo', '20:00'), tarefa('Plantas', '08:00'), tarefa('Luz', null), tarefa('Antiga', null, 'atrasado')];
  expect(ordemDaAgenda(L, 18 * 60).map(i => i.titulo)).toEqual(['Antiga', 'Plantas', 'Luz', 'Lixo']);
  expect(ordemDaAgenda(L, 6 * 60).map(i => i.titulo)).toEqual(['Antiga', 'Luz', 'Plantas', 'Lixo']);
});

test('a barra em segmentos: um por coisa até 8, proporcional depois', () => {
  expect(segmentos(2, 5)).toEqual([true, true, false, false, false]);
  expect(segmentos(0, 0)).toEqual([]);
  expect(segmentos(10, 20)).toHaveLength(8);
  expect(segmentos(10, 20).filter(Boolean)).toHaveLength(4);
});

test('o cartão Seu dia: só a contagem do dia e a conta para as sugestões', () => {
  const c = cartaoSeuDia([tarefa('Tirar o lixo', '20:00'), conta('Luz', 218)], 2, 7);
  expect(c).toMatchObject({ rotulo: '2 de 7 feitas', conta: 'Luz' });
  expect(cartaoSeuDia([tarefa('Resolver CIN', null)], 0, 1)).toMatchObject({ rotulo: '0 de 1 feita', conta: null });
  expect(cartaoSeuDia([], 0, 0)).toMatchObject({ rotulo: 'Nada para hoje', conta: null });
  expect(cartaoSeuDia([], 3, 3).rotulo).toBe('Tudo feito');
});

test('a frase do dia: o que venceu, o próximo, o mercado, e uma frase calma sem nada', () => {
  expect(resumoDaFrase({ itens: [tarefa('Tirar o lixo', '20:00')], feitas: 1, total: 2, agoraMin: 18 * 60 })).toBe('A próxima é tirar o lixo, às 20h.');
  expect(resumoDaFrase({ itens: [tarefa('A', null, 'atrasado'), tarefa('B', null, 'atrasado')], feitas: 0, total: 2, agoraMin: 0 })).toContain('2 coisas que já venceram');
  expect(resumoDaFrase({ itens: [], feitas: 0, total: 0, agoraMin: 0, mercado: { titulo: 'Mercado amanhã', detalhe: ['7 itens'] } })).toBe('Mercado amanhã: 7 itens.');
  expect(resumoDaFrase({ itens: [], feitas: 3, total: 3, agoraMin: 0, amanha: 2 })).toBe('Tudo feito por hoje. Amanhã tem 2 coisas.');
  expect(resumoDaFrase({ itens: [], feitas: 0, total: 0, agoraMin: 0 })).toBe('Hoje está livre na casa.');
  expect(resumoDaFrase({ itens: [tarefa('X', null)], feitas: 0, total: 1, agoraMin: 0 })).toBe('Falta 1 coisa para fechar o dia.');
});

test('a faixa da categoria e as sugestões do campo da IA', () => {
  /* a conta na cor do tipo dela, a mesma de "Para onde foi" (Gus 06/12/2026); sem tipo ou tipo criado pela pessoa, o cinza */
  expect(categoriaDoItem({ tipo: 'conta', c: { category: 'Moradia' } })).toBe('cat-casa');
  expect(categoriaDoItem({ tipo: 'conta', c: { category: 'Energia' } })).toBe('cat-servicos');
  expect(categoriaDoItem({ tipo: 'conta', c: { category: 'Saúde' } })).toBe('cat-saude');
  expect(categoriaDoItem({ tipo: 'conta' })).toBe('cat-outros');
  expect(corDoTipo('🏠 Casa')).toBe('cat-casa');
  expect(corDoTipo('🍔 Comer fora')).toBe('cat-lazer');
  expect(corDoTipo('Mercado')).toBe('cat-compras');
  expect(corDoTipo('Carro')).toBe('cat-transporte');
  expect(corDoTipo('Viagem dos sonhos')).toBe('cat-outros');
  expect(categoriaDoItem({ tipo: 'carro' })).toBe('cat-transporte');
  expect(categoriaDoItem({ tipo: 'tarefa' })).toBe('cat-limpeza');
  expect(categoriaDoItem({ tipo: 'compromisso' })).toBe('cat-servicos');
  const s = sugestoesDoHoje({ conta: 'Luz', mercado: true });
  expect(s).toContain('A luz subiu nos últimos meses?');
  expect(s).toContain('O que dá para jantar com o que tem em casa?');
  /* convites, nunca o que a tela já mostra (Gus 28/12/2026) */
  expect(s).not.toContain('O que falta hoje?');
  expect(new Set(s).size).toBe(s.length);
});

test('as frases do Hoje seguem o que já existe (Gus 10/12/2026)', () => {
  expect(sugestoesDoHoje({ lixo: true })).toContain('Monta o rodízio do lixo da semana');
  expect(sugestoesDoHoje({})).not.toContain('Divide a faxina de hoje entre a casa');
  expect(sugestoesDoHoje({ faxinaHoje: true })).toContain('Divide a faxina de hoje entre a casa');
});
