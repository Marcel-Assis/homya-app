/* O Hoje na Homya Seda (Gus, 04/12/2026, DEC-M-020, prints v13): só o dia. Regras sem tela de src/dados/regras/hojeSeda.ts. */
import { cartaoHojeNaCasa, categoriaDoItem, colunaDaHora, ordemDaAgenda, resumoDaFrase, segmentos, sugestoesDoHoje } from '../src/dados/regras/hojeSeda';
import type { ItemHoje } from '../src/dados/regras/hoje';

const tarefa = (titulo: string, hora: string | null, estado: 'atrasado' | 'hoje' | 'normal' = 'hoje', due = '2026-12-03') =>
  ({ tipo: 'tarefa', id: titulo, titulo, detalhe: [], estado, hora, t: { id: titulo, due_date: due, assigned_to: 'eu' } }) as unknown as ItemHoje;
const conta = (titulo: string, valor: number | null, estado: 'atrasado' | 'hoje' = 'hoje', est = false) =>
  ({ tipo: 'conta', id: titulo, titulo, detalhe: [], estado, hora: null, valor, est, simples: true, mes: '2026-12-01', c: { id: titulo } }) as unknown as ItemHoje;

test('a coluna da hora: "08h", "19h30", "TODO dia" sem hora e o dia de quando venceu', () => {
  expect(colunaDaHora('08:00:00')).toEqual({ semana: '', dia: '08h' });
  expect(colunaDaHora('19:30')).toEqual({ semana: '', dia: '19h30' });
  expect(colunaDaHora(null)).toEqual({ semana: 'TODO', dia: 'dia' });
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

test('o cartão Hoje na casa: a conta de hoje com a pílula, a sua vez e a contagem', () => {
  const c = cartaoHojeNaCasa([conta('Luz', 218), tarefa('Tirar o lixo', '20:00')], 2, 5);
  expect(c.rotulo).toBe('2 de 5 feitas');
  expect(c.conta).toMatchObject({ titulo: 'Luz', valor: 'R$ 218', pilula: 'vence hoje', tom: 'alerta' });
  expect(c.suaVez?.titulo).toBe('Tirar o lixo');
  const atrasada = cartaoHojeNaCasa([conta('Água', 80.5, 'atrasado', true)], 0, 1);
  expect(atrasada.conta).toMatchObject({ valor: '~R$ 80,50', pilula: 'atrasada', tom: 'erro' });
  const usd = { ...(conta('Spotify', 10) as object), moeda: 'USD' } as unknown as ItemHoje;
  expect(cartaoHojeNaCasa([usd], 0, 1).conta?.valor).toBe('US$ 10');
  expect(cartaoHojeNaCasa([], 0, 0)).toMatchObject({ rotulo: 'Nada para hoje', conta: null, suaVez: null });
  expect(cartaoHojeNaCasa([], 3, 3).rotulo).toBe('Tudo feito');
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
  expect(categoriaDoItem({ tipo: 'conta' })).toBe('cat-casa');
  expect(categoriaDoItem({ tipo: 'tarefa' })).toBe('cat-limpeza');
  expect(categoriaDoItem({ tipo: 'compromisso' })).toBe('cat-servicos');
  const s = sugestoesDoHoje({ conta: 'Luz', mercado: true });
  expect(s).toContain('Como está a conta de luz?');
  expect(s).toContain('O que falta no mercado?');
  expect(new Set(s).size).toBe(s.length);
});
