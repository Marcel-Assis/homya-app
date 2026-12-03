/* Homya 2 — os blocos do conector MCP (supabase/functions/homya-mcp/blocos.ts): entrada validada, linha com as colunas reais, texto de resposta. */
import {
  FERRAMENTAS, NOMES, compromissoNoDia, contaValeNoMes, escolherCasa, hojeNoFuso, lerCompras, lerDia, lerId, lerMes, lerNovaTarefa, lerNovoCompromisso,
  linhaCompra, linhaCompromisso, linhaNota, linhaTarefa, normalizar, textoDasContas, textoDoDia,
} from '../supabase/functions/homya-mcp/blocos';
import { compromissoHoje, contaNoMes } from '../src/dados/regras/hoje';

const CASA = '11111111-1111-4111-8111-111111111111', EU = '22222222-2222-4222-8222-222222222222';
const HOJE = '2026-12-03';

describe('catálogo de blocos', () => {
  test('nomes únicos, esquema de objeto e sem campo extra', () => {
    expect(NOMES.size).toBe(FERRAMENTAS.length);
    for (const f of FERRAMENTAS) {
      expect(f.name).toMatch(/^[a-z_]{2,40}$/); // o mesmo formato que o h2_registro aceita
      expect(f.inputSchema.type).toBe('object');
      expect(f.inputSchema.additionalProperties).toBe(false);
      expect(typeof f.annotations.readOnlyHint).toBe('boolean');
    }
  });

  test('diretórios das IAs: título e as três anotações explícitas em todo bloco', () => {
    // OpenAI pede readOnlyHint, destructiveHint e openWorldHint como booleanos; a Anthropic pede título e a anotação que se aplica
    for (const f of FERRAMENTAS) {
      expect(f.name.length).toBeLessThanOrEqual(64);
      expect(f.title.trim().length).toBeGreaterThan(0);
      expect(f.description.trim().length).toBeGreaterThan(0);
      expect(Object.keys(f.annotations).sort()).toEqual(['destructiveHint', 'openWorldHint', 'readOnlyHint']);
      expect(f.annotations.openWorldHint).toBe(false); // só a conta da pessoa no Homya, nada aberto
      if (f.annotations.readOnlyHint) expect(f.annotations.destructiveHint).toBe(false);
    }
    // nenhum bloco apaga, sobrescreve nem mexe em dinheiro: só leem ou acrescentam
    expect(FERRAMENTAS.filter(f => f.annotations.destructiveHint).map(f => f.name)).toEqual([]);
    expect(FERRAMENTAS.filter(f => f.annotations.readOnlyHint).map(f => f.name).sort()).toEqual(['ver_casas', 'ver_contas', 'ver_dia']);
  });
  test('ler é só leitura; nenhum bloco apaga', () => {
    expect(FERRAMENTAS.filter(f => f.annotations.readOnlyHint).map(f => f.name).sort()).toEqual(['ver_casas', 'ver_contas', 'ver_dia']);
    expect(FERRAMENTAS.some(f => f.annotations.destructiveHint === true)).toBe(false);
  });
});

describe('criar tarefa', () => {
  test('padrão: hoje e só minha, sem responsável', () => {
    const t = lerNovaTarefa({ titulo: '  Regar as plantas ' }, HOJE);
    expect(t).toEqual({ titulo: 'Regar as plantas', dia: HOJE, hora: null, repetir: null, soMinha: true });
    if ('erro' in t) throw new Error();
    expect(linhaTarefa(t, CASA, EU)).toEqual({
      household_id: CASA, title: 'Regar as plantas', due_date: HOJE, due_time: null, recurrence_days: null, private: true, assigned_to: null, points: 10, created_by: EU,
    });
  });
  test('para a casa, com hora e repetição', () => {
    const t = lerNovaTarefa({ titulo: 'Lixo', dia: '2026-12-04', hora: '20:00', repetir_a_cada_dias: 2, so_minha: false }, HOJE);
    expect(t).toMatchObject({ dia: '2026-12-04', hora: '20:00', repetir: 2, soMinha: false });
  });
  test('recusa o que o banco recusaria', () => {
    expect(lerNovaTarefa({ titulo: '' }, HOJE)).toHaveProperty('erro');
    expect(lerNovaTarefa({ titulo: 'x'.repeat(81) }, HOJE)).toHaveProperty('erro');
    expect(lerNovaTarefa({ titulo: 'a', dia: '03/12/2026' }, HOJE)).toHaveProperty('erro');
    expect(lerNovaTarefa({ titulo: 'a', dia: '2026-02-30x' }, HOJE)).toHaveProperty('erro');
    expect(lerNovaTarefa({ titulo: 'a', hora: '24:00' }, HOJE)).toHaveProperty('erro');
    expect(lerNovaTarefa({ titulo: 'a', repetir_a_cada_dias: 0 }, HOJE)).toHaveProperty('erro');
    expect(lerNovaTarefa({ titulo: 'a', repetir_a_cada_dias: 91 }, HOJE)).toHaveProperty('erro');
    expect(lerNovaTarefa({ titulo: 'a', repetir_a_cada_dias: 1.5 }, HOJE)).toHaveProperty('erro');
  });
});

