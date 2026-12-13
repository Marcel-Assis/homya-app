/* Homya 2 — os blocos da Casa do conector (supabase/functions/homya-mcp/modulos-casa.ts, lote 2B): Em casa, bolsos, votações e
   combinados, cômodos e o resumo. Confere o esquema, a validação pura, a paridade com as regras do app e o fluxo do chamarCasa com
   um cliente Supabase falso. O módulo entra por require: ele importa o executar.ts (que o tsc do app não lê, só o Deno). */
import { emCasa, estoqueDoFrequente as estoqueDoApp } from '../src/dados/regras/compras';
import { nomeDoBolsoNovo as nomeDoBolsoDoApp } from '../src/dados/regras/dinheiro';
import { limite, planoDe as planoDoApp } from '../src/dados/regras/planos';
import { COMODOS_PADRAO, minhaVez as minhaVezDoApp, podeProporTirar as podeProporDoApp, votosAbertos as votosDoApp, type CtxCasa } from '../src/dados/regras/casa';
import { contasNoPeriodo, emDiaNoPeriodo, mercadoNoPeriodo, quemFezNoPeriodo } from '../src/dados/regras/resumo';
import { dadosDaConstancia } from '../src/dados/regras/habitos/constancia';
import { FERRAMENTAS } from '../supabase/functions/homya-mcp/blocos';

const M = require('../supabase/functions/homya-mcp/modulos-casa');
type Ferr = { name: string; title: string; description: string; inputSchema: Record<string, unknown>; outputSchema?: Record<string, unknown>; annotations: Record<string, unknown> };
const FC = M.FERRAMENTAS_CASA as Ferr[];

const CASA = '11111111-1111-4111-8111-111111111111';
const EU = '22222222-2222-4222-8222-222222222222';
const ANA = '33333333-3333-4333-8333-333333333333';
const BIA = '44444444-4444-4444-8444-444444444444';
const HOJE = '2026-12-10'; // quinta-feira
const AGORA = new Date('2026-12-10T15:00:00Z');

describe('catálogo da Casa', () => {
  test('nomes válidos, novos e curtos; esquema de objeto fechado; as três anotações', () => {
    const velhos = new Set(FERRAMENTAS.map(f => f.name));
    expect(new Set(FC.map(f => f.name)).size).toBe(FC.length);
    for (const f of FC) {
      expect(f.name).toMatch(/^[a-z_]{2,40}$/);
      expect(velhos.has(f.name)).toBe(false);
      expect(f.inputSchema.type).toBe('object');
      expect(f.inputSchema.additionalProperties).toBe(false);
      expect(typeof f.annotations.readOnlyHint).toBe('boolean');
      expect(Object.keys(f.annotations).sort()).toEqual(['destructiveHint', 'openWorldHint', 'readOnlyHint']);
      expect(f.annotations.openWorldHint).toBe(false);
      expect(f.title.trim()).not.toBe('');
      expect(f.description.length).toBeLessThanOrEqual(200); // cada letra da lista custa em toda conversa
    }
  });
  test('ler é só leitura com outputSchema; quem muda é destrutivo e pede confirmado=true', () => {
    expect(FC.filter(f => f.annotations.readOnlyHint).map(f => f.name).sort()).toEqual(['ver_bolsos', 'ver_combinados', 'ver_em_casa', 'ver_receita', 'ver_resumo']);
    for (const f of FC.filter(x => x.annotations.readOnlyHint)) {
      expect(f.annotations.destructiveHint).toBe(false);
      expect(f.outputSchema?.type).toBe('object');
      expect(Array.isArray(f.outputSchema?.required)).toBe(true);
    }
    for (const f of FC.filter(x => !x.annotations.readOnlyHint)) {
      expect(f.annotations.destructiveHint).toBe(true);
      expect(f.inputSchema.required).toContain('confirmado');
      expect((f.inputSchema.properties as Record<string, { const?: unknown }>).confirmado.const).toBe(true);
      expect(f.outputSchema).toBeUndefined();
    }
  });
});

/* ---------------- Em casa ---------------- */
const FS = [
  { id: 'f1', title: 'Ovos', quantity: '30', uses: 5, stock: 1, stock_at: '2026-12-01T10:00:00Z' },
  { id: 'f2', title: 'Café', quantity: null, uses: 3, stock: 0, stock_at: '2026-12-05T10:00:00Z' },
  { id: 'f3', title: 'Arroz', quantity: '5 kg', uses: 2, stock: 2, stock_at: null },
  { id: 'f4', title: 'Leite', quantity: null, uses: 1, stock: 0, stock_at: '2026-11-01T10:00:00Z' },
  { id: 'f5', title: 'Sabão', quantity: null, uses: 0, repeat_ask: false }, // só o "Agora não": fica de fora
  { id: 'f6', title: 'Feijão', quantity: null, uses: 4, stock: 1, stock_at: '2026-12-02T10:00:00Z', repeat_days: 15 },
];
const LISTA = [{ title: 'feijao', checked: false }, { title: 'Pão', checked: false }, { title: 'Café', checked: true }];
const IDAS = [{ id: 'p1', purchased_on: '2026-11-20' }, { id: 'p2', purchased_on: '2026-12-03' }];
const ITENS = [{ purchase_id: 'p1', title: 'Leite' }, { purchase_id: 'p2', title: 'Leite' }, { purchase_id: 'p1', title: 'Ovos' }];

