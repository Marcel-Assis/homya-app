/* Homya 2 — os blocos do conector MCP (supabase/functions/homya-mcp/blocos.ts): entrada validada, linha com as colunas reais, texto de resposta. */
import {
  FERRAMENTAS, NOMES, compromissoNoDia, contaValeNoMes, escolherCasa, hojeNoFuso, lerCompras, lerDia, lerId, lerMes, lerNovaTarefa, lerNovoCompromisso,
  linhaCompra, linhaCompromisso, linhaNota, linhaTarefa, normalizar, textoDasContas, textoDoDia,
} from '../supabase/functions/homya-mcp/blocos';
import { compromissoHoje, contaNoMes } from '../src/dados/regras/hoje';
import {
  blocosDaRotina, ehHabitoDoApp, estruturaDasContas, estruturaDoDia, estruturaDoPeriodo, extraNoMes, lerApagar, lerBusca, lerEdicaoAnotacao,
  lerEdicaoCompromisso, lerEdicaoTarefa, lerPeriodo, lerTirar, rendaNoMes, somarDias, textoDoPeriodo, tipoDoDiaDaRotina,
  diaNoFuso, meiaNoiteNoFuso, totaisPorMoeda, feitoDaMeta,
  lerLembrar, textoDaMemoria,
} from '../supabase/functions/homya-mcp/blocos';
import { ehHabito } from '../src/dados/regras/habitos/base';
import { cfgDe, linhaDoDia, tipoDoDia, hmDe } from '../src/dados/regras/rotina';

const CASA = '11111111-1111-4111-8111-111111111111', EU = '22222222-2222-4222-8222-222222222222';
const HOJE = '2026-12-03';
const LEITURAS = ['buscar', 'ver_anotacoes', 'ver_carro', 'ver_casas', 'ver_contas', 'ver_dia', 'ver_divisao', 'ver_filmes', 'ver_gastos', 'ver_habitos', 'ver_memoria', 'ver_metas', 'ver_mural', 'ver_outras_listas', 'ver_perfil', 'ver_periodo', 'ver_pets', 'ver_plano', 'ver_precos',
  'ver_receitas', 'ver_remedios', 'ver_renda', 'ver_rotina', 'ver_tarefas', 'ver_treino_e_dieta'];
const DESTRUTIVOS = ['acertar', 'apagar_abastecimento', 'apagar_acerto', 'apagar_anotacao', 'apagar_compra', 'apagar_compromisso', 'apagar_conta', 'apagar_do_mural', 'apagar_entrada', 'apagar_filme', 'apagar_gasto', 'apagar_habito',
  'apagar_pet', 'apagar_receita', 'apagar_registro', 'apagar_remedio', 'apagar_tarefa', 'desmarcar_conta', 'editar_anotacao', 'editar_compromisso', 'editar_conta', 'editar_entrada', 'editar_gasto', 'editar_habito', 'editar_tarefa', 'esquecer', 'montar_escala', 'mudar_dia_da_rotina', 'mudar_item_compra', 'mudar_plano', 'mudar_renda', 'pagar_conta', 'parar_remedio', 'pausar_dias', 'pausar_habito', 'reabrir_tarefa', 'tirar_da_lista', 'tirar_da_outra_lista'];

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
    // rodada 2 (Gus, 03/12): editar e apagar são destrutivos; nenhum bloco mexe em dinheiro
    expect(FERRAMENTAS.filter(f => f.annotations.destructiveHint).map(f => f.name).sort()).toEqual(DESTRUTIVOS);
    expect(FERRAMENTAS.filter(f => f.annotations.readOnlyHint).map(f => f.name).sort()).toEqual(LEITURAS);
  });
  test('ler é só leitura; quem apaga ou sobrescreve é destrutivo e pede confirmado=true', () => {
    expect(FERRAMENTAS.filter(f => f.annotations.readOnlyHint).map(f => f.name).sort()).toEqual(LEITURAS);
    for (const f of FERRAMENTAS.filter(x => x.annotations.destructiveHint)) {
      expect(f.inputSchema.required).toContain('confirmado');
      expect((f.inputSchema.properties as Record<string, { const?: unknown }>).confirmado.const).toBe(true);
    }
  });
  test('toda leitura diz o formato da resposta estruturada (outputSchema)', () => {
    for (const f of FERRAMENTAS.filter(x => x.annotations.readOnlyHint)) {
      expect(f.outputSchema?.type).toBe('object');
      expect(Array.isArray(f.outputSchema?.required)).toBe(true);
    }
    for (const f of FERRAMENTAS.filter(x => !x.annotations.readOnlyHint)) expect(f.outputSchema).toBeUndefined();
  });
});