describe('criar compromisso', () => {
  test('monta a linha de events', () => {
    const c = lerNovoCompromisso({ titulo: 'Dentista', dia: '2026-12-10', hora: '14:00', hora_fim: '15:30', local: 'Centro' });
    if ('erro' in c) throw new Error(c.erro);
    expect(linhaCompromisso(c, CASA, EU)).toEqual({
      household_id: CASA, title: 'Dentista', on_day: '2026-12-10', at_time: '14:00', end_time: '15:30', place: 'Centro', private: true, created_by: EU,
    });
  });
  test('fim sem início, ou antes do início, recusa', () => {
    expect(lerNovoCompromisso({ titulo: 'a', dia: HOJE, hora_fim: '10:00' })).toHaveProperty('erro');
    expect(lerNovoCompromisso({ titulo: 'a', dia: HOJE, hora: '10:00', hora_fim: '09:00' })).toHaveProperty('erro');
    expect(lerNovoCompromisso({ titulo: 'a' })).toHaveProperty('erro');
  });
});

describe('lista de compras', () => {
  test('não repete o que já está (sem acento e maiúscula) nem dentro do mesmo pedido', () => {
    const r = lerCompras({ itens: [{ nome: 'Café' }, { nome: 'arroz', quantidade: '5 kg' }, { nome: 'CAFE ' }, { nome: 'Pão' }] }, ['Pao']);
    expect(r).toEqual({ novos: [{ nome: 'Café', quantidade: null }, { nome: 'arroz', quantidade: '5 kg' }], repetidos: ['CAFE', 'Pão'] });
    expect(linhaCompra({ nome: 'Café', quantidade: null }, CASA, EU)).toEqual({ household_id: CASA, title: 'Café', quantity: null, added_by: EU, checked: false, checked_at: null, price: null });
  });
  test('limites', () => {
    expect(lerCompras({ itens: [] }, [])).toHaveProperty('erro');
    expect(lerCompras({ itens: Array.from({ length: 21 }, (_, i) => ({ nome: 'i' + i })) }, [])).toHaveProperty('erro');
    expect(lerCompras({ itens: [{ nome: '' }] }, [])).toHaveProperty('erro');
  });
  test('normalizar', () => expect(normalizar('  Açúcar   Mascavo ')).toBe('acucar mascavo'));
});

describe('entradas simples', () => {
  test('id, dia e mês', () => {
    expect(lerId('ABCDEF01-2345-4678-9abc-def012345678')).toBe('abcdef01-2345-4678-9abc-def012345678');
    expect(lerId("1; drop table tasks")).toBeNull();
    expect(lerDia(undefined, HOJE)).toBe(HOJE);
    expect(lerDia('amanhã', HOJE)).toBeNull();
    expect(lerMes(undefined, HOJE)).toBe('2026-12-01');
    expect(lerMes('2027-01', HOJE)).toBe('2027-01-01');
    expect(lerMes('2027-13', HOJE)).toBeNull();
  });
  test('anotação é sempre só da pessoa', () => expect(linhaNota('ideia', CASA, EU)).toEqual({ household_id: CASA, body: 'ideia', private: true, created_by: EU }));
  test('hoje no fuso da casa', () => {
    const quaseMeiaNoite = new Date('2026-12-04T02:30:00Z'); // 23:30 em São Paulo
    expect(hojeNoFuso('America/Sao_Paulo', quaseMeiaNoite)).toBe('2026-12-03');
    expect(hojeNoFuso(null, quaseMeiaNoite)).toBe('2026-12-03');
    expect(hojeNoFuso('Fuso/Inexistente', quaseMeiaNoite)).toBe('2026-12-03');
  });
});

