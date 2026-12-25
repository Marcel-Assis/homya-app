/* Hoje junto com o Nivo (DEC-M-241, src/dados/regras/hojeJunto.ts e supabase/functions/homya-mcp/nivo-hoje.ts): o que o Hoje do Homya
   mostra do Nivo, o que o Nivo vê da casa (só o que é da pessoa e de hoje, sem valor), o que o Nivo manda e as portas por POST. */
import { comoMostrar, detalheDoNivo, doNivoHoje, lerNivoHoje, ondeValido, textoDaLinhaDoNivo, type NivoItem } from '../src/dados/regras/hojeJunto';
import { partesDe, RPC_TABELAS, SEM_CONTADOR } from '../src/dados/regras/leitura';
/* entra por require: o tsc do app não lê supabase/functions (só o Deno) */
const H = require('../supabase/functions/homya-mcp/nivo-hoje');
const N = require('../supabase/functions/homya-mcp/nivo');

const EU = 'u-eu';
const OUTRO = 'u-outro';
const HOJE = '2026-12-25';
const NIVO = '9a8b7c6d-5e4f-3a2b-1c0d-9e8f7a6b5c4d';
const ID = '11111111-2222-4333-8444-555555555555';

describe('o bloco Do Nivo no Hoje', () => {
  const item = (x: Partial<NivoItem>): NivoItem => ({ id: 'a', dia: HOJE, titulo: 'Ler', area: null, minutos: null, tipo: 'passo', feito: false, ordem: 0, ...x });
  it('mostra o bloco no Homya e nos dois, só a linha quando o principal é o Nivo, e nada sem ligar', () => {
    expect(comoMostrar(null)).toBeNull();
    expect(comoMostrar({ onde: 'homya' })).toBe('bloco');
    expect(comoMostrar({ onde: 'dois' })).toBe('bloco');
    expect(comoMostrar({ onde: 'nivo' })).toBe('linha');
  });
  it('só os de hoje, na ordem do Nivo, as feitas no fim', () => {
    const l = doNivoHoje([item({ id: 'c', ordem: 2 }), item({ id: 'b', ordem: 1, feito: true }), item({ id: 'a', ordem: 0 }), item({ id: 'x', dia: '2026-12-24' })], HOJE);
    expect(l.map(i => i.id)).toEqual(['a', 'c', 'b']);
  });
  it('o detalhe é o tempo, ou "hábito"', () => {
    expect(detalheDoNivo(item({ minutos: 15 }))).toBe('15 min');
    expect(detalheDoNivo(item({ tipo: 'habito' }))).toBe('hábito');
    expect(detalheDoNivo(item({}))).toBeUndefined();
  });
  it('a linha do principal no Nivo diz o que falta lá e o que vai da casa', () => {
    expect(textoDaLinhaDoNivo(2, 2)).toEqual({ titulo: 'Seu dia todo está no Nivo', detalhe: '2 passos seus e estas 2 da casa' });
    expect(textoDaLinhaDoNivo(1, 0).detalhe).toBe('1 passo seu');
    expect(textoDaLinhaDoNivo(0, 1).detalhe).toBe('esta 1 da casa');
    expect(textoDaLinhaDoNivo(0, 0).detalhe).toBe('abrir o Nivo');
  });
  it('lê as linhas do banco e recusa o que não é passo nem hábito', () => {
    const l = lerNivoHoje([
      { id: 'a', dia: `${HOJE}T00:00:00`, titulo: 'Ler', area: '', minutos: '15', tipo: 'habito', feito: true, ordem: '1' },
      { id: 'b', dia: HOJE, titulo: 'X', tipo: 'outro' },
    ]);
    expect(l).toEqual([{ id: 'a', dia: HOJE, titulo: 'Ler', area: null, minutos: 15, tipo: 'habito', feito: true, ordem: 1 }]);
    expect(ondeValido('dois')).toBe('dois');
    expect(ondeValido('casa')).toBeNull();
  });
  it('as tabelas do Nivo são relidas sozinhas, sem contador da casa, e as funções dizem o que mudam', () => {
    expect(partesDe(['nivo_hoje'])).toEqual(['nivo']);
    expect(SEM_CONTADOR).toEqual(expect.arrayContaining(['nivo_hoje', 'nivo_ligacao']));
    expect(RPC_TABELAS.nivo_marcar).toEqual(['nivo_hoje']);
    expect(RPC_TABELAS.nivo_desligar).toEqual(['nivo_hoje', 'nivo_ligacao']);
  });
});

