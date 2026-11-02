/* Excluir com o que está ligado (curadoria 31/10): o que sai junto com a meta, o que fica e por quê, a frase das metas que
   perdem um item, e a espera da fila quando o servidor está ocupado. */
import { contaDaMeta, fraseDasMetas, itensDaMeta, progressoDaMeta, metasDoItem, saiuDasMetas, type Fontes, type Parte } from '../src/dados/regras/metas';
import type { Habito } from '../src/dados/regras/habitos/base';
import type { Objetivo } from '../src/dados/regras/guardar';
import type { Conta, Tarefa } from '../src/dados/regras/hoje';
import { esperaDaFila } from '../src/dados/fila-regras';

const hab = (o: Partial<Habito>) =>
  ({ id: 'h', kind: 'run', title: 'Correr', status: 'active', private: true, created_by: 'eu', created_at: '2026-09-01T10:00:00Z', cfg: null, ...o }) as Habito;
const meta = (id: string, title: string, partes: Parte[]) => hab({ id, kind: 'meta', title, cfg: { partes } });
const vazio: Fontes = { habitos: [], entradas: [], conclusoes: [], tarefas: [], objetivos: [], lancamentos: [], pagamentos: [], contas: [] };

describe('itensDaMeta', () => {
  const correr = hab({ id: 'h1', title: 'Correr' });
  const ler = hab({ id: 'h2', title: 'Ler', created_by: 'ana' });
  const viagem = { id: 'o1', title: 'Viagem', created_by: 'eu' } as Objetivo;
  const tarefa = { id: 't1', title: 'Marcar o médico', status: 'open', created_by: 'eu' } as Tarefa;
  const feita = { id: 't2', title: 'Comprar tênis', status: 'done', created_by: 'eu' } as Tarefa;
  const conta = { id: 'c1', title: 'Inscrição', active: true, created_by: 'eu' } as Conta;
  const f: Fontes = { ...vazio, habitos: [correr, ler], objetivos: [viagem], tarefas: [tarefa, feita], contas: [conta] };
  const m = meta('m1', 'Maratona', [
    { k: 'habito', id: 'h1', t: '' },
    { k: 'habito', id: 'h2', t: '' },
    { k: 'objetivo', id: 'o1', t: '' },
    { k: 'tarefa', id: 't1', t: '' },
    { k: 'tarefa', id: 't2', t: '' },
    { k: 'conta', id: 'c1', t: '' },
    { k: 'marco', id: 'x', t: 'Correr 21 km' },
    { k: 'dinheiro', id: 'saiu', t: '' },
    { k: 'habito', id: 'sumiu', t: '' },
  ] as Parte[]);
  const outra = meta('m2', 'Viajar', [{ k: 'objetivo', id: 'o1', t: '' }] as Parte[]);

  test('lista os itens que ainda existem, sem marco, Dinheiro nem a tarefa já feita', () => {
    const r = itensDaMeta(m, [m, outra], f, 'eu');
    expect(r.map(x => x.id)).toEqual(['h1', 'h2', 'o1', 't1', 'c1']);
    expect(r.map(x => x.onde)).toEqual(['Pessoal', 'Pessoal', 'Dinheiro', 'Tarefas', 'Dinheiro']);
  });
  test('o que outra pessoa criou e o que outra meta usa ficam, dizendo por quê', () => {
    const r = itensDaMeta(m, [m, outra], f, 'eu');
    expect(r.filter(x => x.sai).map(x => x.id)).toEqual(['h1', 't1', 'c1']);
    expect(r.find(x => x.id === 'h2')?.porque).toBe('outra pessoa criou');
    expect(r.find(x => x.id === 'o1')?.porque).toBe('também está em Viajar');
  });
  test('meta só com marcos não tem o que perguntar', () => {
    expect(itensDaMeta(meta('m3', 'X', [{ k: 'marco', id: 'a', t: 'A' }] as Parte[]), [], f, 'eu')).toEqual([]);
  });
  test('as metas do item e o aviso', () => {
    expect(metasDoItem('o1', [m, outra]).map(x => x.id)).toEqual(['m1', 'm2']);
    expect(fraseDasMetas([m])).toBe('Ele sai da meta Maratona, que segue com o resto.');
    expect(fraseDasMetas([m, outra])).toBe('Ele sai das metas Maratona e Viajar, que seguem com o resto.');
    expect(saiuDasMetas('t1', [m, outra, correr])).toBe(' · saiu da meta Maratona');
    expect(saiuDasMetas('nada', [m])).toBe('');
    expect(saiuDasMetas('t1', [{ ...m, status: 'done' }])).toBe('');
  });
});

describe('esperaDaFila', () => {
  test('dobra a cada falha seguida e para em 5 min', () => {
    expect(esperaDaFila(1, 503, 0.5)).toBe(15000);
    expect(esperaDaFila(2, 503, 0.5)).toBe(30000);
    expect(esperaDaFila(3, 0, 0.5)).toBe(60000);
    expect(esperaDaFila(20, 500, 0.5)).toBe(300000);
  });
  test('429 começa em 1 min, e cada aparelho espera um pouco diferente', () => {
    expect(esperaDaFila(1, 429, 0.5)).toBe(60000);
    expect(esperaDaFila(1, 503, 0)).toBe(12000);
    expect(esperaDaFila(1, 503, 1)).toBe(18000);
  });
});

describe('contaDaMeta', () => {
  test('com passos, a soma da conta bate com o % da meta', () => {
    const viagem = { id: 'o1', title: 'Viagem', created_by: 'eu', kind: 'save', target: 1000, bill_id: null } as unknown as Objetivo;
    const f: Fontes = { ...vazio, objetivos: [viagem], lancamentos: [{ id: 'l', goal_id: 'o1', user_id: 'eu', amount: 500, on_day: '2026-10-01' } as never] };
    const m = hab({
      id: 'm',
      kind: 'meta',
      title: 'Viajar',
      cfg: {
        passos: [{ id: 'a', t: 'Juntar' }, { id: 'b', t: 'Ir' }, { id: 'c', t: 'Voltar', feito: '2026-10-01' }],
        partes: [
          { k: 'objetivo', id: 'o1', t: '', passo: 'a' },
          { k: 'marco', id: 'x', t: 'Marcar o hotel', passo: 'a', feito: '2026-10-02' },
          { k: 'marco', id: 'y', t: 'Embarcar', passo: 'b', feito: null },
        ],
      },
    });
    const C = contaDaMeta(m, f, '2026-10-31');
    const soma = C.linhas.reduce((s, x) => s + x.contrib, 0);
    expect(soma).toBeCloseTo(C.pct, 6);
    expect(C.pct).toBeCloseTo(progressoDaMeta(m, f, '2026-10-31').pct, 6);
    expect(C.linhas.map(x => x.titulo)).toEqual(['Viagem', 'Marcar o hotel', 'Embarcar', 'Voltar']);
  });
});
