/* Ler só o que mudou: as partes de cada tabela, o eco da própria gravação e a volta ao app pelos contadores (house_revs). */
/* o Node (sem os tipos dele no projeto): só para achar as funções que a fila manda */
declare const __dirname: string;
const { readFileSync, readdirSync, statSync } = jest.requireActual('fs') as {
  readFileSync: (p: string, e: 'utf8') => string;
  readdirSync: (p: string) => string[];
  statSync: (p: string) => { isDirectory: () => boolean };
};
const join = (...ps: string[]) => ps.join('/');

import { ehEco, mesmoValor, partesDe, partesQueMudaram, RPC_TABELAS, SEM_CONTADOR, TABELA_PARTES, tabelasDaOp, TODAS_AS_PARTES } from '../src/dados/regras/leitura';

jest.mock('../src/dados/supabase', () => ({ supabase: {}, solto: {} }));
const { PARTES, LISTA_DA_TABELA } = jest.requireActual('../src/dados/partes') as typeof import('../src/dados/partes');

describe('partes', () => {
  test('toda parte que uma tabela cita existe na leitura (e toda parte da leitura tem tabela)', () => {
    const lidas = new Set([...Object.keys(PARTES), 'perfil']);
    expect(TODAS_AS_PARTES.filter(p => !lidas.has(p))).toEqual([]);
    expect([...lidas].filter(p => !TODAS_AS_PARTES.includes(p))).toEqual([]);
  });

  test('uma tabela relê só as partes dela', () => {
    expect(partesDe(['shopping_items'])).toEqual(['compras']);
    expect(partesDe(['completions']).sort()).toEqual(['conclusoes', 'perfil']);
    expect(partesDe([])).toEqual([]);
  });

  test('tabela desconhecida ou função que a leitura não conhece: relê tudo', () => {
    expect(partesDe(['tabela_nova'])).toHaveLength(TODAS_AS_PARTES.length);
    expect(partesDe(tabelasDaOp({ rpc: 'funcao_nova' }))).toHaveLength(TODAS_AS_PARTES.length);
  });

  test('preferência da pessoa só relê o perfil; aviso que não muda a tela não relê nada', () => {
    expect(partesDe(tabelasDaOp({ rpc: 'set_tela' }))).toEqual(['perfil']);
    expect(partesDe(tabelasDaOp({ rpc: 'feedback_seen' }))).toEqual([]);
    expect(partesDe(tabelasDaOp({ t: 'notes' }))).toEqual(['notas']);
  });

  test('toda função que a fila manda está em RPC_TABELAS (sem ela, cada envio relê a casa inteira)', () => {
    const arquivos: string[] = [];
    const andar = (d: string) =>
      readdirSync(d).forEach(n => {
        const p = join(d, n);
        if (statSync(p).isDirectory()) andar(p);
        else if (/\.tsx?$/.test(n)) arquivos.push(p);
      });
    andar(join(__dirname, '../src'));
    const usadas = new Set<string>();
    for (const a of arquivos) for (const m of readFileSync(a, 'utf8').matchAll(/chamarFuncao\(\s*'([a-z_]+)'/g)) usadas.add(m[1]);
    expect(usadas.size).toBeGreaterThan(10);
    expect([...usadas].filter(f => !(f in RPC_TABELAS))).toEqual([]);
  });

  test('toda tabela com lista na tela tem partes', () => {
    expect(Object.keys(LISTA_DA_TABELA).filter(t => !TABELA_PARTES[t])).toEqual([]);
  });
});

describe('eco da própria gravação', () => {
  const tarefas = [{ id: 't1', title: 'Lixo', points: 10, due_date: '2026-10-31', created_at: '2026-10-30T10:00:00+00:00' }];

  test('a linha chega igual à da tela: é eco (número e carimbo em outro formato contam igual)', () => {
    const ev = { eventType: 'UPDATE', new: { id: 't1', title: 'Lixo', points: '10', due_date: '2026-10-31', created_at: '2026-10-30T10:00:00Z', updated_at: 'x', coluna_que_a_tela_nao_guarda: 1 } };
    expect(ehEco(tarefas, ev)).toBe(true);
  });

  test('outra pessoa mudou algo: não é eco', () => {
    expect(ehEco(tarefas, { eventType: 'UPDATE', new: { id: 't1', title: 'Lixo reciclável' } })).toBe(false);
    expect(ehEco(tarefas, { eventType: 'INSERT', new: { id: 't2', title: 'Louça' } })).toBe(false);
    expect(ehEco(tarefas, { eventType: 'DELETE', old: { id: 't1' } })).toBe(false);
  });

  test('apagada aqui: o aviso de apagar é eco', () => {
    expect(ehEco(tarefas, { eventType: 'DELETE', old: { id: 't9' } })).toBe(true);
  });

  test('sem a lista da tabela, nunca é eco', () => {
    expect(ehEco(null, { eventType: 'UPDATE', new: { id: 't1' } })).toBe(false);
  });

  test('mesmoValor', () => {
    expect(mesmoValor(12.5, '12.50')).toBe(true);
    expect(mesmoValor(null, undefined)).toBe(true);
    expect(mesmoValor({ a: 1 }, { a: 1 })).toBe(true);
    expect(mesmoValor('a', 'b')).toBe(false);
    expect(mesmoValor(0, null)).toBe(false);
  });
});

describe('volta ao app pelos contadores', () => {
  test('relê o que mudou, o perfil e as tabelas sem contador', () => {
    const ps = partesQueMudaram({ tasks: 5, bills: 2 }, { tasks: 4, bills: 2 })!;
    expect(ps).toContain('tarefas');
    expect(ps).toContain('perfil');
    expect(ps).not.toContain('contas');
    expect(ps).not.toContain('compras');
    for (const t of SEM_CONTADOR) TABELA_PARTES[t].forEach(p => expect(ps).toContain(p));
  });

  test('sem base ou sem contadores: tudo (null)', () => {
    expect(partesQueMudaram(null, { tasks: 1 })).toBeNull();
    expect(partesQueMudaram({ tasks: 1 }, null)).toBeNull();
    expect(partesQueMudaram({}, { tasks: 1 })).toBeNull();
  });
});