describe('criar tarefa', () => {
  test('padrão: hoje e só minha, sem responsável', () => {
    const t = lerNovaTarefa({ titulo: '  Regar as plantas ' }, HOJE);
    expect(t).toEqual({ titulo: 'Regar as plantas', dia: HOJE, hora: null, repetir: null, soMinha: true, quem: null, revezar: null, comodo: null, passos: null });
    if ('erro' in t) throw new Error();
    expect(linhaTarefa(t, CASA, EU)).toEqual({
      household_id: CASA, title: 'Regar as plantas', due_date: HOJE, due_time: null, recurrence_days: null, private: true, assigned_to: null, opts: null, points: 10, created_by: EU,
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
      household_id: CASA, title: 'Dentista', on_day: '2026-12-10', at_time: '14:00', end_time: '15:30', place: 'Centro', private: true, yearly: false, created_by: EU,
    });
  });
  test('aniversário repete todo ano (teste de 10/12/2026: a IA dizia que o Homya não repetia)', () => {
    const c = lerNovoCompromisso({ titulo: 'Aniversário do Carlos', dia: '2026-12-18', todo_ano: true });
    if ('erro' in c) throw new Error(c.erro);
    expect(linhaCompromisso(c, CASA, EU)).toMatchObject({ on_day: '2026-12-18', yearly: true });
    expect(compromissoNoDia({ on_day: '2026-12-18', yearly: true }, '2027-12-18')).toBe(true);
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
  test('anotação é sempre da casa (DEC-M-228: no Homya tudo é compartilhado)', () => expect(linhaNota('ideia', CASA, EU)).toEqual({ household_id: CASA, body: 'ideia', private: false, created_by: EU }));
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

/* ---------- rodada 2 (Gus, 03/12): leituras, editar e apagar, hábitos, metas, rotina e renda ---------- */

const ID = '33333333-3333-4333-8333-333333333333';

describe('período', () => {
  test('padrão: 7 dias a partir de hoje; até 31; ordem', () => {
    expect(lerPeriodo({}, HOJE, { de: HOJE, dias: 7 })).toEqual({ de: HOJE, ate: '2026-12-09' });
    expect(lerPeriodo({ de: '2026-12-01', ate: '2026-12-31' }, HOJE, { de: HOJE, dias: 7 })).toEqual({ de: '2026-12-01', ate: '2026-12-31' });
    expect(lerPeriodo({ de: '2026-12-01', ate: '2027-01-01' }, HOJE, { de: HOJE, dias: 7 })).toHaveProperty('erro');
    expect(lerPeriodo({ de: '2026-12-05', ate: '2026-12-01' }, HOJE, { de: HOJE, dias: 7 })).toHaveProperty('erro');
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01');
  });
  test('dia a dia, com o compromisso anual e o de vários dias', () => {
    const p = estruturaDoPeriodo('2026-12-24', '2026-12-26', [
      { id: ID, title: 'Antiga', due_date: '2026-12-20', due_time: null, private: true, recurrence_days: null },
      { id: ID, title: 'Ceia', due_date: '2026-12-24', due_time: '20:00:00', private: false, recurrence_days: null, assigned_to: EU },
    ], [
      { id: ID, title: 'Viagem', on_day: '2026-12-23', end_day: '2026-12-25', at_time: null, end_time: null, place: null },
      { id: ID, title: 'Aniversário', on_day: '1990-12-26', yearly: true, at_time: null, end_time: null, place: null },
    ], { eu: EU, nomes: new Map() });
    expect(p.atrasadas).toBe(1);
    expect(p.dias.map(d => [d.dia, d.tarefas.map(t => t.titulo), d.compromissos.map(c => c.titulo)])).toEqual([
      ['2026-12-24', ['Ceia'], ['Viagem']], ['2026-12-25', [], ['Viagem']], ['2026-12-26', [], ['Aniversário']],
    ]);
    expect(p.dias[0].tarefas[0]).toMatchObject({ hora: '20:00', responsavel: 'você', so_minha: false });
    expect(textoDoPeriodo(p)).toContain('24/12:');
  });
});

describe('busca', () => {
  test('tira os curingas e o que quebra o filtro', () => {
    expect(lerBusca(undefined)).toBeNull();
    expect(lerBusca('café, (pão)%')).toBe('café pão');
    expect(lerBusca('a')).toHaveProperty('erro');
  });
});

describe('editar e apagar', () => {
  test('sem confirmado=true não faz nada', () => {
    expect(lerEdicaoTarefa({ tarefa_id: ID, titulo: 'x' })).toHaveProperty('erro');
    expect(lerApagar({ tarefa_id: ID }, 'tarefa_id')).toHaveProperty('erro');
    expect(lerApagar({ tarefa_id: ID, confirmado: 'sim' }, 'tarefa_id')).toHaveProperty('erro');
    expect(lerApagar({ tarefa_id: ID, confirmado: true }, 'tarefa_id')).toBe(ID);
  });
  test('tarefa: só os campos que vieram; "" tira a hora; 0 para de repetir', () => {
    expect(lerEdicaoTarefa({ tarefa_id: ID, confirmado: true, hora: '', repetir_a_cada_dias: 0, so_minha: false })).toEqual({
      id: ID, mudar: { due_time: null, recurrence_days: null, private: false }, resumo: ['sem hora', 'não repete', 'a casa vê'],
    });
    expect(lerEdicaoTarefa({ tarefa_id: ID, confirmado: true })).toHaveProperty('erro');
    expect(lerEdicaoTarefa({ tarefa_id: ID, confirmado: true, dia: '2026-13-01' })).toHaveProperty('erro');
  });
  test('compromisso: a hora de fim confere com a de início que fica', () => {
    const antes = { at_time: '10:00:00', end_time: '11:00:00' };
    expect(lerEdicaoCompromisso({ compromisso_id: ID, confirmado: true, hora_fim: '09:00' }, antes)).toHaveProperty('erro');
    expect(lerEdicaoCompromisso({ compromisso_id: ID, confirmado: true, hora: '08:00' }, antes)).toMatchObject({ mudar: { at_time: '08:00' } });
    expect(lerEdicaoCompromisso({ compromisso_id: ID, confirmado: true, hora: '' }, antes)).toMatchObject({ mudar: { at_time: null, end_time: null } });
    expect(lerEdicaoCompromisso({ compromisso_id: ID, confirmado: true, local: '' }, antes)).toMatchObject({ mudar: { place: null } });
  });
  test('anotação', () => {
    expect(lerEdicaoAnotacao({ anotacao_id: ID, confirmado: true, fixada: true, texto: 'novo' })).toMatchObject({ mudar: { body: 'novo', pinned: true } });
    expect(lerEdicaoAnotacao({ anotacao_id: ID, confirmado: true, texto: '' })).toHaveProperty('erro');
  });
  test('tirar da lista pelo nome, sem acento e maiúscula', () => {
    const lista = [{ id: 'a', title: 'Açúcar' }, { id: 'b', title: 'Pão' }];
    expect(lerTirar({ itens: ['acucar', 'leite'], confirmado: true }, lista)).toEqual({ ids: ['a'], tirados: ['Açúcar'], faltou: ['leite'] });
    expect(lerTirar({ itens: ['acucar'] }, lista)).toHaveProperty('erro');
  });
});

describe('respostas estruturadas', () => {
  test('o dia e as contas no formato do outputSchema', () => {
    const d = estruturaDoDia(HOJE, [{ id: ID, title: 'A', due_date: '2026-12-01', due_time: null, private: true, recurrence_days: 7 }], [], [{ title: 'Pão', quantity: null }]);
    expect(d).toEqual({
      dia: HOJE, tarefas: [], compromissos: [], compras: [{ nome: 'Pão', quantidade: null }],
      atrasadas: [{ id: ID, titulo: 'A', dia: '2026-12-01', hora: null, repete_a_cada_dias: 7, so_minha: true, responsavel: 'você' }],
    });
    const c = estruturaDasContas('2026-12-01', [{ id: 'x', title: 'Luz', amount: 100, due_day: 15, variable: true, currency: null }], [{ bill_id: 'x', amount: 120, paid: true }]);
    expect(c).toEqual({ mes: '2026-12', contas: [{ id: 'x', titulo: 'Luz', vence_dia: 15, valor: 120, moeda: null, varia: true, paga: true, deixada: false, quem_paga: null }], a_pagar: 0 });
  });
});

describe('hábitos, metas, rotina e renda: as mesmas regras do app', () => {
  test('hábito = ehHabito do app', () => {
    for (const kind of ['habit', 'water', 'gym', 'save', 'debt', 'steps', 'meta', 'rotina']) expect(ehHabitoDoApp({ kind })).toBe(ehHabito({ kind }));
  });
  test('renda do mês: o valor daquele mês vence o de costume; extra que repete vale desde o mês dela', () => {
    expect(rendaNoMes({ amount: 3000, months: { '2026-12-01': 3500 } }, '2026-12-01')).toBe(3500);
    expect(rendaNoMes({ amount: 3000, months: null }, '2026-12-01')).toBe(3000);
    expect(rendaNoMes(null, '2026-12-01')).toBeNull();
    expect(extraNoMes({ recurring: true, month: '2026-10-01' }, '2026-12-01')).toBe(true);
    expect(extraNoMes({ recurring: false, month: '2026-10-01' }, '2026-12-01')).toBe(false);
  });
  test('rotina: tipo e blocos iguais ao tipoDoDia e linhaDoDia do app', () => {
    const cfg = {
      tipos: [
        { id: 't', nome: 'Trabalho', icone: 'trabalho', blocos: [
          { id: 'a', t: 'Acordar', papel: 'acordar' as const, h: '06:00' }, { id: 'j', t: 'Turno', papel: 'turno' as const, h: '07:00', dur: 720 },
          { id: 'n', t: 'Antes de dormir', papel: 'antes' as const, antes: 30, minimo: 'Escovar os dentes', itens: [{ id: 'i', t: 'Remédio' }] },
          { id: 'd', t: 'Dormir', papel: 'dormir' as const, h: '00:30' }, { id: 'x', t: 'Jantar', h: '20:00' },
        ] },
        { id: 'f', nome: 'Folga', icone: 'folga', blocos: [{ id: 'a2', t: 'Acordar', papel: 'acordar' as const, h: '09:00' }] },
      ],
      escalas: [{ desde: '2026-12-01', nome: '12x36', ciclo: ['t', 'f'] }],
      trocas: { '2026-12-05': 'livre', '2026-12-07': 'dificil' },
    };
    const app = cfgDe({ cfg });
    for (const dia of ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-07']) {
      const meu = tipoDoDiaDaRotina(cfg, dia), dele = tipoDoDia(app, dia);
      expect(meu?.nome ?? null).toBe(dele?.nome ?? null);
      expect(blocosDaRotina(meu).map(b => [b.inicio, b.fim, b.titulo, b.itens])).toEqual(
        linhaDoDia(dele).map(b => [hmDe(b.s), hmDe(b.e), b.t, (b.itens ?? []).map(x => x.t)]),
      );
    }
  });
});

describe('revisão do lote C2: fuso, metas com conta ligada e moedas', () => {
  test('as tarefas feitas usam a meia-noite do fuso da casa', () => {
    expect(meiaNoiteNoFuso('2026-12-03', 'America/Sao_Paulo')).toBe('2026-12-03T03:00:00.000Z');
    expect(meiaNoiteNoFuso('2026-12-03', 'UTC')).toBe('2026-12-03T00:00:00.000Z');
    expect(meiaNoiteNoFuso('2026-07-01', 'Europe/Lisbon')).toBe('2026-06-30T23:00:00.000Z');
    expect(diaNoFuso('2026-12-04T01:00:00Z', 'America/Sao_Paulo')).toBe('2026-12-03');
  });
  test('guardar e quitar somam os pagamentos feitos da conta ligada, como o app', () => {
    const lancs = [{ goal_id: 'g', amount: 100 }];
    const pgs = [
      { bill_id: 'b', amount: 50, paid: true },
      { bill_id: 'b', amount: 50, paid: false },
      { bill_id: 'x', amount: 999, paid: true },
    ];
    expect(feitoDaMeta({ id: 'g', kind: 'debt', bill_id: 'b', start_value: 10 }, lancs, pgs)).toBe(150);
    expect(feitoDaMeta({ id: 'g', kind: 'save', bill_id: null }, lancs, pgs)).toBe(100);
    expect(feitoDaMeta({ id: 'g', kind: 'meta', start_value: 10 }, lancs, pgs)).toBe(110);
    expect(feitoDaMeta({ id: 'g', kind: 'steps' }, lancs, pgs)).toBeNull();
  });
  test('renda em moedas diferentes não vira um total só', () => {
    expect(totaisPorMoeda(3000, null, [{ valor: 100, moeda: 'USD' }, { valor: 200, moeda: 'BRL' }])).toEqual({ BRL: 3200, USD: 100 });
    expect(totaisPorMoeda(null, null, [])).toEqual({});
  });
});

/* rodada 3: o dinheiro da casa (Gus, 04/12/2026) */
import {
  GASTO_TIPOS as GASTO_TIPOS_IA, estruturaDosGastos, lerEdicaoConta, lerNovaConta, lerNovoGasto, lerPagar, lerQuem, linhaConta, linhaGasto,
  textoDosGastos, tipoDaConta as tipoDaContaIa, tipoDoGasto as tipoDoGastoIa,
} from '../supabase/functions/homya-mcp/blocos';
import { GASTO_TIPOS, tipoDoGasto } from '../src/dados/regras/dinheiro';
import { tipoDaConta } from '../src/dados/regras/plano';

describe('dinheiro da casa pela IA', () => {
  const OUTRA = '33333333-3333-4333-8333-333333333333';
  const MORADORES = [{ user_id: EU, nome: 'Gus' }, { user_id: OUTRA, nome: 'Ana Souza' }];

  test('os tipos de gasto e de conta são os mesmos do app', () => {
    expect(GASTO_TIPOS_IA.map(([t, re]) => [t, re.source, re.flags])).toEqual(GASTO_TIPOS.map(([t, re]) => [t, re.source, re.flags]));
    for (const t of ['iFood', 'Uber pra casa', 'farmácia', 'ração', 'qualquer coisa', 'mercado livre']) expect(tipoDoGastoIa(t)).toBe(tipoDoGasto(t));
    for (const t of ['Luz', 'Aluguel', 'Netflix', 'Fatura Nubank', 'Academia', 'Água']) expect(tipoDaContaIa(t)).toBe(tipoDaConta(t));
  });

  test('quem paga: pelo nome (sem acento, primeiro nome) ou "eu"', () => {
    expect(lerQuem('ana', MORADORES, EU)).toBe(OUTRA);
    expect(lerQuem('Ana Souza', MORADORES, EU)).toBe(OUTRA);
    expect(lerQuem('eu', MORADORES, EU)).toBe(EU);
    expect(lerQuem('', MORADORES, EU)).toBeNull();
    expect(lerQuem('Zé', MORADORES, EU)).toHaveProperty('erro');
  });

  test('conta nova: todo mês por padrão, só minha, com a linha do salvarConta do app', () => {
    const n = lerNovaConta({ titulo: 'Luz', dia_vencimento: 10, valor: 180.456, varia: true }, HOJE, MORADORES, EU);
    if ('erro' in n) throw new Error(n.erro);
    expect(linhaConta(n, CASA, EU)).toEqual({
      household_id: CASA, title: 'Luz', private: true, amount: 180.46, variable: true, due_day: 10, recurring: true, month: null,
      installments: null, start_month: '2026-12-01', assigned_to: null, category: 'Energia', currency: null, active: true, created_by: EU,
    });
    const casa = lerNovaConta({ titulo: 'IPTU', dia_vencimento: 5, repete: 'uma_vez', mes: '2027-02', so_minha: false, quem_paga: 'Ana' }, HOJE, MORADORES, EU);
    if ('erro' in casa) throw new Error(casa.erro);
    expect(linhaConta(casa, CASA, EU)).toMatchObject({ private: false, recurring: false, month: '2027-02-01', start_month: null, assigned_to: OUTRA, amount: null });
    expect(lerNovaConta({ titulo: 'X', dia_vencimento: 10, quem_paga: 'Ana' }, HOJE, MORADORES, EU)).toHaveProperty('erro');
    expect(lerNovaConta({ titulo: 'X', dia_vencimento: 32 }, HOJE, MORADORES, EU)).toHaveProperty('erro');
    expect(lerNovaConta({ titulo: 'X', dia_vencimento: 5, valor: -3 }, HOJE, MORADORES, EU)).toHaveProperty('erro');
  });

  test('pagar e mudar conta pedem confirmado; quem paga não vale na conta só minha', () => {
    expect(lerPagar({ conta_id: CASA }, HOJE)).toHaveProperty('erro');
    expect(lerPagar({ conta_id: CASA, confirmado: true, valor: 99.999 }, HOJE)).toEqual({ id: CASA, mes: '2026-12-01', valor: 100 });
    expect(lerEdicaoConta({ conta_id: CASA, valor: 50 }, { private: false }, MORADORES, EU)).toHaveProperty('erro');
    expect(lerEdicaoConta({ conta_id: CASA, quem_paga: 'Ana', confirmado: true }, { private: true }, MORADORES, EU)).toHaveProperty('erro');
    expect(lerEdicaoConta({ conta_id: CASA, quem_paga: 'Ana', dia_vencimento: 15, confirmado: true }, { private: false }, MORADORES, EU))
      .toEqual({ id: CASA, mudar: { due_day: 15, assigned_to: OUTRA }, resumo: ['vence dia 15', 'paga: Ana Souza'] });
  });

  test('gasto: o tipo sai do nome, só meu por padrão, linha do anotarGasto', () => {
    const g = lerNovoGasto({ titulo: 'Padaria', valor: 32 }, HOJE);
    if ('erro' in g) throw new Error(g.erro);
    expect(linhaGasto(g, CASA, EU)).toEqual({ household_id: CASA, user_id: EU, title: 'Padaria', amount: 32, category: '🍽️ Comer fora', day: HOJE, private: true, bill_id: null });
    expect(lerNovoGasto({ titulo: 'X', valor: 0 }, HOJE)).toHaveProperty('erro');
    expect(lerNovoGasto({ titulo: 'X', valor: 5, tipo: 'Inventado' }, HOJE)).toHaveProperty('erro');
  });

  test('ver_gastos soma por tipo, o maior primeiro', () => {
    const s = estruturaDosGastos('2026-12-01', [
      { id: 'a', title: 'Uber', amount: 20, category: null, day: '2026-12-02', private: true, user_id: EU },
      { id: 'b', title: 'Mercado', amount: 150.5, category: 'Mercado', day: '2026-12-03', private: false, user_id: 'x' },
      { id: 'c', title: '99', amount: 12.3, category: 'Transporte', day: '2026-12-01', private: true, user_id: EU },
    ], EU);
    expect(s.total).toBe(182.8);
    expect(s.por_tipo).toEqual([{ tipo: 'Mercado', total: 150.5 }, { tipo: 'Transporte', total: 32.3 }]);
    expect(s.gastos[0]).toEqual({ id: 'b', titulo: 'Mercado', valor: 150.5, tipo: 'Mercado', dia: '2026-12-03', da_casa: true, seu: false });
    expect(textoDosGastos(s)).toContain('Gastos de 12/2026');
  });

  test('ver_contas dá o id e quem paga', () => {
    const q = { eu: EU, nomes: new Map([[OUTRA, 'Ana Souza']]) };
    const s = estruturaDasContas('2026-12-01', [
      { id: 'b1', title: 'Aluguel', amount: 2000, due_day: 5, variable: false, currency: null, assigned_to: OUTRA, private: false },
      { id: 'b2', title: 'Celular', amount: 50, due_day: 9, variable: false, currency: null, assigned_to: null, private: true },
    ], [], q);
    expect(s.contas.map(c => [c.id, c.quem_paga])).toEqual([['b1', 'Ana Souza'], ['b2', 'você']]);
  });
});

/* rodada 3b: o plano do mês (Gus, 04/12/2026) */
import {
  PADRAO_PARTE, TIPOS_CONTA as TIPOS_CONTA_IA, TIPOS_DO_LIMITE, estruturaDoPlano, lerMudarPlano, parteDoTipo as parteDoTipoIa, textoDoPlano, voltaDoPlano,
} from '../supabase/functions/homya-mcp/blocos';
import { PADRAO, TIPOS_CONTA, comDivisao, comLimite, comParte, comSemPlano, parteDoTipo } from '../src/dados/regras/plano';

describe('plano do mês pela IA', () => {
  const SEM_VERBA = { market_budget: null, market_budget_period: null };
  const antes = { p: [60, 30, 10], g: { Cartão: 'n' }, l: { Streaming: 80 } };

  test('as listas são as do app', () => {
    expect(TIPOS_CONTA_IA).toEqual(TIPOS_CONTA);
    expect(PADRAO_PARTE).toEqual(PADRAO);
    expect(TIPOS_DO_LIMITE).not.toContain('Guardar');
    expect(TIPOS_DO_LIMITE).not.toContain('Mercado');
    for (const t of ['Cartão', 'Streaming', 'Inventado', 'Mercado']) expect(parteDoTipoIa(antes, t)).toBe(parteDoTipo(antes, t));
  });

  test('grava o mesmo que as janelas do Plano', () => {
    const ok = (a: Record<string, unknown>) => {
      const r = lerMudarPlano({ ...a, confirmado: true }, antes, SEM_VERBA);
      if ('erro' in r) throw new Error(r.erro);
      return r;
    };
    expect(ok({ divisao: { essencial: 50, desejos: 30, guardar: 20 } }).plano).toEqual(comDivisao(antes, [50, 30, 20]));
    expect(ok({ dividir_renda: false }).plano).toEqual(comSemPlano(antes));
    expect(ok({ limite_tipo: 'Streaming', limite_valor: 0 }).plano).toEqual(comLimite(antes, 'Streaming', 0));
    expect(ok({ limite_tipo: '🍽️ Comer fora', limite_valor: 400 }).plano).toEqual(comLimite(antes, '🍽️ Comer fora', 400));
    expect(ok({ parte_tipo: 'Cartão', parte: 'desejos' }).plano).toEqual(comParte(antes, 'Cartão', 'w'));
    expect(ok({ verba_mercado: 1200 })).toEqual({ verba: { market_budget: 1200, market_budget_period: 'month' }, resumo: ['limite do mercado R$ 1.200,00 por mês'] });
    expect(lerMudarPlano({ divisao: { essencial: 50, desejos: 30, guardar: 30 }, confirmado: true }, antes, SEM_VERBA)).toHaveProperty('erro');
    expect(lerMudarPlano({ limite_tipo: 'Mercado', limite_valor: 10, confirmado: true }, antes, SEM_VERBA)).toHaveProperty('erro');
    expect(lerMudarPlano({ dividir_renda: false }, antes, SEM_VERBA)).toHaveProperty('erro'); // sem confirmar
  });

  test('desfazer volta ao que era', () => {
    const verba = { market_budget: 900, market_budget_period: 'week' };
    const pedido = { divisao: { essencial: 50, desejos: 30, guardar: 20 }, limite_tipo: 'Streaming', limite_valor: 0, parte_tipo: 'Cartão', parte: 'desejos', verba_mercado: 0, confirmado: true };
    const volta = voltaDoPlano(pedido, antes, verba)!;
    expect(volta).toEqual({ confirmado: true, divisao: { essencial: 60, desejos: 30, guardar: 10 }, limite_tipo: 'Streaming', limite_valor: 80, parte_tipo: 'Cartão', parte: 'essencial', verba_mercado: 900, verba_periodo: 'semana' });
    // aplicar e desfazer dá o plano de antes
    const ida = lerMudarPlano(pedido, antes, verba);
    if ('erro' in ida) throw new Error(ida.erro);
    const vol = lerMudarPlano(volta, ida.plano!, ida.verba!);
    if ('erro' in vol) throw new Error(vol.erro);
    expect(vol.plano).toEqual({ ...antes, g: { Cartão: 'n' }, l: { Streaming: 80 } });
    expect(vol.verba).toEqual(verba);
    // a casa sem plano volta a ficar sem depois de uma divisão nova
    expect(voltaDoPlano({ divisao: { essencial: 50, desejos: 30, guardar: 20 } }, { ...antes, sem: true }, verba)).toMatchObject({ dividir_renda: false });
  });

  test('ver_plano: limites com o que já saiu, o mais apertado primeiro', () => {
    const s = estruturaDoPlano('2026-12-01', { ...antes, l: { Streaming: 80, '🍽️ Comer fora': 400 } }, { market_budget: 1200, market_budget_period: 'month' }, { Streaming: 95.9, '🍽️ Comer fora': 120 });
    expect(s.divisao).toEqual({ essencial: 60, desejos: 30, guardar: 10 });
    expect(s.limites[0]).toEqual({ tipo: 'Streaming', limite: 80, ja_saiu: 95.9, sobra: -15.9 });
    expect(s.partes_mudadas).toEqual([{ tipo: 'Cartão', parte: 'Essencial' }]);
    expect(textoDoPlano(s)).toContain('passou R$ 15,90');
    expect(textoDoPlano(s)).toContain('Limite do mercado: R$ 1.200,00 por mês');
    expect(estruturaDoPlano('2026-12-01', null, SEM_VERBA, {})).toMatchObject({ dividir_renda: true, divisao: { essencial: 50, desejos: 30, guardar: 20 }, verba_mercado: null });
  });
});

describe('memória de preferências', () => {
  test('lembrar confere categoria, assunto e o que, e apara os espaços', () => {
    expect(lerLembrar({ categoria: 'restricao', assunto: ' carne ', o_que: 'não come  carne vermelha' })).toEqual({ categoria: 'restricao', chave: 'carne', valor: 'não come carne vermelha' });
    expect(lerLembrar({ categoria: 'saude', assunto: 'x', o_que: 'y' })).toHaveProperty('erro');
    expect(lerLembrar({ categoria: 'outro', assunto: '', o_que: 'y' })).toHaveProperty('erro');
    expect(lerLembrar({ categoria: 'outro', assunto: 'x', o_que: 'y'.repeat(281) })).toHaveProperty('erro');
  });
  test('o texto da memória leva o id para esquecer', () => {
    expect(textoDaMemoria([{ id: 'a1', categoria: 'recurso', chave: 'pet', valor: 'tem um gato' }])).toBe('- [a1] pet: tem um gato');
    expect(textoDaMemoria([])).toBe('Nada guardado ainda.');
  });
});

/* retorno de teste 06/12/2026: "divide as tarefas da casa sem dono entre a gente" e a IA dizia que não dava para atribuir */
describe('quem faz e revezar nas tarefas', () => {
  const ANA = '55555555-5555-4555-8555-555555555555', LUI = '33333333-3333-4333-8333-333333333333';
  const MORAM = [{ user_id: EU, nome: 'Gus' }, { user_id: ANA, nome: 'Ana Souza' }, { user_id: LUI, nome: 'Luiners' }];
  test('criar com quem faz vira tarefa da casa com responsável', () => {
    const t = lerNovaTarefa({ titulo: 'Varrer', quem_faz: 'ana' }, HOJE, MORAM, EU);
    if ('erro' in t) throw new Error(t.erro);
    expect(t).toMatchObject({ soMinha: false, quem: ANA, revezar: null });
    expect(linhaTarefa(t, CASA, EU)).toMatchObject({ private: false, assigned_to: ANA, opts: null });
  });
  test('criar revezando: a ordem vai em opts.r e a vez começa pela primeira (ou por quem faz, se está na ordem)', () => {
    const t = lerNovaTarefa({ titulo: 'Lixo', repetir_a_cada_dias: 2, revezar: ['Luiners', 'eu'] }, HOJE, MORAM, EU);
    if ('erro' in t) throw new Error(t.erro);
    expect(linhaTarefa(t, CASA, EU)).toMatchObject({ private: false, assigned_to: LUI, opts: { r: [LUI, EU] } });
    const u = lerNovaTarefa({ titulo: 'Lixo', repetir_a_cada_dias: 2, revezar: ['Luiners', 'eu'], quem_faz: 'eu' }, HOJE, MORAM, EU);
    expect(u).toMatchObject({ quem: EU });
  });
  test('recusa revezar sem repetir, nome que não mora, uma pessoa só e só minha com alguém', () => {
    expect(lerNovaTarefa({ titulo: 'a', revezar: ['Ana', 'Gus'] }, HOJE, MORAM, EU)).toHaveProperty('erro');
    expect(lerNovaTarefa({ titulo: 'a', quem_faz: 'Zé' }, HOJE, MORAM, EU)).toHaveProperty('erro');
    expect(lerNovaTarefa({ titulo: 'a', repetir_a_cada_dias: 7, revezar: ['Ana', 'ana souza'] }, HOJE, MORAM, EU)).toHaveProperty('erro');
    expect(lerNovaTarefa({ titulo: 'a', quem_faz: 'Ana', so_minha: true }, HOJE, MORAM, EU)).toHaveProperty('erro');
  });
  const ID = '44444444-4444-4444-8444-444444444444';
  test('editar quem faz numa só minha deixa a casa ver', () => {
    const ed = lerEdicaoTarefa({ tarefa_id: ID, quem_faz: 'Luiners', confirmado: true }, { private: true, recurrence_days: null, assigned_to: null, opts: null }, MORAM, EU);
    if ('erro' in ed) throw new Error(ed.erro);
    expect(ed.mudar).toEqual({ private: false, assigned_to: LUI, opts: null });
    expect(ed.resumo).toEqual(['a casa vê', 'quem faz: Luiners']);
  });
  test('editar revezar guarda a ordem e mantém o resto de opts; [] tira e fica com quem estava', () => {
    const antes = { private: false, recurrence_days: 7, assigned_to: EU, opts: { w: [1], rj: true } };
    const ed = lerEdicaoTarefa({ tarefa_id: ID, revezar: ['Gus', 'Ana'], confirmado: true }, antes, MORAM, EU);
    if ('erro' in ed) throw new Error(ed.erro);
    expect(ed.mudar).toEqual({ assigned_to: EU, opts: { w: [1], r: [EU, ANA] } });
    expect(ed.resumo).toEqual(['revezando: você, Ana Souza']);
    const tira = lerEdicaoTarefa({ tarefa_id: ID, revezar: [], confirmado: true }, { ...antes, assigned_to: ANA, opts: { w: [1], r: [EU, ANA] } }, MORAM, EU);
    if ('erro' in tira) throw new Error(tira.erro);
    expect(tira.mudar).toEqual({ assigned_to: ANA, opts: { w: [1] } });
  });
  test('quem faz de fora da ordem tira o revezamento; "" deixa sem responsável; o id de quem mora vale (desfazer)', () => {
    const antes = { private: false, recurrence_days: 7, assigned_to: EU, opts: { r: [EU, ANA] } };
    const fora = lerEdicaoTarefa({ tarefa_id: ID, quem_faz: 'Luiners', confirmado: true }, antes, MORAM, EU);
    expect(fora).toMatchObject({ mudar: { assigned_to: LUI, opts: null } });
    const dentro = lerEdicaoTarefa({ tarefa_id: ID, quem_faz: ANA, confirmado: true }, antes, MORAM, EU);
    expect(dentro).toMatchObject({ mudar: { assigned_to: ANA, opts: { r: [EU, ANA] } } });
    const ninguem = lerEdicaoTarefa({ tarefa_id: ID, quem_faz: '', confirmado: true }, antes, MORAM, EU);
    expect(ninguem).toMatchObject({ mudar: { assigned_to: null, opts: null }, resumo: ['sem responsável'] });
  });
  test('quem faz "eu" numa só minha também deixa a casa ver; o desfazer volta o revezar com quem entrar (rj)', () => {
    const ed = lerEdicaoTarefa({ tarefa_id: ID, quem_faz: 'eu', confirmado: true }, { private: true, recurrence_days: null, assigned_to: null, opts: null }, MORAM, EU);
    expect(ed).toMatchObject({ mudar: { private: false, assigned_to: EU } });
    const volta = lerEdicaoTarefa({ tarefa_id: ID, quem_faz: EU, revezar: [], so_minha: false, _rj: true, confirmado: true }, { private: false, recurrence_days: 7, assigned_to: ANA, opts: { r: [ANA, EU] } }, MORAM, EU);
    expect(volta).toMatchObject({ mudar: { assigned_to: EU, opts: { rj: true } } });
  });
  test('o desfazer volta uma tarefa só minha (so_minha, sem ninguém, sem revezar)', () => {
    const antes = { private: false, recurrence_days: 7, assigned_to: LUI, opts: { r: [LUI, EU] } };
    const ed = lerEdicaoTarefa({ tarefa_id: ID, so_minha: true, quem_faz: '', revezar: [], confirmado: true }, antes, MORAM, EU);
    expect(ed).toMatchObject({ mudar: { private: true, assigned_to: null, opts: null } });
  });
  test('o dia mostra de quem é a tarefa da casa e o revezamento', () => {
    const q = { eu: EU, nomes: new Map([[EU, 'você'], [ANA, 'Ana Souza'], [LUI, 'Luiners']]) };
    const t = { id: ID, title: 'Lixo', due_date: HOJE, due_time: null, private: false, recurrence_days: 2, assigned_to: LUI, opts: { r: [LUI, EU] } };
    expect(textoDoDia(HOJE, [t], [], [], q)).toContain('- Lixo (repete a cada 2 d) · Luiners (revezando: Luiners, você) · id');
  });
});

/* Rodada 4 (DEC-M-026, bloco 3): hábitos e metas completos pela IA */
import {
  lerEdicaoHabito, lerNovaMeta, lerPausa, lerRegistro, pausaAteDe, pausaDoHabito,
} from '../supabase/functions/homya-mcp/blocos';
import { pausar } from '../src/dados/regras/habitos/base';

describe('hábitos e metas pela IA', () => {
  const EU = '11111111-1111-4111-8111-111111111111', OUTRA = '22222222-2222-4222-8222-222222222222';
  const ID = '33333333-3333-4333-8333-333333333333';
  const HOJE = '2026-12-06';
  const hab = { kind: 'habit', created_by: EU, status: 'active', cfg: null, target: 3, period: 'week', due: null, title: 'Correr' };

  test('os seis blocos existem e os que mudam pedem confirmação', () => {
    for (const n of ['editar_habito', 'pausar_habito', 'registrar_progresso', 'apagar_registro', 'apagar_habito', 'criar_meta']) expect(NOMES.has(n)).toBe(true);
    for (const n of ['editar_habito', 'pausar_habito', 'apagar_registro', 'apagar_habito']) {
      expect(FERRAMENTAS.find(f => f.name === n)!.inputSchema.required).toContain('confirmado');
    }
  });

  test('a pausa é a mesma do app', () => {
    const casos: [unknown, number | null][] = [
      [null, 7], [null, 0], [{ pauses: [['2026-12-01', null]] }, null], [{ pauses: [['2026-12-06', '2026-12-10']] }, null],
      [{ pauses: [['2026-11-01', '2026-11-05']] }, null], [{ pauses: Array.from({ length: 9 }, (_, i) => [`2026-0${1 + (i % 9)}-01`, `2026-0${1 + (i % 9)}-02`]) }, 3],
      [{ outro: 1, pauses: [['2026-12-02', '2026-12-20']] }, null],
    ];
    for (const [cfg, n] of casos) {
      expect(pausaDoHabito({ cfg: cfg as never }, n, HOJE)).toEqual(pausar({ cfg } as never, n, HOJE));
    }
    expect(pausaAteDe(pausaDoHabito({ cfg: null }, 7, HOJE).cfg)).toBe('2026-12-12');
    expect(pausaAteDe(pausaDoHabito({ cfg: null }, 0, HOJE).cfg)).toBeNull();
  });

  test('editar: só quem criou, período só no hábito, prazo some com ""', () => {
    expect(lerEdicaoHabito({ habito_id: ID, titulo: 'Correr 5 km' }, hab, EU)).toHaveProperty('erro'); // sem confirmar
    expect(lerEdicaoHabito({ habito_id: ID, titulo: 'X', confirmado: true }, hab, OUTRA)).toEqual({ erro: 'Só quem criou muda este hábito ou meta.' });
    expect(lerEdicaoHabito({ habito_id: ID, alvo: 4, periodo: 'day', confirmado: true }, hab, EU)).toEqual({ id: ID, mudar: { target: 4, period: 'day' }, resumo: ['alvo 4', 'por dia'] });
    expect(lerEdicaoHabito({ habito_id: ID, periodo: 'day', confirmado: true }, { ...hab, kind: 'save' }, EU)).toHaveProperty('erro');
    expect(lerEdicaoHabito({ habito_id: ID, prazo: '', confirmado: true }, hab, EU)).toMatchObject({ mudar: { due: null } });
    expect(lerEdicaoHabito({ habito_id: ID, confirmado: true }, hab, EU)).toHaveProperty('erro');
  });

  test('pausar e retomar', () => {
    expect(lerPausa({ habito_id: ID, dias: 5, confirmado: true }, hab, EU)).toEqual({ id: ID, dias: 5 });
    expect(lerPausa({ habito_id: ID, confirmado: true }, hab, EU)).toEqual({ id: ID, dias: 0 });
    expect(lerPausa({ habito_id: ID, retomar: true, confirmado: true }, hab, EU)).toHaveProperty('erro'); // não está pausado
    expect(lerPausa({ habito_id: ID, retomar: true, confirmado: true }, { ...hab, status: 'paused' }, EU)).toEqual({ id: ID, dias: null });
    expect(lerPausa({ habito_id: ID, dias: 91, confirmado: true }, hab, EU)).toHaveProperty('erro');
    // já pausado: mudar os dias é retomar e pausar de novo (o desfazer volta exatamente)
    expect(lerPausa({ habito_id: ID, dias: 3, confirmado: true }, { ...hab, status: 'paused' }, EU)).toHaveProperty('erro');
    expect(lerPausa({ habito_id: ID, dias: 3, confirmado: true }, hab, OUTRA)).toHaveProperty('erro');
  });

  test('registrar: hoje por padrão, nunca no futuro, negativo só no número', () => {
    expect(lerRegistro({ habito_id: ID }, hab, HOJE)).toEqual({ id: ID, quantidade: 1, dia: HOJE, nota: null });
    expect(lerRegistro({ habito_id: ID, dia: '2026-12-07' }, hab, HOJE)).toEqual({ erro: 'Não dá para registrar no futuro.' });
    expect(lerRegistro({ habito_id: ID, quantidade: -1 }, hab, HOJE)).toHaveProperty('erro');
    expect(lerRegistro({ habito_id: ID, quantidade: -0.5 }, { kind: 'number', title: 'Peso' }, HOJE)).toMatchObject({ quantidade: -0.5 });
    expect(lerRegistro({ habito_id: ID }, { kind: 'water', title: 'Água' }, HOJE)).toHaveProperty('erro');
  });

  test('criar meta: tipos, prazo e só minha por padrão', () => {
    expect(lerNovaMeta({ titulo: 'Viagem', tipo: 'guardar', alvo: 3000, unidade: 'x' }, HOJE)).toEqual({
      titulo: 'Viagem', kind: 'save', target: 3000, unit: null, start_value: null, due: null, private: true, parcela: null, conta: null,
    });
    expect(lerNovaMeta({ titulo: 'Peso', tipo: 'numero', alvo: 70, unidade: 'kg', inicio: 78, prazo: '2027-06-01', so_minha: false }, HOJE)).toMatchObject({
      kind: 'number', unit: 'kg', start_value: 78, due: '2027-06-01', private: false,
    });
    expect(lerNovaMeta({ titulo: 'Ler', tipo: 'contar', alvo: 12, prazo: '2026-01-01' }, HOJE)).toEqual({ erro: 'O prazo já passou.' });
    expect(lerNovaMeta({ titulo: 'Ler', tipo: 'outro', alvo: 12 }, HOJE)).toHaveProperty('erro');
  });

  test('quitar dívida por frase (EST-28): a parcela vira conta parcelada até acabar, ou liga a uma conta que já existe', () => {
    // "devo 3 mil no cartão, pago 250 por mês" = 12 parcelas, no dia de hoje se ela não disse o dia
    expect(lerNovaMeta({ titulo: 'Cartão', tipo: 'divida', alvo: 3000, por_mes: 250 }, HOJE)).toMatchObject({
      kind: 'debt', target: 3000, unit: null, private: true, parcela: { valor: 250, dia: Number(HOJE.slice(8, 10)), parcelas: 12 }, conta: null,
    });
    // a última parcela menor conta como uma a mais; o dia que ela disse vale
    expect(lerNovaMeta({ titulo: 'Empréstimo', tipo: 'divida', alvo: 1000, por_mes: 300, dia_vencimento: 10, so_minha: false }, HOJE)).toMatchObject({
      parcela: { valor: 300, dia: 10, parcelas: 4 }, private: false,
    });
    // mais de 120 parcelas ou uma só: a conta se repete sem fim (o banco só aceita de 2 a 120)
    expect(lerNovaMeta({ titulo: 'Casa', tipo: 'divida', alvo: 100000, por_mes: 500 }, HOJE)).toMatchObject({ parcela: { parcelas: null } });
    const id = '11111111-2222-3333-4444-555555555555';
    expect(lerNovaMeta({ titulo: 'Carro', tipo: 'divida', alvo: 20000, conta_id: id }, HOJE)).toMatchObject({ conta: id, parcela: null });
    expect(lerNovaMeta({ titulo: 'Carro', tipo: 'divida', alvo: 20000, conta_id: id, por_mes: 100 }, HOJE)).toHaveProperty('erro');
    expect(lerNovaMeta({ titulo: 'Cartão', tipo: 'divida', alvo: 200, por_mes: 300 }, HOJE)).toEqual({ erro: 'A parcela (por_mes) não pode passar do total da dívida.' });
    expect(lerNovaMeta({ titulo: 'Viagem', tipo: 'guardar', alvo: 200, por_mes: 50 }, HOJE)).toHaveProperty('erro');
    expect(lerNovaMeta({ titulo: 'Cartão', tipo: 'divida', alvo: 200, dia_vencimento: 5 }, HOJE)).toHaveProperty('erro');
  });
});

/* Rodada 5 (DEC-M-026, blocos 4 e 5): treino, dieta e a divisão da casa pela IA, com a mesma configuração do app */
import {
  agendaDoTreino, agendaJaEmTarefas, estruturaDaDivisao, estruturaDoTreinoEDieta, lerDieta, lerTreino, planoDaAgendaTreino, refeicoesDoCfg, textoDaDivisao, textoDoTreinoEDieta, treinosDoCfg,
} from '../supabase/functions/homya-mcp/blocos';
import { montarHabito } from '../src/dados/regras/habitos/form';
import { itensDaAgenda, planoDaAgenda, agendaEmTarefas } from '../src/dados/regras/habitos/agenda';
import { montarDieta } from '../src/dados/regras/habitos/dieta';

describe('treino e dieta pela IA', () => {
  const EU = '11111111-1111-4111-8111-111111111111';
  const HOJE = '2026-12-06'; // domingo
  let n = 0;
  const ids = () => `x${++n}`;
  const treinos = [
    { nome: 'Superiores', dias: [1, 4], hora: '07:00', exercicios: ['Supino', 'Remada', 'Supino'] },
    { nome: 'Pernas', dias: [2, 5], exercicios: ['Agachamento', 'Leg press'] },
  ];

  test('montar_treino grava o mesmo cfg e alvo que o formulário do app', () => {
    n = 0;
    const r0 = lerTreino({ treinos }, null, ids);
    if ('erro' in r0) throw new Error(r0.erro);
    const r = r0 as typeof r0 & { cfg: Record<string, any> };
    const app = montarHabito({ kind: 'gym', title: 'Treino', plan: r.cfg.plan.map((p: { id: string; n: string; wd: number[]; at?: string }, i: number) => ({ id: p.id, n: p.n, wd: p.wd, at: p.at, ex: treinos[i].exercicios })) } as never, null, false, HOJE);
    if ('erro' in app) throw new Error(app.erro.frase);
    expect(r.target).toBe(app.row.target);
    expect(r.cfg.plan.map((p: { n: string; wd: number[]; at?: string; ex: string[] }) => [p.n, p.wd, p.at, p.ex.length])).toEqual([['Superiores', [1, 4], '07:00', 2], ['Pernas', [2, 5], undefined, 2]]);
    expect(r.cfg.ex.map((x: { n: string }) => x.n)).toEqual(['Supino', 'Remada', 'Agachamento', 'Leg press']);
    expect(r).toMatchObject({ title: 'Treino', target: 4, tarefas: true, private: true });
  });

  test('trocar o plano guarda os ids dos exercícios e dos treinos (a evolução segue)', () => {
    n = 0;
    const r1 = lerTreino({ treinos }, null, ids) as { cfg: Record<string, any> };
    const r2 = lerTreino({ treinos: [{ nome: 'pernas', dias: [3], exercicios: ['agachamento', 'Stiff'] }] }, r1.cfg, ids) as { cfg: Record<string, any>; target: number };
    const pernas = r1.cfg.plan.find((p: { n: string }) => p.n === 'Pernas');
    expect(r2.cfg.plan[0].id).toBe(pernas.id);
    expect(r2.cfg.plan[0].ex[0]).toBe(r1.cfg.ex.find((x: { n: string }) => x.n === 'Agachamento').id);
    expect(r2.target).toBe(1);
    expect(treinosDoCfg(r2.cfg)).toEqual([{ nome: 'pernas', dias: [3], _id: pernas.id, exercicios: ['Agachamento', 'Stiff'] }]);
    // o desfazer volta o plano de antes com os mesmos ids (a evolução e os dias marcados seguem pelo id)
    const volta = lerTreino({ treinos: treinosDoCfg(r1.cfg) }, r2.cfg, ids) as { cfg: Record<string, any> };
    expect(volta.cfg.plan).toEqual(r1.cfg.plan);
  });

  test('montar_treino recusa o que o app recusa', () => {
    expect(lerTreino({ treinos: [] }, null)).toHaveProperty('erro');
    expect(lerTreino({ treinos: [{ nome: 'A', exercicios: [] }] }, null)).toHaveProperty('erro');
    expect(lerTreino({ treinos: [{ nome: 'A', exercicios: ['x'] }] }, null)).toHaveProperty('erro'); // sem dias nem vezes
    expect(lerTreino({ treinos: [{ nome: 'A', exercicios: ['x'] }], vezes_por_semana: 3 }, null)).toMatchObject({ target: 3 });
    expect(lerTreino({ treinos: [{ nome: 'A', dias: [1], hora: '25:00', exercicios: ['x'] }] }, null)).toHaveProperty('erro');
    expect(lerTreino({ treinos: [{ nome: 'A', dias: [1], exercicios: ['x'] }, { nome: 'a', dias: [2], exercicios: ['y'] }] }, null)).toHaveProperty('erro');
  });

  test('a agenda em Tarefas é a mesma conta do app', () => {
    n = 0;
    const r = lerTreino({ treinos }, null, ids) as { cfg: Record<string, any> };
    const g = { kind: 'gym', title: 'Treino', cfg: r.cfg };
    expect(agendaDoTreino(r.cfg)).toEqual(itensDaAgenda(g as never));
    const tarefa = (id: string, title: string, due_date: string, due_time: string | null = null) => ({ id, title, status: 'open', created_by: EU, recurrence_days: 7, due_date, due_time, private: true });
    const ts = [tarefa('t1', 'Treino de superiores', '2026-12-07', '07:00'), tarefa('t2', 'Treino de pernas', '2026-12-08'), tarefa('t3', 'Treino de pernas', '2026-12-11')];
    const novo = lerTreino({ treinos: [{ nome: 'Superiores', dias: [1], hora: '18:00', exercicios: ['Supino'] }, { nome: 'Pernas', dias: [2, 6], exercicios: ['Agachamento'] }] }, r.cfg, ids) as { cfg: Record<string, any> };
    const servidor = planoDaAgendaTreino(agendaDoTreino(novo.cfg), agendaDoTreino(r.cfg), ts, EU, HOJE);
    const app = planoDaAgenda(itensDaAgenda({ ...g, cfg: novo.cfg } as never), itensDaAgenda(g as never), ts as never, EU, HOJE);
    expect(servidor).toEqual(app);
    expect(servidor.sai).toEqual(['t3']);
    expect(agendaJaEmTarefas(agendaDoTreino(r.cfg), ts, EU)).toBe(agendaEmTarefas(itensDaAgenda(g as never), ts as never, EU));
    // criar do zero: uma tarefa por dia, a partir de hoje
    expect(planoDaAgendaTreino(agendaDoTreino(r.cfg), [], [], EU, HOJE).entra.map(t => [t.title, t.due_date, t.due_time])).toEqual([
      ['Treino de superiores', '2026-12-07', '07:00'], ['Treino de superiores', '2026-12-10', '07:00'], ['Treino de pernas', '2026-12-08', null], ['Treino de pernas', '2026-12-11', null],
    ]);
  });

  test('montar_dieta grava as refeições como o formulário do app e guarda o preço do alimento que ficou', () => {
    n = 0;
    const a = { refeicoes: [{ nome: 'Almoço', hora: '12:30', alimentos: [{ nome: 'Arroz', quantidade: 150, unidade: 'g' }, { nome: 'Ovo', quantidade: 2, unidade: 'un' }] }], dias: [1, 2, 3, 4, 5], pessoas: 2 };
    const r0 = lerDieta(a, null, ids);
    if ('erro' in r0) throw new Error(r0.erro);
    const r = r0 as typeof r0 & { cfg: Record<string, any> };
    const app = montarDieta({ meals: r.cfg.meals, per: 'w', bud: '', wd: [1, 2, 3, 4, 5], ppl: '2', warn: true, show: null } as never, null);
    if ('erro' in app) throw new Error(app.erro.frase);
    expect(r.target).toBe(app.row.target);
    expect(r.cfg.meals).toEqual(app.row.cfg.meals);
    expect(r.cfg).toMatchObject({ per: 'w', wd: [1, 2, 3, 4, 5], ppl: 2, warn: true, bud: null, show: null });
    const comPreco = { ...r.cfg, meals: [{ ...r.cfg.meals[0], foods: [{ ...r.cfg.meals[0].foods[0], p: 6.5, pk: '1 kg' }, r.cfg.meals[0].foods[1]] }], kt: 2000 };
    const r2 = lerDieta({ refeicoes: [{ nome: 'almoço', alimentos: [{ nome: 'arroz', quantidade: 120, unidade: 'g' }] }] }, comPreco, ids) as { cfg: Record<string, any> };
    expect(r2.cfg.meals[0]).toMatchObject({ id: r.cfg.meals[0].id, foods: [{ id: r.cfg.meals[0].foods[0].id, n: 'arroz', q: 120, u: 'g', p: 6.5, pk: '1 kg' }] });
    expect(r2.cfg).toMatchObject({ kt: 2000, ppl: 2, wd: [0, 1, 2, 3, 4, 5, 6] });
    expect(refeicoesDoCfg(r.cfg)).toMatchObject([{ nome: 'Almoço', hora: '12:30', _id: r.cfg.meals[0].id, alimentos: [{ nome: 'Arroz', quantidade: 150, unidade: 'g' }, { nome: 'Ovo', quantidade: 2, unidade: 'un' }] }]);
    // trocar tirando a refeição e desfazer: volta com os mesmos ids, o preço e o pacote
    const outra = lerDieta({ refeicoes: [{ nome: 'Jantar', alimentos: [{ nome: 'Sopa', quantidade: 300, unidade: 'ml' }] }] }, comPreco, ids) as { cfg: Record<string, any> };
    const desfeita = lerDieta({ refeicoes: refeicoesDoCfg(comPreco), dias: [1, 2, 3, 4, 5], pessoas: 2 }, outra.cfg, ids) as { cfg: Record<string, any> };
    expect(desfeita.cfg.meals).toEqual(comPreco.meals);
    expect(lerDieta({ refeicoes: [{ nome: 'X', alimentos: [{ nome: 'Arroz', quantidade: 0, unidade: 'g' }] }] }, null)).toHaveProperty('erro');
    expect(lerDieta({ refeicoes: [{ nome: 'X', alimentos: [{ nome: 'Arroz', quantidade: 1, unidade: 'kg' }] }] }, null)).toHaveProperty('erro');
    expect(lerDieta({ refeicoes: a.refeicoes, dias: [] }, null)).toHaveProperty('erro');
  });

  test('ver_treino_e_dieta mostra os dias por nome e os alimentos com a quantidade', () => {
    n = 0;
    const t = lerTreino({ treinos }, null, ids) as { cfg: Record<string, any> };
    const d = lerDieta({ refeicoes: [{ nome: 'Jantar', alimentos: [{ nome: 'Frango', quantidade: 120, unidade: 'g' }] }] }, null, ids) as { cfg: Record<string, any> };
    const s = estruturaDoTreinoEDieta([
      { id: 'g1', title: 'Treino', kind: 'gym', status: 'active', cfg: t.cfg },
      { id: 'g2', title: 'Dieta', kind: 'diet', status: 'paused', cfg: d.cfg },
    ]);
    expect(s.treinos[0].treinos[0]).toEqual({ nome: 'Superiores', dias: ['segunda', 'quinta'], hora: '07:00', exercicios: ['Supino', 'Remada'] });
    expect(s.dietas[0]).toMatchObject({ pausado: true, pessoas: 1, refeicoes: [{ nome: 'Jantar', hora: null, alimentos: ['Frango 120 g'] }] });
    expect(textoDoTreinoEDieta(s)).toContain('Superiores (segunda, quinta às 07:00): Supino, Remada');
    expect(textoDoTreinoEDieta({ treinos: [], dietas: [] })).toContain('ainda não tem');
  });

  test('ver_divisao: quem fez quanto, a régua de 15 pontos do app, as sem ninguém e quem reveza', () => {
    const ANA = '22222222-2222-4222-8222-222222222222', LIA = '33333333-3333-4333-8333-333333333333';
    const ms = [{ user_id: EU, nome: 'Gus', papel: 'dono' }, { user_id: ANA, nome: 'Ana', papel: 'morador' }, { user_id: LIA, nome: 'Lia', papel: 'dependente' }];
    const f = (u: string, private_ = false) => ({ user_id: u, points: 10, completed_at: '2026-12-05T10:00:00Z', private: private_ });
    const ab = [
      { id: 't1', title: 'Lixo', assigned_to: ANA, opts: { r: [ANA, EU] }, private: false },
      { id: 't2', title: 'Louça', assigned_to: null, opts: null, private: false },
      { id: 't3', title: 'Remédio', assigned_to: null, opts: null, private: true },
    ];
    const s = estruturaDaDivisao(30, ms, [f(EU), f(EU), f(EU), f(ANA), f(ANA, true)], ab, EU);
    expect(s.moradores).toEqual([
      { nome: 'você', feitas: 3, pontos: 30, parte: 75, abertas_com_ela: 0 },
      { nome: 'Ana', feitas: 1, pontos: 10, parte: 25, abertas_com_ela: 1 },
    ]);
    expect(s.equilibrada).toBe(false); // 75% contra 50%: mais de 15 pontos
    expect(s.sem_ninguem).toEqual([{ id: 't2', titulo: 'Louça' }]);
    expect(s.revezando).toEqual([{ id: 't1', titulo: 'Lixo', ordem: ['Ana', 'você'], vez_de: 'Ana' }]);
    expect(estruturaDaDivisao(30, ms, [f(EU), f(EU), f(ANA)], [], EU).equilibrada).toBe(false); // 66,7 contra 50
    expect(estruturaDaDivisao(30, ms, [f(EU), f(ANA)], [], EU).equilibrada).toBe(true);
    expect(textoDaDivisao(s)).toContain('Divisão desigual');
  });
});

describe('treino e dieta cabem no banco (goals_cfg_check, 2000 bytes)', () => {
  test('grande demais vira erro claro, e o treino tira primeiro os exercícios antigos que ninguém usa', () => {
    const al = (n: string) => ({ nome: n, quantidade: 150, unidade: 'g' });
    const grande = { refeicoes: ['Café', 'Lanche 1', 'Almoço', 'Lanche 2', 'Jantar'].map(n => ({ nome: n, alimentos: ['Arroz integral', 'Feijão carioca', 'Peito de frango', 'Brócolis', 'Salada de folhas'].map(al) })) };
    expect(lerDieta(grande, null)).toEqual({ erro: expect.stringContaining('grande demais') });
    const velhos = { ex: Array.from({ length: 40 }, (_, i) => ({ id: `v${i}`, n: `Exercício antigo ${i}` })), plan: [] };
    const r = lerTreino({ treinos: [{ nome: 'A', dias: [1], exercicios: ['Supino', 'Remada'] }] }, velhos) as { cfg: Record<string, any> };
    expect(JSON.stringify(r.cfg).length).toBeLessThanOrEqual(1300);
    expect(r.cfg.ex.map((x: { n: string }) => x.n)).toEqual(expect.arrayContaining(['Supino', 'Remada', 'Exercício antigo 39']));
    expect(r.cfg.ex.some((x: { n: string }) => x.n === 'Exercício antigo 0')).toBe(false);
  });
});

/* rodada 6 (Gus, 07/12/2026): o resto do app pela IA */
import {
  acharPorNome, lerMudarItem, lerRepetir, lerOutraLista, linhaOutro, textoDasOutrasListas, lerEdicaoGasto, lerRenda, lerNovaEntrada, linhaEntrada,
  lerEdicaoEntrada, lerAcerto, lerRecado, lerNovoFilme, linhaFilme, vistoDoFilme, lerNovoRemedio, linhasDoNovoRemedio, remediosDe, textoDosRemedios,
  lerAbastecer, lerPausaDias, type OutroLido, type HorarioLido,
} from '../supabase/functions/homya-mcp/blocos';
import { linhasDoRemedio } from '../src/dados/regras/remedios';
import { lerFilme } from '../src/dados/regras/filmes';

describe('o resto do app pela IA (rodada 6)', () => {
  const OUTRO = '33333333-3333-4333-8333-333333333333';
  const ID = '44444444-4444-4444-8444-444444444444';
  test('mudar item da lista: acha pelo nome sem acento, pede confirmação e o que muda', () => {
    const lista = [{ id: ID, title: 'Café', quantity: '1 un' }];
    expect(lerMudarItem({ item: 'cafe', quantidade: '2 un' }, lista)).toEqual({ erro: expect.stringContaining('confirmado') });
    expect(lerMudarItem({ item: 'cafe', quantidade: '2 un', confirmado: true }, lista)).toEqual({ id: ID, mudar: { quantity: '2 un' }, antes: { title: 'Café', quantity: '1 un' }, resumo: ['quantidade 2 un'] });
    expect(lerMudarItem({ item: 'Café', quantidade: '', confirmado: true }, lista)).toMatchObject({ mudar: { quantity: null } });
    expect(lerMudarItem({ item: 'leite', titulo: 'Leite', confirmado: true }, lista)).toEqual({ erro: expect.stringContaining('não está') });
    expect(lerMudarItem({ item: 'café', confirmado: true }, lista)).toEqual({ erro: expect.stringContaining('Diga o que muda') });
  });
  test('item que volta sozinho: a cada N dias, 0 para', () => {
    expect(lerRepetir({ item: 'Café', a_cada_dias: 15 }, HOJE)).toEqual({ nome: 'Café', dias: 15, proxima: '2026-12-18' });
    expect(lerRepetir({ item: 'Café', a_cada_dias: 0 }, HOJE)).toEqual({ nome: 'Café', dias: null, proxima: null });
    expect(lerRepetir({ item: 'Café', a_cada_dias: 500 }, HOJE)).toHaveProperty('erro');
  });
  test('outras listas: segue o "quem vê" da lista, lista nova é só minha, não repete e não mexe no mercado', () => {
    const outros: OutroLido[] = [
      { id: '1', list: 'Farmácia', title: 'Dipirona', done: false, private: false, created_by: EU },
      { id: '2', list: 'Presentes', title: 'Livro', done: false, private: true, created_by: EU },
    ];
    expect(lerOutraLista({ lista: 'farmacia', itens: ['dipirona', 'Protetor'] }, outros)).toEqual({ lista: 'Farmácia', novos: ['Protetor'], repetidos: ['dipirona'], soMinha: false });
    expect(lerOutraLista({ lista: 'Presentes', itens: ['Vela'] }, outros)).toMatchObject({ soMinha: true });
    expect(lerOutraLista({ lista: 'Casa', itens: ['Lâmpada'] }, outros)).toMatchObject({ lista: 'Casa', soMinha: true });
    expect(lerOutraLista({ lista: 'Casa', itens: ['Lâmpada'], so_minha: false }, outros)).toMatchObject({ soMinha: false });
    expect(lerOutraLista({ lista: 'Mercado', itens: ['Arroz'] }, outros)).toHaveProperty('erro');
    expect(linhaOutro('Lâmpada', 'Casa', true, CASA, EU)).toEqual({
      household_id: CASA, list: 'Casa', title: 'Lâmpada', private: true, price: null, link: null, done: false, done_at: null, created_by: EU, repeat_days: null, repeat_until: null, room: null,
    });
    expect(textoDasOutrasListas(outros, null)).toBe('Farmácia: Dipirona\nPresentes (só sua): Livro');
    expect(acharPorNome('LIVRO', outros).map(o => o.id)).toEqual(['2']);
  });
  test('mudar gasto: só os campos que vieram, no formato de expenses', () => {
    expect(lerEdicaoGasto({ gasto_id: ID, valor: 45.5, da_casa: true, confirmado: true })).toEqual({ id: ID, mudar: { amount: 45.5, private: false }, resumo: ['R$ 45,50', 'da casa'] });
    expect(lerEdicaoGasto({ gasto_id: ID, tipo: 'Inventado', confirmado: true })).toHaveProperty('erro');
    expect(lerEdicaoGasto({ gasto_id: ID, valor: 10 })).toHaveProperty('erro');
  });
  test('renda e entradas extras', () => {
    expect(lerRenda({ valor: 5000, confirmado: true })).toEqual({ valor: 5000, casaVe: undefined });
    expect(lerRenda({ valor: 0, confirmado: true })).toHaveProperty('erro');
    const e = lerNovaEntrada({ titulo: 'Freela', valor: 800 }, HOJE);
    expect(e).toEqual({ titulo: 'Freela', valor: 800, mes: '2026-12-01', todoMes: false, soMinha: true });
    expect(linhaEntrada(e as never, CASA, EU)).toEqual({ household_id: CASA, user_id: EU, month: '2026-12-01', title: 'Freela', amount: 800, currency: null, recurring: false, private: true });
    expect(lerEdicaoEntrada({ entrada_id: ID, todo_mes: true, confirmado: true })).toEqual({ id: ID, mudar: { recurring: true }, resumo: ['todo mês'] });
  });
  test('acerto: com outra pessoa da casa, nunca com a própria', () => {
    const ms = [{ user_id: EU, nome: 'Gus' }, { user_id: OUTRO, nome: 'Marcel' }];
    expect(lerAcerto({ com: 'marcel', valor: 50, confirmado: true }, ms, EU)).toEqual({ outro: OUTRO, valor: 50, recebi: false });
    expect(lerAcerto({ com: 'Marcel', valor: 50, recebi: true, confirmado: true }, ms, EU)).toMatchObject({ recebi: true });
    expect(lerAcerto({ com: 'eu', valor: 50, confirmado: true }, ms, EU)).toHaveProperty('erro');
    expect(lerAcerto({ com: 'Ana', valor: 50, confirmado: true }, ms, EU)).toHaveProperty('erro');
  });
  test('mural e filmes: as mesmas regras do app', () => {
    expect(lerRecado({ texto: '  Comprei pão  ' })).toBe('Comprei pão');
    expect(lerRecado({ texto: 'x'.repeat(600) })).toHaveLength(500);
    expect(lerRecado({ texto: ' ' })).toHaveProperty('erro');
    for (const t of ['Duna 2021', 'Duna (2021)', 'Oppenheimer', 'Blade Runner 2049']) {
      const app = lerFilme(t, 2026), ia = lerNovoFilme({ titulo: t }, 2026) as { titulo: string; ano: number | null };
      expect([ia.titulo, ia.ano]).toEqual([app.title, app.year]);
    }
    expect(linhaFilme({ titulo: 'Duna', ano: 2021, jaVi: true }, CASA, EU, HOJE)).toMatchObject({ watched_on: HOJE, watched_by: [EU], tmdb_id: null, created_by: EU });
    expect(vistoDoFilme(true, [OUTRO, EU], EU, HOJE)).toEqual({ watched_on: HOJE, watched_by: [OUTRO, EU] });
    expect(vistoDoFilme(false, [EU], EU, HOJE)).toEqual({ watched_on: null, watched_by: [], session_at: null });
  });
  test('remédio: as mesmas linhas do app (linhasDoRemedio), todo dia e dias da semana', () => {
    const r = lerNovoRemedio({ nome: 'Amoxicilina', dose: '1 comprimido', horarios: ['20:00', '8:00'], ate: '2026-12-10' }, HOJE);
    expect(r).toMatchObject({ horarios: ['08:00', '20:00'], semana: null, inicio: HOJE, ate: '2026-12-10', soMinha: true });
    const ia = linhasDoNovoRemedio(r as never, 'g1', CASA, EU);
    const app = linhasDoRemedio({ nome: 'Amoxicilina', dose: '1 comprimido', modo: 'd', semana: [], cada: 2, horarios: [{ h: '20:00', d: '' }, { h: '08:00', d: '' }], inicio: HOJE, ate: '2026-12-10', como: '', aviso: 0, soEu: true }, 'g1');
    expect(ia.map(({ household_id: _h, points: _p, created_by: _c, ...x }) => x)).toEqual(app);
    const s = lerNovoRemedio({ nome: 'Vitamina D', horarios: ['09:00'], dias_da_semana: [1, 4] }, HOJE);
    const appS = linhasDoRemedio({ nome: 'Vitamina D', dose: '', modo: 'w', semana: [1, 4], cada: 2, horarios: [{ h: '09:00', d: '' }], inicio: HOJE, ate: '', como: '', aviso: 0, soEu: true }, 'g2');
    expect(linhasDoNovoRemedio(s as never, 'g2', CASA, EU).map(({ household_id: _h, points: _p, created_by: _c, ...x }) => x)).toEqual(appS);
    expect(lerNovoRemedio({ nome: 'X', horarios: ['25:00'] }, HOJE)).toHaveProperty('erro');
    expect(lerNovoRemedio({ nome: 'X', horarios: ['08:00'], ate: '2026-12-01' }, HOJE)).toHaveProperty('erro');
    const hs = ia.map((x, i) => ({ ...x, id: `t${i}`, status: 'open' })) as unknown as HorarioLido[];
    const rs = remediosDe(hs);
    expect(rs).toEqual([{ id: 'g1', nome: 'Amoxicilina', dose: '1 comprimido', horarios: ['08:00', '20:00'], dias_da_semana: null, ate: '2026-12-10', ativo: true, so_minha: true, seu: EU }]);
    expect(textoDosRemedios(rs)).toBe('- Amoxicilina (1 comprimido): 08:00, 20:00 todo dia, até 10/12 · id g1');
  });
  test('abastecer: o carro único, o preço dito, pelos litros ou o último', () => {
    const carros = [{ id: 'c1', name: 'Onix' }];
    const ult = [{ car_id: 'c1', fuel: 'g', price: 6.19 }];
    expect(lerAbastecer({ valor: 200 }, HOJE, carros, ult)).toEqual({ carro: carros[0], valor: 200, preco: 6.19, fuel: 'g', km: null, cheio: false, dia: HOJE });
    expect(lerAbastecer({ valor: 200, litros: 40 }, HOJE, carros, ult)).toMatchObject({ preco: 5 });
    expect(lerAbastecer({ valor: 200, combustivel: 'etanol' }, HOJE, carros, ult)).toHaveProperty('erro');
    expect(lerAbastecer({ valor: 200 }, HOJE, [], ult)).toEqual({ erro: expect.stringContaining('não tem carro') });
    expect(lerAbastecer({ valor: 200, carro: 'Moto' }, HOJE, [...carros, { id: 'c2', name: 'Moto' }], ult)).toHaveProperty('erro'); // sem preço da moto
    expect(lerAbastecer({ valor: 200 }, HOJE, [...carros, { id: 'c2', name: 'Moto' }], ult)).toEqual({ erro: expect.stringContaining('Qual carro') });
  });
  test('pausar por uns dias: até 30 dias, "" encerra', () => {
    expect(lerPausaDias({ ate: '2026-12-10', confirmado: true }, HOJE)).toEqual({ ate: '2026-12-10' });
    expect(lerPausaDias({ ate: '', confirmado: true }, HOJE)).toEqual({ ate: null });
    expect(lerPausaDias({ ate: '2027-02-10', confirmado: true }, HOJE)).toHaveProperty('erro');
    expect(lerPausaDias({ ate: '2026-12-01', confirmado: true }, HOJE)).toHaveProperty('erro');
  });
});

import { lerEscala, cfgComEscala, lerMudarDiaDaRotina, viraDeAntes, proximosDiasDaRotina, tipoPeloNome, type CfgRotinaCheia } from '../supabase/functions/homya-mcp/blocos';
import { idDoTipo, novaEscala, trocarDias, type CfgRotina } from '../src/dados/regras/rotina';

describe('escala de plantão pela IA', () => {
  const dias = (c: CfgRotinaCheia, de: string, n: number) => proximosDiasDaRotina(c, de, n).map(x => x.tipo);
  test('12x36 do zero: trabalho no primeiro dia e folga no seguinte, com o turno dito', () => {
    const p = lerEscala({ escala: '12x36', primeiro_dia: '2026-12-08', entrada: '19:00', horas: 12, confirmado: true });
    const c = cfgComEscala(null, p as never);
    expect(dias(c, '2026-12-07', 5)).toEqual([null, 'Trabalho', 'Folga', 'Trabalho', 'Folga']);
    const turno = c.tipos[0].blocos.find(b => b.papel === 'turno') as { h: string; dur: number };
    expect([turno.h, turno.dur]).toEqual(['19:00', 720]);
    expect(lerEscala({ ciclo: ['folga', 'trabalho'], primeiro_dia: '2026-12-08', confirmado: true })).toHaveProperty('erro');
    expect(lerEscala({ escala: '12x36', primeiro_dia: '2026-12-08' })).toHaveProperty('erro');
  });
  test('escala nova não muda o passado (novaEscala do app) e reaproveita trabalho e folga', () => {
    const c0 = cfgComEscala(null, lerEscala({ escala: '12x36', primeiro_dia: '2026-12-01', confirmado: true }) as never);
    const p = lerEscala({ ciclo: ['trabalho', 'folga', 'folga'], primeiro_dia: '2026-12-10', confirmado: true }) as never;
    const c1 = cfgComEscala(c0, p);
    expect(c1.tipos).toHaveLength(2);
    const app = novaEscala(c0 as unknown as CfgRotina, { desde: '2026-12-10', nome: 'Minha escala', ciclo: [c0.tipos[0].id, c0.tipos[1].id, c0.tipos[1].id] });
    for (const d of ['2026-12-05', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-13']) expect(idDoTipo(c1 as unknown as CfgRotina, d)).toBe(idDoTipo(app, d));
    expect(dias(c1, '2026-12-08', 6)).toEqual(['Folga', 'Trabalho', 'Trabalho', 'Folga', 'Folga', 'Trabalho']);
  });
  test('turno novo numa escala futura não muda os dias de antes', () => {
    const c0 = cfgComEscala(null, lerEscala({ escala: '12x36', primeiro_dia: '2026-12-01', entrada: '07:00', confirmado: true }) as never);
    const c1 = cfgComEscala(c0, lerEscala({ escala: '12x36', primeiro_dia: '2026-12-09', entrada: '19:00', confirmado: true }) as never);
    const turno = (d: string) => blocosDaRotina(tipoDoDiaDaRotina(c1 as never, d)).find(b => b.papel === 'turno')?.inicio;
    expect(turno('2026-12-01')).toBe('07:00');
    expect(turno('2026-12-09')).toBe('19:00');
    expect(c1.tipos.filter(t => !t.arq).map(t => t.nome).sort()).toEqual(['Folga', 'Trabalho']);
  });
  test('trocar uma folga e trocar dois dias: as mesmas trocas do app, e o desfazer volta', () => {
    const c = cfgComEscala(null, lerEscala({ escala: '12x36', primeiro_dia: '2026-12-08', confirmado: true }) as never);
    const r = lerMudarDiaDaRotina({ dia: '2026-12-09', vira: 'plantão', confirmado: true }, c, HOJE) as { cfg: CfgRotinaCheia; resumo: string };
    expect(r.resumo).toBe('09/12 vira Trabalho');
    expect(dias(r.cfg, '2026-12-08', 3)).toEqual(['Trabalho', 'Trabalho', 'Trabalho']);
    expect(viraDeAntes(c, '2026-12-09')).toBe('escala');
    const volta = lerMudarDiaDaRotina({ dia: '2026-12-09', vira: viraDeAntes(c, '2026-12-09'), confirmado: true }, r.cfg, HOJE) as { cfg: CfgRotinaCheia };
    expect(volta.cfg.trocas).toEqual({});
    const t = lerMudarDiaDaRotina({ dia: '2026-12-08', troca_com: '2026-12-09', confirmado: true }, c, HOJE) as { cfg: CfgRotinaCheia; resumo: string };
    expect(t.cfg.trocas).toEqual(trocarDias(c as unknown as CfgRotina, '2026-12-08', '2026-12-09').trocas);
    expect(dias(t.cfg, '2026-12-08', 2)).toEqual(['Folga', 'Trabalho']);
    expect(tipoPeloNome(c, 'férias')).toHaveProperty('erro');
    expect(tipoPeloNome(c, 'livre')).toBe('livre');
  });
});

/* o que a IA não fazia (Gus 08/12/2026): o cômodo da tarefa e dividir a conta da casa */
describe('cômodo da tarefa e divisão da conta', () => {
  const B = require('../supabase/functions/homya-mcp/blocos');
  const U1 = '11111111-1111-4111-8111-111111111111', U2 = '22222222-2222-4222-8222-222222222222';
  const moradores = [{ user_id: U1, nome: 'Gus' }, { user_id: U2, nome: 'Marcel' }];
  it('acha o cômodo pelo nome, sem acento nem maiúscula, e grava em opts.c', () => {
    const t = B.lerNovaTarefa({ titulo: 'Lavar o box', comodo: 'banheiro', so_minha: false }, '2026-12-08');
    expect(t.comodo).toBe('banheiro');
    expect(B.linhaTarefa(t, 'casa', U1).opts).toEqual({ c: 'banheiro' });
    expect(B.lerNovaTarefa({ titulo: 'x', comodo: 'Area de servico' }, '2026-12-08').comodo).toBe('servico');
    expect(B.lerNovaTarefa({ titulo: 'x', comodo: 'Garagem' }, '2026-12-08').erro).toContain('Cozinha');
  });
  it('tarefa com cômodo nasce da casa, para contar na Liga também de quem mora sozinho(a) (Gus 21/12/2026)', () => {
    expect(B.lerNovaTarefa({ titulo: 'Limpar a sala', comodo: 'sala' }, '2026-12-21').soMinha).toBe(false);
    expect(B.lerNovaTarefa({ titulo: 'Limpar a sala', comodo: 'sala', so_minha: true }, '2026-12-21').soMinha).toBe(true);
    expect(B.lerNovaTarefa({ titulo: 'Ler 10 páginas' }, '2026-12-21').soMinha).toBe(true);
  });
  it('a casa com cômodos próprios usa a lista dela', () => {
    const cs = B.comodosDaCasa([{ id: 'esc', e: '💻', n: 'Escritório' }]);
    expect(B.lerComodo('escritorio', cs)).toBe('esc');
  });
  it('mudar o cômodo troca opts.c, tira o cs e mantém o revezamento; "" tira', () => {
    const antes = { private: false, recurrence_days: 7, assigned_to: U1, opts: { r: [U1, U2], c: 'sala', cs: ['sala', 'cozinha'] } };
    const ed = B.lerEdicaoTarefa({ tarefa_id: U1, comodo: 'Cozinha', confirmado: true }, antes, moradores, U1);
    expect(ed.mudar.opts).toEqual({ r: [U1, U2], c: 'cozinha' });
    expect(ed.resumo).toEqual(['cômodo: Cozinha']);
    expect(B.lerEdicaoTarefa({ tarefa_id: U1, comodo: '', confirmado: true }, { ...antes, opts: { c: 'sala' } }, moradores, U1).mudar.opts).toBeNull();
  });
  it('tirar o revezamento e pôr o cômodo no mesmo pedido não volta o revezamento (Codex #408)', () => {
    const ed = B.lerEdicaoTarefa({ tarefa_id: U1, revezar: [], comodo: 'Cozinha', confirmado: true }, { private: false, recurrence_days: 7, assigned_to: U1, opts: { r: [U1, U2] } }, moradores, U1);
    expect(ed.mudar.opts).toEqual({ c: 'cozinha' });
  });
  it('divide a conta igual, por valor ou por porcentagem', () => {
    expect(B.lerDivisao({ modo: 'igual', partes: [{ quem: 'eu' }, { quem: 'Marcel' }] }, moradores, U1)).toEqual({ mode: 'eq', parts: [{ u: U1, v: null }, { u: U2, v: null }] });
    expect(B.lerDivisao({ modo: 'porcentagem', partes: [{ quem: 'Gus', valor: 60 }, { quem: 'Marcel', valor: 40 }] }, moradores, U1)).toEqual({ mode: 'pct', parts: [{ u: U1, v: 60 }, { u: U2, v: 40 }] });
    expect(B.lerDivisao({ modo: 'porcentagem', partes: [{ quem: 'Gus', valor: 60 }, { quem: 'Marcel', valor: 30 }] }, moradores, U1).erro).toContain('100');
    expect(B.lerDivisao({ modo: 'valor', partes: [{ quem: 'Gus' }, { quem: 'Marcel', valor: 300 }] }, moradores, U1).erro).toBeTruthy();
    const tres = [...moradores, { user_id: '33333333-3333-4333-8333-333333333333', nome: 'Bia' }];
    expect(B.lerDivisao({ modo: 'porcentagem', partes: [{ quem: 'Gus', valor: 33.33 }, { quem: 'Marcel', valor: 33.33 }, { quem: 'Bia', valor: 33.34 }] }, tres, U1).parts.map((p: { v: number }) => p.v)).toEqual([33.33, 33.33, 33.34]);
    expect(B.lerDivisao({ modo: 'igual', partes: [] }, moradores, U1)).toBeNull();
    expect(B.lerDivisao({ modo: 'igual', partes: [{ quem: 'Ana' }, { quem: 'Gus' }] }, moradores, U1).erro).toBeTruthy();
  });
  it('a conta só sua não se divide', () => {
    expect(B.lerEdicaoConta({ conta_id: U1, dividir: { modo: 'igual', partes: [{ quem: 'Gus' }, { quem: 'Marcel' }] }, confirmado: true }, { private: true }, moradores, U1).erro).toContain('casa');
    const ed = B.lerEdicaoConta({ conta_id: U1, dividir: { modo: 'igual', partes: [{ quem: 'Gus' }, { quem: 'Marcel' }] }, confirmado: true }, { private: false }, moradores, U1);
    expect(ed.resumo).toEqual(['dividida igual: você, Marcel']);
  });
});

/* Gus 08/12/2026: preços das compras, séries do treino, passos da tarefa e compra feita pela IA */
describe('preços, treino, passos e compra', () => {
  const B = require('../supabase/functions/homya-mcp/blocos');
  it('a chave do produto é a do app: plural, acento e "de" não contam', () => {
    expect(B.chaveDoProduto('Ovos')).toBe('ovo');
    expect(B.chaveDoProduto('Molho de Tomate')).toBe('molho tomate');
    expect(B.chaveDoProduto('Feijões')).toBe(B.chaveDoProduto('feijão'));
  });
  it('o último preço de cada produto, com o nome da vez mais nova, quantas vezes e a faixa; o total da compra fica de fora', () => {
    const compras = [{ id: 'a', purchased_on: '2026-12-01', store: 'Atacadão' }, { id: 'b', purchased_on: '2026-11-15', store: 'Pão de Açúcar' }];
    const itens = [
      { title: 'Arroz 5kg', price: 25.9, quantity: '1', purchase_id: 'a' },
      { title: 'arroz 5kg', price: 23.5, quantity: '1', purchase_id: 'b' },
      { title: 'Ovos', price: 18, quantity: '30 un', purchase_id: 'b' },
      { title: 'Total da compra', price: 300, quantity: null, purchase_id: 'a' },
      { title: 'Leite', price: null, quantity: null, purchase_id: 'a' },
    ];
    const ps = B.precosDaCasa(itens, compras);
    expect(ps.map((p: { nome: string }) => p.nome)).toEqual(['Arroz 5kg', 'Ovos']);
    expect(ps[0]).toMatchObject({ preco: 25.9, vezes: 2, menor: 23.5, maior: 25.9, loja: 'Atacadão', dia: '2026-12-01' });
    expect(B.precosDaCasa(itens, compras, 'ovo').map((p: { nome: string }) => p.nome)).toEqual(['Ovos']);
    expect(B.textoDosPrecos(ps)).toContain('MESMO nome');
    expect(B.textoDosPrecos([], 'picanha')).toContain('picanha');
  });
  it('anotar treino: acha o exercício do plano pelo nome, grava como a janela do app e não deixa o futuro', () => {
    const cfg = { ex: [{ id: 'agc', n: 'Agachamento' }, { id: 'lp', n: 'Leg press' }] };
    const r = B.lerAnotarTreino({ exercicios: [{ nome: 'agachamento', series: [{ kg: 40, repeticoes: 10 }, { kg: 40, repeticoes: 10 }, { kg: 42.5, repeticoes: 8 }] }, { nome: 'Cadeira flexora', series: [{ repeticoes: 12 }] }] }, cfg, HOJE);
    expect(r.dia).toBe(HOJE);
    expect(r.exercicios[0]).toMatchObject({ nome: 'Agachamento', id: 'agc' });
    expect(r.exercicios[1]).toMatchObject({ nome: 'Cadeira flexora', id: null, s: [[0, 12]] });
    expect(B.registroDoExercicio('agc', r.exercicios[0].s)).toEqual({ amount: 42.5, note: 'agc|3|8', info: { s: [[40, 10], [40, 10], [42.5, 8]], p: [10, 10, 8] } });
    expect(B.resumoDasSeries('Agachamento', [[40, 10], [40, 10]])).toBe('Agachamento 2×10 · 40 kg');
    expect(B.resumoDasSeries('Supino', [[30, 8], [32.5, 8]])).toBe('Supino 2 séries · até 32,5 kg');
    expect(B.lerAnotarTreino({ dia: '2026-12-04', exercicios: [{ nome: 'x', series: [] }] }, cfg, HOJE).erro).toContain('futuro');
    expect(B.lerAnotarTreino({ exercicios: [{ nome: 'Remada', series: [] }] }, cfg, HOJE).erro).toContain('não está');
    expect(B.lerAnotarTreino({ exercicios: [{ nome: 'Leg press', series: [] }] }, cfg, HOJE).exercicios[0]).toMatchObject({ id: 'lp', s: [] });
    // só o nome igual: "Supino" não cai no "Supino inclinado" (Codex #414)
    expect(B.lerAnotarTreino({ exercicios: [{ nome: 'Supino', series: [{ kg: 20, repeticoes: 10 }] }] }, { ex: [{ id: 'si', n: 'Supino inclinado' }] }, HOJE).exercicios[0].id).toBeNull();
  });
  it('passos da tarefa: criar com passos e mudar mantendo o feito de quem continua', () => {
    const t = B.lerNovaTarefa({ titulo: 'Mudança', passos: ['Separar as caixas', 'Desligar a luz', 'separar as caixas'] }, HOJE);
    expect(t.passos.map((p: { t: string }) => p.t)).toEqual(['Separar as caixas', 'Desligar a luz']);
    expect(B.linhaTarefa(t, CASA, EU).subtasks).toHaveLength(2);
    expect(B.linhaTarefa(B.lerNovaTarefa({ titulo: 'x' }, HOJE), CASA, EU)).not.toHaveProperty('subtasks');
    const antes = { private: true, recurrence_days: null, subtasks: [{ id: 'p1', t: 'Separar as caixas', done: true }, { id: 'p2', t: 'Desligar a luz', done: false }] };
    const ed = B.lerEdicaoTarefa({ tarefa_id: CASA, passos: ['Separar as caixas', 'Entregar as chaves'], confirmado: true }, antes);
    expect(ed.mudar.subtasks[0]).toEqual({ id: 'p1', t: 'Separar as caixas', done: true });
    expect(ed.mudar.subtasks[1]).toMatchObject({ t: 'Entregar as chaves', done: false });
    expect(B.lerEdicaoTarefa({ tarefa_id: CASA, passos: [], confirmado: true }, antes).mudar.subtasks).toBeNull();
    // o Desfazer manda os objetos de antes: o passo feito volta feito, com o mesmo id (Codex #414)
    expect(B.lerEdicaoTarefa({ tarefa_id: CASA, passos: antes.subtasks, confirmado: true }, { ...antes, subtasks: null }).mudar.subtasks).toEqual(antes.subtasks);
    expect(B.lerNovaTarefa({ titulo: 'x', passos: Array(21).fill('a') }, HOJE).erro).toBeTruthy();
  });
  it('compra feita: itens com preço, sem futuro, o total fica com a função do banco', () => {
    const r = B.lerNovaCompra({ loja: 'Atacadão', itens: [{ nome: 'Arroz', preco: 25.9 }, { nome: 'Leite', quantidade: '2' }] }, HOJE);
    expect(r).toEqual({ dia: HOJE, loja: 'Atacadão', itens: [{ nome: 'Arroz', preco: 25.9, quantidade: null }, { nome: 'Leite', preco: null, quantidade: '2' }], tirar: true });
    expect(B.lerNovaCompra({ dia: '2026-12-09', itens: [{ nome: 'x' }] }, HOJE).erro).toContain('futuro');
    expect(B.lerNovaCompra({ itens: [] }, HOJE).erro).toBeTruthy();
    expect(B.lerNovaCompra({ itens: [{ nome: 'x', preco: -1 }] }, HOJE).erro).toBeTruthy();
  });
});

describe('séries previstas no plano do treino (Gus 08/12/2026)', () => {
  const B = require('../supabase/functions/homya-mcp/blocos');
  it('"Agachamento 4x10" separa o nome e as séries; o plano guarda em cfg.sr e volta com o número', () => {
    expect(B.separarPrevisto('Agachamento 4x10')).toEqual({ n: 'Agachamento', sr: [4, 10] });
    expect(B.separarPrevisto('Supino reto 3 × 8-12')).toEqual({ n: 'Supino reto', sr: [3, 8] });
    expect(B.separarPrevisto('Prancha')).toEqual({ n: 'Prancha', sr: null });
    let k = 0;
    const r = B.lerTreino({ treinos: [{ nome: 'Pernas', dias: [1], exercicios: ['Agachamento 4x10', 'Leg press'] }] }, null, () => `e${k++}`);
    const ag = r.cfg.ex.find((x: { n: string }) => x.n === 'Agachamento');
    expect(r.cfg.sr).toEqual({ [ag.id]: [4, 10] });
    expect(B.treinosDoCfg(r.cfg)[0].exercicios).toEqual(['Agachamento 4x10', 'Leg press']);
    // trocar o plano sem número mantém o previsto de antes; o exercício que sai leva o dele
    const r2 = B.lerTreino({ habito_id: 'x', treinos: [{ nome: 'Pernas', dias: [1], exercicios: ['Agachamento'] }] }, r.cfg, () => `f${k++}`);
    expect(r2.cfg.sr).toEqual({ [ag.id]: [4, 10] });
    // o Desfazer volta exatamente: sem número no plano de antes = sem previsto
    expect(B.lerTreino({ habito_id: 'x', _sr_exato: true, treinos: [{ nome: 'Pernas', dias: [1], exercicios: ['Agachamento'] }] }, r.cfg, () => `g${k++}`).cfg.sr).toBeUndefined();
    // o mesmo exercício com números diferentes em dois treinos é recusado
    expect(B.lerTreino({ treinos: [{ nome: 'A', dias: [1], exercicios: ['Supino 4x10'] }, { nome: 'B', dias: [3], exercicios: ['Supino 3x8'] }] }, null, () => `h${k++}`).erro).toContain('séries diferentes');
  });
});