describe('as portas do Nivo', () => {
  it('o token do Nivo abre todas as portas /nivo/*, e só ele', () => {
    for (const [c, r] of [['/nivo/levar', 'levar'], ['/nivo/ligar', 'ligar'], ['/nivo/hoje', 'hoje'], ['/nivo/feito', 'feito'], ['/nivo/do-nivo', 'do-nivo'], ['/nivo/feitos-no-homya', 'feitos-no-homya'], ['/nivo/escolha', 'escolha'], ['/nivo/desligar', 'desligar']]) {
      expect(N.portaDoNivo(c, NIVO, NIVO)).toBe(r);
      expect(N.portaDoNivo(c, 'sessao', NIVO)).toBe('fechada');
      expect(N.portaDoNivo(c, 'outra-ia', NIVO)).toBe('fechada');
    }
    expect(N.portaDoNivo('/nivo/qualquer', NIVO, NIVO)).toBe('fechada');
    expect(N.portaDoNivo('/nivo/hoje', NIVO, '')).toBe('fechada');
    expect(N.portaDoNivo('/chat', NIVO, NIVO)).toBe('fechada');
  });
});

describe('o que vai da casa para o Nivo', () => {
  const t = (x: Record<string, unknown>) => ({ id: 't1', title: 'Tirar o lixo', status: 'open', private: false, assigned_to: EU, due_date: HOJE, due_time: null, opts: null, ...x });
  it('as tarefas da casa que são suas hoje, e as atrasadas desde ontem', () => {
    const l = H.tarefasParaONivo([
      t({ id: 'a', due_time: '20:00:00' }),
      t({ id: 'b', assigned_to: null }),
      t({ id: 'c', due_date: '2026-12-24' }),
      t({ id: 'd', assigned_to: OUTRO }),
      t({ id: 'e', private: true }),
      t({ id: 'f', due_date: '2026-12-23' }),
      t({ id: 'g', due_date: '2026-12-26' }),
      t({ id: 'h', status: 'done' }),
      t({ id: 'i', opts: { rem: { d: 1 } } }),
      t({ id: 'j', opts: { b: true } }),
    ], EU, HOJE);
    expect(l.map((x: { id: string }) => x.id)).toEqual(['c', 'a', 'b']);
    expect(l[0]).toEqual({ id: 'c', tipo: 'tarefa', titulo: 'Tirar o lixo', hora: null, atrasada: true });
    expect(l[1].hora).toBe('20:00');
    // nunca sai quem faz nem a casa
    for (const x of l) expect(Object.keys(x).sort()).toEqual(['atrasada', 'hora', 'id', 'tipo', 'titulo']);
  });
  const c = (x: Record<string, unknown>) => ({ id: 'c1', title: 'Internet', amount: 119.9, due_day: 25, recurring: true, month: null, start_month: '2026-01-01', installments: null, yearly: false, active: true, variable: false, currency: null, split: null, assigned_to: EU, private: false, created_at: '2026-01-02T00:00:00Z', ...x });
  it('as contas que você paga e vencem hoje, sem o valor', () => {
    const l = H.contasParaONivo([
      c({ id: 'a' }),
      c({ id: 'b', assigned_to: OUTRO }),
      c({ id: 'c', assigned_to: null }),
      c({ id: 'd', private: true }),
      c({ id: 'e', due_day: 26 }),
      c({ id: 'f', due_day: 24, variable: true }),
      c({ id: 'g', due_day: 10 }),
      c({ id: 'h' }),
      c({ id: 'i', active: false }),
      c({ id: 'j', yearly: true, start_month: '2026-03-01' }),
    ], [{ bill_id: 'h', month: '2026-12-01', paid: true }], EU, HOJE);
    expect(l.map((x: { id: string }) => x.id)).toEqual(['a', 'f']);
    expect(l[0]).toEqual({ id: 'a', tipo: 'conta', titulo: 'Internet', mes: '2026-12-01', atrasada: false, pode_pagar: true });
    expect(l[1]).toMatchObject({ atrasada: true, pode_pagar: false });
    for (const x of l) expect(x).not.toHaveProperty('amount');
  });
  it('a deixada no mês não aparece, e a dividida não se paga pelo Nivo', () => {
    expect(H.contasParaONivo([c({})], [{ bill_id: 'c1', month: '2026-12-01', paid: false, left_unpaid: true }], EU, HOJE)).toEqual([]);
    expect(H.contasParaONivo([c({ split: { parts: [1, 2] } })], [], EU, HOJE)[0].pode_pagar).toBe(false);
    expect(H.contasParaONivo([c({ title: 'Guardar: Viagem' })], [], EU, HOJE)[0].titulo).toBe('Viagem');
  });
});