describe('Em casa (shopping_templates)', () => {
  test('a mesma ordem e o mesmo estoque do app (emCasa, estoqueDoFrequente)', () => {
    const meu = M.emCasaDe(FS, LISTA, ITENS, IDAS).map((l: { f: { id: string }; nivel: number; naLista: boolean }) => [l.f.id, l.nivel, l.naLista]);
    const app = emCasa(FS as never, LISTA as never, ITENS as never, IDAS as never).map(l => [l.f.id, l.nivel, l.naLista]);
    expect(meu).toEqual(app);
    for (const f of FS) expect(M.estoqueDoFrequente(f, ITENS, IDAS)).toBe(estoqueDoApp(f as never, ITENS as never, IDAS as never));
    expect(meu.map((x: unknown[]) => x[0])).not.toContain('f5');
    // o leite acabou em novembro, mas foi comprado depois: volta para "tem"
    expect(M.estoqueDoFrequente(FS[3], ITENS, IDAS)).toBe(2);
  });
  test('a estrutura diz o que está acabando fora da lista', () => {
    const s = M.estruturaDeEmCasa(M.emCasaDe(FS, LISTA, ITENS, IDAS));
    expect(s.acabando.sort()).toEqual(['Café', 'Ovos']);
    expect(s.produtos.find((p: { nome: string }) => p.nome === 'Feijão')).toEqual({ nome: 'Feijão', quantidade: null, estoque: 'acabando', na_lista: true, repete_a_cada_dias: 15 });
  });
  const L = () => M.emCasaDe(FS, LISTA, ITENS, IDAS);
  test('sem confirmado=true não faz nada', () => {
    expect(M.lerMudarEmCasa({ acao: 'apagar', itens: ['Ovos'] }, L())).toHaveProperty('erro');
  });
  test('criar não repete o que já existe (sem acento e plural)', () => {
    expect(M.lerMudarEmCasa({ acao: 'criar', itens: ['ovo', 'Azeite', 'azeite'], confirmado: true }, L())).toEqual({ acao: 'criar', novos: [{ title: 'Azeite', quantity: null }], ja: ['Ovos'] });
    expect(M.lerMudarEmCasa({ acao: 'criar', itens: ['A', 'B'], quantidade: '2', confirmado: true }, L())).toHaveProperty('erro');
  });
  test('editar para acabou põe na lista só o que não está nela', () => {
    const r = M.lerMudarEmCasa({ acao: 'editar', itens: ['Arroz', 'Feijao', 'Mel'], estoque: 'acabou', confirmado: true }, L());
    expect(r.nivel).toBe(0);
    expect(r.muda.map((f: { title: string }) => f.title)).toEqual(['Arroz', 'Feijão']);
    expect(r.paraLista.map((f: { title: string }) => f.title)).toEqual(['Arroz']);
    expect(r.fora).toEqual(['Mel']);
    expect(M.lerMudarEmCasa({ acao: 'editar', itens: ['Arroz'], estoque: 'cheio', confirmado: true }, L())).toHaveProperty('erro');
  });
  test('pôr na lista sem itens leva os que estão acabando (o botão do app)', () => {
    const r = M.lerMudarEmCasa({ acao: 'por_na_lista', confirmado: true }, L());
    expect(r.paraLista.map((f: { title: string }) => f.title).sort()).toEqual(['Café', 'Ovos']);
    expect(M.lerMudarEmCasa({ acao: 'por_na_lista', itens: ['Feijão'], confirmado: true }, L())).toMatchObject({ paraLista: [], ja: ['Feijão'] });
    expect(M.lerMudarEmCasa({ acao: 'apagar', itens: ['Nada disso'], confirmado: true }, L())).toHaveProperty('erro');
  });
  test('a linha da lista é a do anotarItem do app', () => {
    expect(M.linhaDaLista(FS[0], CASA, EU)).toEqual({ household_id: CASA, title: 'Ovos', quantity: '30', added_by: EU, checked: false, checked_at: null, price: null });
  });
});

/* ---------------- bolsos ---------------- */
describe('bolsos (pockets)', () => {
  test('o nome do bolso novo é o mesmo do app', () => {
    for (const t of ['empresa', '  viagem  de   férias ', 'Casa', 'PESSOAL', 'tudo', '', 'x'.repeat(40), 'Reforma']) expect(M.nomeDoBolsoNovo(t)).toEqual(nomeDoBolsoDoApp(t));
  });
  test('o plano e o limite são os do app (Grátis: nenhum bolso além de Pessoal e Casa)', () => {
    const planos = [
      [],
      [{ user_id: EU, until: '2027-01-01T00:00:00Z', lifetime: false }],
      [{ user_id: ANA, until: null, lifetime: true }],
      [{ user_id: ANA, until: null, lifetime: true, casa: false }], // o Só Eu de outra pessoa não vale
      [{ user_id: EU, until: '2026-01-01T00:00:00Z', lifetime: false }], // vencido
    ];
    for (const p of planos) {
      const meu = M.planoDe(EU, p, AGORA);
      expect(meu).toBe(planoDoApp(EU, p as never));
      for (const ligados of [true, false]) expect(M.limiteDeBolsos(ligados, meu)).toBe(limite('bolsos', ligados, meu));
    }
    expect(M.limiteDeBolsos(true, 'free')).toBe(0);
  });
  test('a lista junta os de pockets e os que moram nos itens', () => {
    expect(M.bolsosDaPessoa([{ name: 'Viagem' }], [{ private: true, pocket: 'Empresa' }, { private: false, pocket: 'Casa?' }, { private: true, pocket: null }])).toEqual(['Empresa', 'Viagem']);
  });
  const BS = ['Empresa', 'Viagem'];
  test('Pessoal, Casa e Todos não mudam de nome nem saem', () => {
    for (const b of ['Pessoal', 'casa', 'Todos', 'Tudo']) {
      expect(M.lerMudarBolso({ acao: 'renomear', bolso: b, nome: 'Outro', confirmado: true }, BS)).toHaveProperty('erro');
      expect(M.lerMudarBolso({ acao: 'apagar', bolso: b, confirmado: true }, BS)).toHaveProperty('erro');
    }
    expect(M.lerMudarBolso({ acao: 'criar', nome: 'todos', confirmado: true }, BS)).toHaveProperty('erro');
    expect(M.lerMudarBolso({ acao: 'renomear', bolso: 'Empresa', nome: 'casa', confirmado: true }, BS)).toHaveProperty('erro');
  });
  test('criar, renomear (junta com o que existe) e apagar', () => {
    expect(M.lerMudarBolso({ acao: 'criar', nome: 'reforma', confirmado: true }, BS)).toEqual({ acao: 'criar', nome: 'Reforma' });
    expect(M.lerMudarBolso({ acao: 'criar', nome: 'empresa', confirmado: true }, BS)).toHaveProperty('erro');
    expect(M.lerMudarBolso({ acao: 'renomear', bolso: 'empresa', nome: 'trabalho', confirmado: true }, BS)).toEqual({ acao: 'renomear', velho: 'Empresa', novo: 'Trabalho', junta: false });
    expect(M.lerMudarBolso({ acao: 'renomear', bolso: 'Empresa', nome: 'viagem', confirmado: true }, BS)).toEqual({ acao: 'renomear', velho: 'Empresa', novo: 'Viagem', junta: true });
    expect(M.lerMudarBolso({ acao: 'apagar', bolso: 'Viagem', confirmado: true }, BS)).toEqual({ acao: 'apagar', velho: 'Viagem' });
    expect(M.lerMudarBolso({ acao: 'apagar', bolso: 'Lazer', confirmado: true }, BS)).toHaveProperty('erro');
    expect(M.lerMudarBolso({ acao: 'apagar', bolso: 'Viagem' }, BS)).toHaveProperty('erro');
  });
});

