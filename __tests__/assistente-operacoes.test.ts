/* Homya 2.0 — da proposta às operações revisáveis: compromisso nunca se move, nada sem ferramenta conhecida, ref sem item vira pergunta. */
import { planejarDia, type ItemDia } from '../src/dados/regras/assistente/planejador';
import { operacoesDoDia, operacoesDiretas, amanhaDe } from '../src/dados/regras/assistente/operacoes';
import { FERRAMENTAS } from '../supabase/functions/assistente/contrato';

const h = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
const item = (id: string, x: Partial<ItemDia>): ItemDia => ({ id, origem: 'tarefa', titulo: id, duracao: 30, rigido: false, prioridade: 2, feito: false, ...x });

test('replanejar: mover, adiar, adicionar imprevisto; tudo com ferramenta da lista', () => {
  const itens = [
    item('t-estudo', { titulo: 'Estudar', inicio: h('14:00'), duracao: 60 }),
    item('a-treino', { titulo: 'Treino', origem: 'atividade', inicio: h('10:00'), duracao: 60, minimo: 15, atividade: { plano: 'p', id: 'treino', revisao: 1, versao: 0, excecaoAtiva: false, hora: '10:00', duracao: 60 } }),
    item('t-armario', { titulo: 'Arrumar armário', prioridade: 3, duracao: 90 }),
  ];
  const p = planejarDia({ data: '2026-12-02', agora: h('08:00'), inicio: h('07:00'), fim: h('22:00'), itens }, { sonoHoras: 4, imprevistos: [{ inicio: '14:00', duracaoMin: 120, titulo: 'Banco' }] });
  const r = operacoesDoDia(p, itens);
  expect(r.operacoes.map(o => o.frase)).toEqual([
    'Adicionar "Banco" às 14:00 (protegido)',
    'Ajustar "Treino" somente hoje · 10:00 · 15 min',
    'Passar "Arrumar armário" para amanhã (descanso)',
    'Mover "Estudar" para 16:10',
  ]);
  expect(r.operacoes.every(o => o.ferramenta in FERRAMENTAS && o.aprovarPorPadrao)).toBe(true);
  expect(r.observacoes.join(' ')).toMatch(/dirigir/);
});

test('virada de mês e ano no "amanhã"', () => {
  expect(amanhaDe('2026-12-31')).toBe('2027-01-01');
});

test('intenções diretas: ref desconhecida pergunta; tipos errados não viram ação', () => {
  const refs = new Map<string, { id: string; titulo: string; origem: 'compra' | 'plano'; revisao?: number }>([
    ['r1', { id: 'c-1', titulo: 'Lençol', origem: 'compra' }],
    ['r2', { id: 'p-1', titulo: 'Rotina do quarto', origem: 'plano', revisao: 2 }],
  ]);
  const r = operacoesDiretas([
    { tipo: 'marcar_comprado', ref: 'r1' },
    { tipo: 'pausar_plano', ref: 'r2' },
    { tipo: 'pausar_plano', ref: 'r1' },
    { tipo: 'marcar_comprado', ref: 'r9' },
    { tipo: 'criar_tarefa', titulo: 'Arrumar a sala' },
    { tipo: 'nao_suportado', motivo: 'Não pago contas.' },
  ], refs, '2026-12-02');
  expect(r.operacoes.map(o => [o.ferramenta, o.alvo ?? null])).toEqual([
    ['compra.marcar_comprado', 'c-1'], ['plano.pausar', 'p-1'], ['tarefa.criar', null],
  ]);
  expect(r.operacoes.find(o => o.ferramenta === 'plano.pausar')?.args).toEqual({ revisao: 2 });
  expect(r.perguntas).toHaveLength(2);
  expect(r.naoSuportado).toEqual(['Não pago contas.']);
});

test('tarefa reduzida e com horário novo também é reagendada (revisão do Codex)', () => {
  const itens = [item('t', { inicio: h('14:00'), duracao: 60, minimo: 15 })];
  const p = planejarDia({ data: '2026-12-02', agora: h('08:00'), inicio: h('07:00'), fim: h('22:00'), itens }, { sonoHoras: 4, imprevistos: [{ inicio: '14:00', duracaoMin: 120 }] });
  const r = operacoesDoDia(p, itens);
  const op = r.operacoes.find(o => o.alvo === 't');
  expect(op).toMatchObject({ ferramenta: 'tarefa.reagendar', args: { data: '2026-12-02', duracao: null } });
  expect(op!.args.hora).not.toBe('14:00');
  expect(r.observacoes.some(o => o.includes('versão curta'))).toBe(true);
});


test('atividade sem metadados e plano sem revisão não viram operação', () => {
  const itens = [item('a', { origem: 'atividade', inicio: h('14:00'), duracao: 60 })];
  const p = planejarDia({ data: '2026-12-02', agora: h('08:00'), inicio: h('07:00'), fim: h('22:00'), itens }, { imprevistos: [{ inicio: '14:00', duracaoMin: 120 }] });
  expect(operacoesDoDia(p, itens).operacoes.some(o => o.ferramenta === 'atividade.reagendar')).toBe(false);
  expect(operacoesDiretas([{ tipo: 'pausar_plano', ref: 'r1' }], new Map([['r1', { id: 'p', titulo: 'Plano', origem: 'plano' as const }]]), '2026-12-02').operacoes).toHaveLength(0);
});