describe('respostas', () => {
  test('o dia separa atrasadas, mostra ids e compromissos em ordem', () => {
    const t = textoDoDia(
      HOJE,
      [
        { id: 't1', title: 'Pagar luz', due_date: '2026-12-01', due_time: null, private: false, recurrence_days: null },
        { id: 't2', title: 'Remédio', due_date: HOJE, due_time: '20:00:00', private: true, recurrence_days: 1 },
      ],
      [
        { id: 'e2', title: 'Academia', on_day: HOJE, at_time: '18:00:00', end_time: null, place: null },
        { id: 'e1', title: 'Reunião', on_day: HOJE, at_time: '09:00:00', end_time: '10:00:00', place: 'Escritório' },
      ],
      [{ title: 'Leite', quantity: '2' }],
    );
    expect(t).toContain('Tarefas do dia:\n- 20:00 Remédio (repete a cada 1 d) [só minha] · id t2');
    expect(t).toContain('Atrasadas:\n- Pagar luz (desde 01/12) · id t1');
    expect(t.indexOf('Reunião')).toBeLessThan(t.indexOf('Academia'));
    expect(t).toContain('09:00–10:00 Reunião (Escritório)');
    expect(t).toContain('Lista de compras (1): Leite (2)');
  });
  test('dia vazio', () => expect(textoDoDia(HOJE, [], [], [])).toBe('Dia 03/12\n\nTarefas do dia: nenhuma.\n\nCompromissos: nenhum.\n\nLista de compras: vazia.'));
  test('contas: pagas e a pagar, valor pago vence o previsto', () => {
    const t = textoDasContas(
      '2026-12-01',
      [
        { id: 'b2', title: 'Internet', amount: 120, due_day: 15, variable: false, currency: 'BRL' },
        { id: 'b1', title: 'Luz', amount: 200, due_day: 5, variable: true, currency: null },
      ],
      [{ bill_id: 'b1', amount: 187.4, paid: true }],
    );
    expect(t).toBe('Contas de 12/2026 (1 a pagar):\n- dia 05: Luz, R$ 187,40, paga\n- dia 15: Internet, R$ 120,00, a pagar');
    expect(textoDasContas('2026-12-01', [], [])).toBe('Nenhuma conta cadastrada para 12/2026.');
  });
});

describe('qual casa', () => {
  const um = [{ id: 'a1', name: 'Casa do Marcel' }], dois = [...um, { id: 'b2', name: 'Casa da Praia' }];
  test('uma casa só: não precisa dizer', () => expect(escolherCasa(um, undefined)).toEqual(um[0]));
  test('duas casas: nunca adivinha', () => {
    expect(escolherCasa(dois, undefined)).toHaveProperty('erro');
    expect(escolherCasa(dois, 'casa da praia')).toEqual(dois[1]);
    expect(escolherCasa(dois, 'Casa')).toHaveProperty('erro');
  });
  test('sem casa', () => expect(escolherCasa([], undefined)).toHaveProperty('erro'));
  test('todo bloco que mexe numa casa aceita "casa"', () => {
    for (const f of FERRAMENTAS.filter(x => x.name !== 'ver_casas')) expect((f.inputSchema.properties as Record<string, unknown>).casa).toBeDefined();
  });
});

describe('as mesmas regras do app', () => {
  test('compromisso no dia = compromissoHoje', () => {
    const casos = [
      { on_day: '2026-12-03' }, { on_day: '2026-12-01', end_day: '2026-12-05' }, { on_day: '2026-12-04', end_day: '2026-12-06' },
      { on_day: '1990-12-03', yearly: true }, { on_day: '2027-12-03', yearly: true }, { on_day: '1990-12-04', yearly: true }, { on_day: '2026-11-30', end_day: null },
    ];
    for (const e of casos) for (const dia of ['2026-12-03', '2026-12-05', '2026-12-06'])
      expect([dia, e, compromissoNoDia(e, dia)]).toEqual([dia, e, compromissoHoje({ id: 'x', title: 'x', ...e } as never, dia)]);
  });
  test('conta no mês = contaNoMes', () => {
    const base = { id: 'b', title: 'x', amount: 10, due_day: 5, created_at: '2026-06-15T12:00:00Z' };
    const casos = [
      { recurring: true, active: true }, { recurring: true, active: false }, { recurring: true, active: true, start_month: '2027-01-01' },
      { recurring: true, active: true, yearly: true, start_month: '2026-03-01' }, { recurring: true, active: true, yearly: true, start_month: '2025-12-01' },
      { recurring: true, active: true, installments: 3, start_month: '2026-10-01' }, { recurring: true, active: true, installments: 6, start_month: '2026-10-01' },
      { recurring: false, month: '2026-12-01', active: true }, { recurring: false, month: '2026-11-01', active: true },
    ];
    for (const pgs of [[], [{ bill_id: 'b', month: '2026-12-01', amount: 10, paid: true }]])
      for (const c of casos) {
        const conta = { ...base, ...c };
        expect([c, pgs.length, contaValeNoMes(conta, '2026-12-01', pgs)]).toEqual([c, pgs.length, contaNoMes(conta as never, '2026-12-01', pgs as never)]);
      }
  });
});
