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

/* o lado pessoal que o Homya só da casa não mostra (DEC-M-228) vai no arquivo, para levar ao Nivo; o "Só eu" de outra pessoa não */
test('o arquivo leva as suas anotações, listas, objetivos e carros', () => {
  const d = meusDados({
    ...base,
    notas: [{ body: 'Senha do wifi', private: true, created_by: 'u1' }, { body: 'Do Marcel', private: true, created_by: 'u2' }],
    outros: [{ list: 'Presentes', title: 'Livro', private: true, created_by: 'u1' }],
    objetivos: [{ title: 'Cartão', kind: 'debt', target: 3000, private: true, created_by: 'u1' }],
    carros: [{ name: 'Gol', kind: 'car', private: true, created_by: 'u1' }],
    abastecimentos: [{ on_day: '2026-10-01', amount: 200, created_by: 'u1' }],
  } as unknown as Parameters<typeof meusDados>[0]);
  expect(d.anotacoes.map(n => n.body)).toEqual(['Senha do wifi']);
  expect(d.outras_listas.map(o => o.title)).toEqual(['Livro']);
  expect(d.objetivos.map(o => o.title)).toEqual(['Cartão']);
  expect(d.carros.map(c => c.name)).toEqual(['Gol']);
  expect(d.abastecimentos).toHaveLength(1);
});