describe('o que o Nivo manda', () => {
  it('confere o dia, o tamanho e cada item', () => {
    const ok = H.lerDoNivo({ dia: HOJE, itens: [{ id: 'a', titulo: ' Ler ', area: 'Leitura', minutos: 15.4, tipo: 'habito', feito: true }, { id: 'b', titulo: 'Ouvir', tipo: 'passo' }] }, HOJE);
    expect(ok).toEqual({ dia: HOJE, itens: [{ id: 'a', titulo: 'Ler', area: 'Leitura', minutos: 15, tipo: 'habito', feito: true }, { id: 'b', titulo: 'Ouvir', area: null, minutos: null, tipo: 'passo', feito: false }] });
    expect(H.lerDoNivo({ dia: '2026-12-20', itens: [] }, HOJE)).toHaveProperty('erro');
    expect(H.lerDoNivo({ dia: HOJE, itens: Array.from({ length: 41 }, (_, i) => ({ id: String(i), titulo: 'x', tipo: 'passo' })) }, HOJE)).toHaveProperty('erro');
    expect(H.lerDoNivo({ dia: HOJE, itens: [{ id: 'a', titulo: 'x', tipo: 'outro' }] }, HOJE)).toHaveProperty('erro');
    expect(H.lerDoNivo({ dia: HOJE, itens: [{ id: 'a', titulo: 'x', tipo: 'passo' }, { id: 'a', titulo: 'y', tipo: 'passo' }] }, HOJE)).toHaveProperty('erro');
  });
  it('o feito pede id e tipo; a escolha só aceita os três lugares', () => {
    expect(H.lerFeito({ id: ID, tipo: 'tarefa' })).toEqual({ id: ID, tipo: 'tarefa' });
    expect(H.lerFeito({ id: 'x', tipo: 'tarefa' })).toHaveProperty('erro');
    expect(H.lerFeito({ id: ID, tipo: 'compra' })).toHaveProperty('erro');
    expect(H.lerOnde({ onde: 'nivo' })).toBe('nivo');
    expect(H.lerOnde({ onde: 'outro' })).toBeNull();
  });
});

describe('Paguei pelo Nivo: o valor gravado', () => {
  const conta = { amount: 100, amount_hist: [{ v: 80, to: '2026-12-01' }] };
  it('o já anotado no mês vale primeiro, como no app', () => {
    expect(H.valorParaPagar(conta, { amount: 150, paid: false }, '2026-12-01')).toBe(150);
  });
  it('sem anotação, o valor da conta naquele mês (o de antes de mudar vale para os meses antigos)', () => {
    expect(H.valorParaPagar(conta, null, '2026-12-01')).toBe(100);
    expect(H.valorParaPagar(conta, null, '2026-11-01')).toBe(80);
  });
  it('a fatura do cartão não se paga pelo Nivo (soma os gastos do mês)', () => {
    const hoje = '2026-12-25';
    const c = { id: 'b1', title: 'Cartão', amount: 500, category: 'Cartão', due_day: 25, recurring: true, active: true, assigned_to: 'eu', private: false, created_at: '2026-01-01' };
    const r = H.contasParaONivo([c], [], 'eu', hoje);
    if (r.length) expect(r[0].pode_pagar).toBe(false);
  });
});
