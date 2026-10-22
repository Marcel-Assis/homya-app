/* Baixar meus dados: a casa aberta, o perfil e o que é seu; o "Só eu" de outra pessoa não entra. */
import { meusDados } from '../src/dados/regras/exportar';

const base = {
  versao: '1', email: 'gus@exemplo.com', eu: 'u1', casaId: 'c1',
  casas: [{ id: 'c1', name: 'Casa', member_count: 2 }],
  membros: [{ user_id: 'u1', display_name: 'Gus' }, { user_id: 'u2', display_name: 'Marcel' }],
  tarefas: [{ id: 't1', title: 'Lixo', due_date: '2026-10-22', private: false, created_by: 'u2' }, { id: 't2', title: 'Remédio', due_date: '2026-10-22', private: true, created_by: 'u2' }],
  conclusoes: [], compras: [], idas: [], itensIdas: [], contas: [],
  gastos: [{ id: 'g1', user_id: 'u1', title: 'Padaria', amount: 10, category: null, day: '2026-10-22', private: true, bill_id: null }],
  habitos: [], entradas: [],
} as unknown as Parameters<typeof meusDados>[0];

test('o arquivo tem a conta, a casa e o que é seu', () => {
  const d = meusDados(base, new Date('2026-10-22T12:00:00Z'));
  expect(d.conta).toEqual({ email: 'gus@exemplo.com', apelido: 'Gus', avatar: null });
  expect(d.casas).toEqual([{ nome: 'Casa', pessoas: 2, ativa: true }]);
  expect(d.tarefas.map(t => t.title)).toEqual(['Lixo']);
  expect(d.gastos.map(g => g.title)).toEqual(['Padaria']);
});