/* ---------------- votações ---------------- */
const MEMBROS = [{ user_id: EU, role: 'admin' }, { user_id: ANA, role: 'admin' }, { user_id: BIA, role: 'dependent' }];
const TAREFAS = [
  { id: 't1', title: 'Lavar o carro', private: false, status: 'open', created_by: ANA },
  { id: 't2', title: 'Regar', private: false, status: 'open', created_by: EU },
  { id: 't3', title: 'Diário', private: true, status: 'open', created_by: ANA },
  { id: 't4', title: 'Varrer', private: false, status: 'open', created_by: ANA },
];
const V = (o: Record<string, unknown>) => ({ id: 'v1', kind: 'task', task_id: 't1', created_by: ANA, yes_ids: [ANA], no_ids: [], status: 'open', created_at: '2026-12-09T10:00:00Z', ends_at: '2026-12-11T10:00:00Z', change: null, ...o });
const VOTOS = [
  V({}),
  V({ id: 'v2', task_id: 't4', created_by: EU, yes_ids: [EU] }),
  V({ id: 'v3', kind: 'goal', task_id: null }), // a do desafio está fora de vista (DEC-M-035)
  V({ id: 'v4', ends_at: '2026-12-09T10:00:00Z' }), // vencida
];
const ctxApp = (eu: string): CtxCasa => ({ eu, hoje: HOJE, agora: AGORA, info: {} as never, membros: MEMBROS as never, tarefas: TAREFAS as never, conclusoes: [], metas: {}, votos: VOTOS as never });

describe('votações da casa', () => {
  test('as abertas, a vez e quem pode propor são os do app (com o placar fora de vista)', () => {
    expect(M.votosAbertos(VOTOS, MEMBROS, AGORA).map((v: { id: string }) => v.id)).toEqual(votosDoApp(ctxApp(EU), false).map(v => v.id));
    for (const eu of [EU, ANA, BIA]) for (const v of VOTOS) expect(M.minhaVez(v, eu, MEMBROS)).toBe(minhaVezDoApp(ctxApp(eu), v as never));
    for (const eu of [EU, ANA, BIA])
      for (const t of TAREFAS) expect(M.podeProporTirar(t, eu, MEMBROS, M.votosAbertos(VOTOS, MEMBROS, AGORA))).toBe(podeProporDoApp(ctxApp(eu), t as never));
  });
  test('a lista para a IA tem o nome de quem pediu, nunca o id', () => {
    const vs = M.votacoesDe(VOTOS, MEMBROS, TAREFAS, EU, new Map([[ANA, 'Ana']]), AGORA, 'America/Sao_Paulo');
    expect(vs).toEqual([
      { id: 'v1', o_que: 'Ana pediu para tirar “Lavar o carro”', fecha: '2026-12-11', sua_vez: true, seu_voto: null, pode_cancelar: false },
      { id: 'v2', o_que: 'Você pediu para tirar “Varrer”', fecha: '2026-12-11', sua_vez: false, seu_voto: 'sim', pode_cancelar: true },
    ]);
    expect(JSON.stringify(vs)).not.toContain(ANA);
  });
  const ID1 = '55555555-5555-4555-8555-555555555555', ID2 = '66666666-6666-4666-8666-666666666666';
  const VS = [V({ id: ID1 }), V({ id: ID2, task_id: 't4', created_by: EU, yes_ids: [EU] })];
  test('votar só na dos outros, uma vez, e só responsável; cancelar só a sua', () => {
    expect(M.lerMudarVotacao({ acao: 'votar_sim', votacao_id: ID1, confirmado: true }, VS, MEMBROS, EU, AGORA)).toEqual({ acao: 'votar', id: ID1, sim: true });
    expect(M.lerMudarVotacao({ acao: 'votar_nao', votacao_id: ID2, confirmado: true }, VS, MEMBROS, EU, AGORA)).toHaveProperty('erro'); // a sua
    expect(M.lerMudarVotacao({ acao: 'votar_sim', votacao_id: ID1, confirmado: true }, VS, MEMBROS, BIA, AGORA)).toHaveProperty('erro'); // dependente
    expect(M.lerMudarVotacao({ acao: 'votar_sim', votacao_id: ID1, confirmado: true }, [V({ id: ID1, yes_ids: [ANA, EU] })], MEMBROS, EU, AGORA)).toHaveProperty('erro'); // já votou
    expect(M.lerMudarVotacao({ acao: 'cancelar', votacao_id: ID1, confirmado: true }, VS, MEMBROS, EU, AGORA)).toHaveProperty('erro'); // de outra pessoa
    expect(M.lerMudarVotacao({ acao: 'cancelar', votacao_id: ID2, confirmado: true }, VS, MEMBROS, EU, AGORA)).toEqual({ acao: 'cancelar', id: ID2 });
    expect(M.lerMudarVotacao({ acao: 'votar_sim', votacao_id: ID1 }, VS, MEMBROS, EU, AGORA)).toHaveProperty('erro'); // sem confirmado
    expect(M.lerMudarVotacao({ acao: 'propor_tirar', tarefa_id: 'x', confirmado: true }, VS, MEMBROS, EU, AGORA)).toHaveProperty('erro');
  });
});

/* ---------------- cômodos ---------------- */
describe('cômodos', () => {
  test('os de fábrica são os do app e quem mexe é o responsável ou o dependente com a chave da casa', () => {
    expect(M.COMODOS_DE_FABRICA).toEqual(COMODOS_PADRAO);
    expect(M.comodosCheios(null)).toEqual(COMODOS_PADRAO);
    expect(M.podeMexerNaCasa({ user_id: EU, role: 'admin' })).toBe(true);
    expect(M.podeMexerNaCasa({ user_id: BIA, role: 'dependent' })).toBe(false);
    expect(M.podeMexerNaCasa({ user_id: BIA, role: 'dependent', perms: { house: true } })).toBe(true);
    expect(M.podeMexerNaCasa(null)).toBe(false);
  });
  const R = [{ id: 'cozinha', e: '🍳', n: 'Cozinha' }, { id: 'abc123', n: 'Quarto da Ana', i: 'cama' }];
  test('adicionar dá um id que o banco aceita e não repete nome', () => {
    const r = M.lerMudarComodos({ acao: 'adicionar', comodos: ['Escritório', 'cozinha', 'Escritório'], confirmado: true }, R);
    expect(r.lista).toHaveLength(3);
    expect(r.lista[2].n).toBe('Escritório');
    expect(r.lista[2].id).toMatch(/^[a-z0-9]{1,12}$/);
    expect(r.lista[0]).toEqual(R[0]); // o emoji e o ícone ficam
    expect(M.lerMudarComodos({ acao: 'adicionar', comodos: ['Cozinha'], confirmado: true }, R)).toHaveProperty('erro');
    const vinte = Array.from({ length: 20 }, (_, i) => ({ id: `c${i}`, n: `C${i}` }));
    expect(M.lerMudarComodos({ acao: 'adicionar', comodos: ['Outro'], confirmado: true }, vinte)).toHaveProperty('erro');
  });
  test('renomear e tirar pelo nome (sem acento nem maiúscula)', () => {
    expect(M.lerMudarComodos({ acao: 'renomear', comodos: ['quarto da ana'], nome: 'Quarto da Bia', confirmado: true }, R).lista[1]).toEqual({ id: 'abc123', n: 'Quarto da Bia', i: 'cama' });
    expect(M.lerMudarComodos({ acao: 'renomear', comodos: ['Quarto da Ana'], nome: 'COZINHA', confirmado: true }, R)).toHaveProperty('erro');
    expect(M.lerMudarComodos({ acao: 'tirar', comodos: ['cozinha'], confirmado: true }, R).lista).toEqual([R[1]]);
    expect(M.lerMudarComodos({ acao: 'tirar', comodos: ['Garagem'], confirmado: true }, R)).toHaveProperty('erro');
    expect(M.lerMudarComodos({ acao: 'tirar', comodos: ['Cozinha'] }, R)).toHaveProperty('erro');
  });
});

/* ---------------- resumo ---------------- */
const meioDia = (d: string) => `${d}T15:00:00.000Z`; // o mesmo dia em qualquer fuso do Brasil e no do Jest
const diaDe = (iso: string) => iso.slice(0, 10);
const CONCL = [
  { id: 'c1', task_id: 't1', title: 'Lixo', user_id: EU, completed_at: meioDia('2026-12-07'), on_time: true, private: false },
  { id: 'c2', task_id: 't1', title: 'Lixo', user_id: ANA, completed_at: meioDia('2026-12-08'), on_time: false, private: false },
  { id: 'c3', task_id: 't9', title: 'Louça', user_id: EU, completed_at: meioDia('2026-12-09'), on_time: true, private: false },
  { id: 'c4', task_id: 't8', title: 'Diário', user_id: EU, completed_at: meioDia('2026-12-09'), on_time: true, private: true },
  { id: 'c5', task_id: 't1', title: 'Lixo', user_id: ANA, completed_at: meioDia('2026-12-01'), on_time: true, private: false },
];
const ABERTAS = [
  { id: 'a1', household_id: CASA, title: 'Varrer', due_date: '2026-12-08', due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null },
  { id: 'a2', household_id: CASA, title: 'Só minha', due_date: '2026-12-08', due_time: null, status: 'open', assigned_to: null, private: true, recurrence_days: null },
];
const MORADORES = [{ user_id: EU, display_name: 'Eu' }, { user_id: ANA, display_name: 'Ana' }];
const SEMANA = { tipo: 'semana' as const, de: '2026-12-07', ate: '2026-12-13' };

describe('resumo', () => {
  test('o período: semana de segunda a domingo e o mês, terminando hoje no de agora', () => {
    expect(M.periodoDe(undefined, HOJE)).toEqual({ tipo: 'semana', de: '2026-12-07', ate: HOJE });
    expect(M.periodoDe('semana_passada', HOJE)).toEqual({ tipo: 'semana', de: '2026-11-30', ate: '2026-12-06' });
    expect(M.periodoDe('este_mes', HOJE)).toEqual({ tipo: 'mes', de: '2026-12-01', ate: HOJE });
    expect(M.periodoDe('mes_passado', '2026-01-15')).toEqual({ tipo: 'mes', de: '2025-12-01', ate: '2025-12-31' });
    expect(M.periodoDe('semana_passada', '2026-12-07')).toEqual({ tipo: 'semana', de: '2026-11-30', ate: '2026-12-06' }); // segunda
    expect(M.periodoDe('ano', HOJE)).toHaveProperty('erro');
  });
  test('as tarefas são as do resumo do app (em dia e quem fez)', () => {
    const app = { tarefas: ABERTAS, conclusoes: CONCL, contas: [], pagamentos: [], idas: [], membros: MORADORES } as never;
    const meu = M.tarefasNoPeriodo(CONCL, ABERTAS, MORADORES.map(m => ({ user_id: m.user_id, nome: m.display_name })), SEMANA, HOJE, diaDe);
    const em = emDiaNoPeriodo(app, SEMANA, HOJE), quem = quemFezNoPeriodo(app, SEMANA);
    expect({ feitas: meu.feitas, no_prazo: meu.no_prazo, atrasadas: meu.atrasadas, pct: meu.em_dia_pct }).toEqual({ feitas: em.feitas, no_prazo: em.noPrazo, atrasadas: em.atrasadas, pct: em.pct });
    expect(meu.por_morador.map((p: { nome: string; feitas: number; no_prazo: number }) => [p.nome, p.feitas, p.no_prazo])).toEqual(quem.pessoas.map(p => [p.nome, p.n, p.noPrazo]));
    expect(meu.mais_feita).toBe(quem.maisFeita?.titulo ?? null);
  });
  test('as contas que venceram são as do app; o pago sai por tipo', () => {
    const contas = [
      { id: 'b1', title: 'Luz', due_day: 8, private: false, recurring: true, active: true, start_month: '2026-01-01', category: null },
      { id: 'b2', title: 'Internet', due_day: 9, private: false, recurring: true, active: true, start_month: '2026-01-01', category: 'Internet' },
      { id: 'b3', title: 'Aluguel', due_day: 12, private: false, recurring: true, active: true, start_month: '2026-01-01', category: null },
      { id: 'b4', title: 'Academia', due_day: 8, private: true, recurring: true, active: true, start_month: '2026-01-01', category: null },
      { id: 'b5', title: 'Condomínio', due_day: 10, private: false, recurring: false, month: '2026-12-01', active: true, category: null },
    ];
    const pgs = [
      { id: 'x1', bill_id: 'b1', month: '2026-12-01', amount: 200, paid: true, paid_by: EU, paid_on: '2026-12-07' },
      { id: 'x2', bill_id: 'b2', month: '2026-12-01', amount: 100, paid: true, paid_by: ANA, paid_on: '2026-12-11' },
      { id: 'x3', bill_id: 'b4', month: '2026-12-01', amount: 90, paid: true, paid_by: EU, paid_on: '2026-12-08' },
      { id: 'x4', bill_id: 'b5', month: '2026-12-01', amount: 500, paid: false, paid_by: null, paid_on: null, left_unpaid: true },
    ];
    const meu = M.contasDoPeriodo(contas, pgs, SEMANA);
    const app = contasNoPeriodo({ tarefas: [], conclusoes: [], contas, pagamentos: pgs, idas: [], membros: MORADORES } as never, SEMANA);
    expect({ venceram: meu.venceram, pagas: meu.pagas, no_prazo: meu.no_prazo }).toEqual({ venceram: app.total, pagas: app.pagas, no_prazo: app.noPrazo });
    expect(meu.pago).toBe(390);
    expect(meu.por_tipo).toEqual([{ tipo: 'Energia', total: 200 }, { tipo: 'Internet', total: 100 }, { tipo: 'Outros', total: 90 }]);
  });
  test('o mercado é o do app (sem as compras de outro bolso), com o total', () => {
    const idas = [
      { id: 'p1', purchased_on: '2026-12-08', store: 'Mercado A', total: 150.5, item_count: 3, private: false, created_by: EU, priced_count: 3 },
      { id: 'p2', purchased_on: '2026-12-09', store: 'Mercado B', total: 80, item_count: 2, private: false, created_by: ANA, priced_count: 2 },
      { id: 'p3', purchased_on: '2026-12-09', store: 'Loja', total: 999, item_count: 1, private: true, created_by: EU, priced_count: 1 },
    ];
    const itens = [{ purchase_id: 'p1', title: 'Leite' }, { purchase_id: 'p2', title: 'Leite' }, { purchase_id: 'p1', title: 'Pão' }, { purchase_id: 'p3', title: 'Tênis' }];
    const meu = M.mercadoDoPeriodo(idas, itens, SEMANA);
    const app = mercadoNoPeriodo({ tarefas: [], conclusoes: [], contas: [], pagamentos: [], idas, membros: [], itensIdas: itens } as never, SEMANA);
    expect({ idas: meu.idas, itens: meu.itens, lojas: meu.lojas, mais: meu.mais_comprados }).toEqual({ idas: app.idas, itens: app.itens, lojas: app.lojas, mais: app.maisComprados });
    expect(meu.total).toBe(230.5);
  });
  test('gastos por tipo e a constância (o dia conta como na Constância do app)', () => {
    expect(M.gastosDoPeriodo([{ title: 'Uber', amount: 20, category: null, day: '2026-12-08' }, { title: 'Pizza', amount: 50.1, category: 'Lazer', day: '2026-12-09' }, { title: 'Velho', amount: 9, category: null, day: '2026-12-01' }], SEMANA))
      .toEqual({ total: 70.1, por_tipo: [{ tipo: 'Lazer', total: 50.1 }, { tipo: expect.any(String), total: 20 }] });
    const habitos = [{ id: 'g1', title: 'Água', kind: 'water' }, { id: 'g2', title: 'Parar de fumar', kind: 'quit' }];
    const regs = [
      { goal_id: 'g1', on_day: '2026-12-07', user_id: EU }, { goal_id: 'g1', on_day: '2026-12-10', user_id: EU },
      { goal_id: 'g2', on_day: '2026-12-11', user_id: EU }, { goal_id: 'g1', on_day: '2026-12-11', user_id: ANA },
    ];
    const meu = M.habitosDoPeriodo(habitos, regs, CONCL, EU, SEMANA, diaDe);
    const app = dadosDaConstancia(habitos as never, { eu: EU, hoje: HOJE, entradas: regs, conclusoes: CONCL } as never);
    const dias = Array.from({ length: 7 }, (_, i) => `2026-12-${String(7 + i).padStart(2, '0')}`);
    expect(meu.dias_com_algo).toBe(dias.filter(d => app.feitos(d) > 0).length);
    expect(meu.dias).toBe(7);
    expect(meu.lista).toEqual([{ titulo: 'Água', dias_com_registro: 2, constancia_pct: 29 }, { titulo: 'Parar de fumar', dias_com_registro: 1, constancia_pct: 14 }]);
  });
});

/* ---------------- o executor com um Supabase falso ---------------- */
type Linha = Record<string, unknown>;
type Filtro = (r: Linha) => boolean;
function bancoFalso(tabelas: Record<string, Linha[]>, rpcs: Record<string, (a: Linha) => { data: unknown; error: unknown }> = {}) {
  const log: { tabela: string; op: string; valor?: unknown }[] = [];
  const rpcLog: { nome: string; args: Linha }[] = [];
  let seq = 0;
  class Q {
    op = 'select';
    valor: unknown;
    fs: Filtro[] = [];
    um: 'maybe' | 'single' | null = null;
    constructor(public tabela: string) {}
    select() { return this; }
    insert(v: unknown) { this.op = 'insert'; this.valor = v; return this; }
    update(v: unknown) { this.op = 'update'; this.valor = v; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(c: string, v: unknown) { this.fs.push(r => r[c] === v); return this; }
    in(c: string, v: unknown[]) { this.fs.push(r => v.includes(r[c])); return this; }
    gte(c: string, v: string) { this.fs.push(r => String(r[c]) >= v); return this; }
    lte(c: string, v: string) { this.fs.push(r => String(r[c]) <= v); return this; }
    lt(c: string, v: string) { this.fs.push(r => String(r[c]) < v); return this; }
    not(c: string, _op: string, _v: null) { this.fs.push(r => r[c] != null); return this; }
    or(s: string) {
      const ps = s.split(',').map(x => x.split('.'));
      this.fs.push(r => ps.some(([c, op, v]) => (op === 'is' ? r[c] == null : r[c] === v)));
      return this;
    }
    order() { return this; }
    limit() { return this; }
    maybeSingle() { this.um = 'maybe'; return this; }
    single() { this.um = 'single'; return this; }
    then(ok: (x: { data: unknown; error: unknown }) => unknown) {
      const t = (tabelas[this.tabela] ??= []);
      const bate = (r: Linha) => this.fs.every(f => f(r));
      let data: unknown;
      if (this.op === 'insert') {
        const novos = (Array.isArray(this.valor) ? this.valor : [this.valor]).map(x => ({ id: `novo${++seq}`, ...(x as Linha) }));
        t.push(...novos);
        data = novos;
      } else if (this.op === 'update') {
        data = t.filter(bate).map(r => Object.assign(r, this.valor));
      } else if (this.op === 'delete') {
        data = t.filter(bate);
        tabelas[this.tabela] = t.filter(r => !bate(r));
      } else data = t.filter(bate);
      if (this.op !== 'select') log.push({ tabela: this.tabela, op: this.op, valor: this.valor });
      if (this.um) data = (data as Linha[])[0] ?? null;
      return Promise.resolve({ data, error: null }).then(ok);
    }
  }
  const db = {
    from: (t: string) => new Q(t),
    rpc: (nome: string, args: Linha = {}) => {
      rpcLog.push({ nome, args });
      return Promise.resolve(rpcs[nome] ? rpcs[nome](args) : { data: null, error: { message: 'sem função' } });
    },
  };
  return { db, log, rpcLog, tabelas };
}
const ctx = (b: ReturnType<typeof bancoFalso>) => ({ db: b.db, eu: EU, casa: CASA, casas: [{ id: CASA, name: 'Casa' }], hoje: HOJE, tz: 'America/Sao_Paulo', cliente: 'teste' });
const base = (mais: Record<string, Linha[]> = {}) => ({
  members: [{ household_id: CASA, user_id: EU, display_name: 'Eu', role: 'admin', perms: null }, { household_id: CASA, user_id: ANA, display_name: 'Ana', role: 'admin', perms: null }],
  h2_registro: [],
  ...mais,
});
const textoDe = (r: { content: { text: string }[] }) => r.content[0].text;

describe('chamarCasa', () => {
  test('nome de outro bloco devolve null (segue para o executar.ts)', async () => {
    expect(await M.chamarCasa(ctx(bancoFalso({})), 'ver_dia', {})).toBeNull();
  });
  test('Em casa: ler e marcar "acabou" põe na lista, conta o uso e registra', async () => {
    const b = bancoFalso(base({
      shopping_templates: FS.map(f => ({ ...f, household_id: CASA })),
      shopping_items: LISTA.map((x, i) => ({ id: `s${i}`, household_id: CASA, ...x })),
      purchases: [], purchase_items: [],
    }));
    const v = await M.chamarCasa(ctx(b), 'ver_em_casa', {});
    expect(v.isError).toBe(false);
    expect(v.structuredContent.acabando).toContain('Ovos');
    const r = await M.chamarCasa(ctx(b), 'mudar_em_casa', { acao: 'editar', itens: ['Arroz'], estoque: 'acabou', confirmado: true });
    expect(r.isError).toBe(false);
    expect(textoDe(r)).toContain('Na lista: Arroz');
    expect(b.tabelas.shopping_items.find(i => i.title === 'Arroz')).toMatchObject({ quantity: '5 kg', added_by: EU, checked: false });
    expect(b.tabelas.shopping_templates.find(f => f.id === 'f3')).toMatchObject({ stock: 0, uses: 3 });
    expect(b.tabelas.h2_registro).toHaveLength(1);
    const sem = await M.chamarCasa(ctx(b), 'mudar_em_casa', { acao: 'apagar', itens: ['Arroz'] });
    expect(sem.isError).toBe(true);
    expect(b.tabelas.shopping_templates.some(f => f.id === 'f3')).toBe(true);
  });
  const comBolsos = (planos: Linha[], flags: Linha = { planos: true }) => bancoFalso(base({
    pockets: [{ id: 'k1', household_id: CASA, user_id: EU, name: 'Empresa', income: 3000, currency: null }],
    expenses: [
      { id: 'e1', household_id: CASA, user_id: EU, private: true, pocket: 'Empresa' },
      { id: 'e2', household_id: CASA, user_id: ANA, private: true, pocket: 'Empresa' }, // de outra pessoa: não muda
      { id: 'e3', household_id: CASA, user_id: EU, private: true, pocket: 'Viagem' },
    ],
    bills: [{ id: 'b1', household_id: CASA, created_by: EU, private: true, pocket: 'Empresa' }, { id: 'b2', household_id: CASA, created_by: null, private: true, pocket: 'Empresa' }],
    income_extras: [], purchases: [],
    user_plans: planos, app_config: [{ key: 'flags', value: flags }],
  }));
  test('bolso novo no Grátis é recusado; no Plus, cria', async () => {
    const b = comBolsos([]);
    const r = await M.chamarCasa(ctx(b), 'mudar_bolso', { acao: 'criar', nome: 'Reforma', confirmado: true });
    expect(r.isError).toBe(true);
    expect(textoDe(r)).toContain('Plus');
    expect(b.tabelas.pockets).toHaveLength(1);
    const v = await M.chamarCasa(ctx(b), 'ver_bolsos', {});
    expect(v.structuredContent).toEqual({ fixos: ['Pessoal', 'Casa'], criados: [{ nome: 'Empresa', renda: 3000, itens: 3 }, { nome: 'Viagem', renda: null, itens: 1 }], pode_criar: false });
    const p = comBolsos([{ user_id: EU, until: null, lifetime: true }]);
    const ok = await M.chamarCasa(ctx(p), 'mudar_bolso', { acao: 'criar', nome: 'reforma', confirmado: true });
    expect(ok.isError).toBe(false);
    expect(p.tabelas.pockets.map(x => x.name)).toEqual(['Empresa', 'Reforma']);
    // com os planos desligados, sem limite (como o app)
    const d = comBolsos([], { planos: false });
    expect((await M.chamarCasa(ctx(d), 'mudar_bolso', { acao: 'criar', nome: 'Lazer', confirmado: true })).isError).toBe(false);
  });
  test('renomear leva os itens da pessoa junto (nunca some com contas) e Casa não se renomeia', async () => {
    const b = comBolsos([]);
    const r = await M.chamarCasa(ctx(b), 'mudar_bolso', { acao: 'renomear', bolso: 'empresa', nome: 'Trabalho', confirmado: true });
    expect(r.isError).toBe(false);
    expect(b.tabelas.expenses.map(x => x.pocket)).toEqual(['Trabalho', 'Empresa', 'Viagem']);
    expect(b.tabelas.bills.map(x => x.pocket)).toEqual(['Trabalho', 'Trabalho']);
    expect(b.tabelas.pockets[0]).toMatchObject({ name: 'Trabalho', income: 3000 });
    const antes = b.log.length;
    const c = await M.chamarCasa(ctx(b), 'mudar_bolso', { acao: 'renomear', bolso: 'Casa', nome: 'Lar', confirmado: true });
    expect(c.isError).toBe(true);
    expect(b.log.length).toBe(antes);
    const ap = await M.chamarCasa(ctx(b), 'mudar_bolso', { acao: 'apagar', bolso: 'Viagem', confirmado: true });
    expect(textoDe(ap)).toContain('voltaram para o Pessoal');
    expect(b.tabelas.expenses.find(x => x.id === 'e3')).toMatchObject({ pocket: null, private: true });
  });
  test('votações: propor tirar a tarefa de outra pessoa abre a votação; a sua, não', async () => {
    const t = (id: string, dono: string) => ({ id, household_id: CASA, title: `T ${id}`, private: false, status: 'open', created_by: dono });
    const ID_A = '77777777-7777-4777-8777-777777777777', ID_M = '88888888-8888-4888-8888-888888888888', VID = '99999999-9999-4999-8999-999999999999';
    const b = bancoFalso(base({ tasks: [t(ID_A, ANA), t(ID_M, EU)], house_votes: [] }), {
      start_vote: () => ({ data: { id: VID, status: 'open' }, error: null }),
      cast_vote: () => ({ data: { id: VID, status: 'ok', kind: 'task' }, error: null }),
      reward_shop: () => ({ data: { rewards: [{ id: 'r1', title: 'Pizza', cost: 100 }], claims: [{ title: 'Cinema', status: 'wait', user_id: EU }, { title: 'Folga', status: 'ok', user_id: ANA }], balance: 120 }, error: null }),
    });
    const minha = await M.chamarCasa(ctx(b), 'mudar_votacao', { acao: 'propor_tirar', tarefa_id: ID_M, confirmado: true });
    expect(minha.isError).toBe(true);
    expect(b.rpcLog).toHaveLength(0);
    const r = await M.chamarCasa(ctx(b), 'mudar_votacao', { acao: 'propor_tirar', tarefa_id: ID_A, confirmado: true });
    expect(r.isError).toBe(false);
    expect(b.rpcLog[0]).toEqual({ nome: 'start_vote', args: { p_kind: 'task', p_task_id: ID_A, p_change: null } });
    // a votação aberta por outra pessoa: votar chama cast_vote
    b.tabelas.house_votes.push({ id: VID, household_id: CASA, kind: 'task', task_id: ID_A, created_by: ANA, yes_ids: [ANA], no_ids: [], status: 'open', created_at: '2026-12-10T10:00:00Z', ends_at: '2099-01-01T00:00:00Z' });
    const vt = await M.chamarCasa(ctx(b), 'mudar_votacao', { acao: 'votar_sim', votacao_id: VID, confirmado: true });
    expect(textoDe(vt)).toContain('saiu da lista');
    expect(b.rpcLog.at(-1)).toEqual({ nome: 'cast_vote', args: { p_vote_id: VID, p_yes: true } });
    const ver = await M.chamarCasa(ctx(b), 'ver_combinados', {});
    expect(ver.structuredContent.combinados).toEqual([{ titulo: 'Pizza', pontos: 100 }]);
    expect(ver.structuredContent.meus_pedidos).toEqual([{ titulo: 'Cinema', situacao: 'esperando resposta' }]);
    expect(ver.structuredContent.saldo).toBe(120);
    expect(JSON.stringify(ver)).not.toContain(ANA);
  });
  test('cômodos: o dependente sem a chave não muda; o responsável grava a lista inteira', async () => {
    const casa = { id: CASA, rooms: [{ id: 'cozinha', e: '🍳', n: 'Cozinha' }] };
    const dep = bancoFalso(base({ households: [{ ...casa }], members: [{ household_id: CASA, user_id: EU, role: 'dependent', perms: {} }] }));
    expect((await M.chamarCasa(ctx(dep), 'mudar_comodos', { acao: 'adicionar', comodos: ['Sala'], confirmado: true })).isError).toBe(true);
    expect(dep.log).toHaveLength(0);
    const adm = bancoFalso(base({ households: [{ ...casa }] }));
    const r = await M.chamarCasa(ctx(adm), 'mudar_comodos', { acao: 'adicionar', comodos: ['Sala de jogos'], confirmado: true });
    expect(r.isError).toBe(false);
    const rooms = adm.tabelas.households[0].rooms as { id: string; n: string; e?: string }[];
    expect(rooms[0]).toEqual({ id: 'cozinha', e: '🍳', n: 'Cozinha' });
    expect(rooms[1].n).toBe('Sala de jogos');
  });
  test('resumo numa chamada só, com os números do período', async () => {
    const b = bancoFalso(base({
      completions: CONCL.map(x => ({ ...x, household_id: CASA })),
      tasks: ABERTAS,
      bills: [{ id: 'b1', household_id: CASA, title: 'Luz', due_day: 8, private: false, recurring: true, active: true, start_month: '2026-01-01', category: null }],
      bill_payments: [{ household_id: CASA, bill_id: 'b1', month: '2026-12-01', amount: 200, paid: true, paid_on: '2026-12-07', left_unpaid: false }],
      expenses: [{ household_id: CASA, title: 'Uber', amount: 20, category: 'Transporte', day: '2026-12-08' }],
      purchases: [{ id: 'p1', household_id: CASA, purchased_on: '2026-12-08', store: 'A', total: 100, item_count: 2, private: false }],
      purchase_items: [{ purchase_id: 'p1', title: 'Leite' }],
      goals: [{ id: 'g1', household_id: CASA, title: 'Água', kind: 'water', status: 'active' }],
      goal_entries: [{ goal_id: 'g1', on_day: '2026-12-08', user_id: EU }],
    }));
    const r = await M.chamarCasa(ctx(b), 'ver_resumo', {});
    expect(r.isError).toBe(false);
    const s = r.structuredContent;
    expect(s.de).toBe('2026-12-07');
    expect(s.tarefas).toMatchObject({ feitas: 3, no_prazo: 2, atrasadas: 1 });
    expect(s.tarefas.por_morador.map((p: { nome: string }) => p.nome)).toEqual(['você', 'Ana']);
    expect(s.contas).toMatchObject({ venceram: 1, pagas: 1, no_prazo: 1, pago: 200 });
    expect(s.gastos.total).toBe(20);
    expect(s.mercado).toMatchObject({ idas: 1, total: 100, mais_comprados: ['Leite'] });
    expect(s.habitos.lista).toEqual([{ titulo: 'Água', dias_com_registro: 1, constancia_pct: 25 }]);
    expect(JSON.stringify(s)).not.toContain(ANA);
    expect(b.log).toHaveLength(0); // leitura não grava nada
  });
});
