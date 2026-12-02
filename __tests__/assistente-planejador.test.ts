/* Homya 2.0 — planejador do dia: os cenários obrigatórios da especificação (§3.4, §3.5), com dados sintéticos. */
import { planejarDia, mudancasReais, MARGEM, type Dia, type ItemDia, type Mudanca } from '../src/dados/regras/assistente/planejador';

const h = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
const item = (id: string, x: Partial<ItemDia>): ItemDia => ({ id, origem: 'tarefa', titulo: id, duracao: 30, rigido: false, prioridade: 2, feito: false, ...x });
const dia = (itens: ItemDia[], agora = '08:00'): Dia => ({ data: '2026-12-02', agora: h(agora), inicio: h('07:00'), fim: h('22:00'), itens });
const de = (ms: Mudanca[], id: string) => ms.find(m => 'id' in m && m.id === id);

// sem sobreposição entre os horários finais (com margem) e nada some
function conferir(d: Dia, ms: Mudanca[]) {
  const ids = d.itens.filter(i => !i.feito).map(i => i.id).sort();
  expect(ms.filter((m): m is Extract<Mudanca, { id: string }> => 'id' in m).map(m => m.id).sort()).toEqual(ids);
  const blocos = ms.flatMap(m => {
    const i = 'id' in m ? d.itens.find(x => x.id === m.id)! : null;
    if (m.acao === 'adicionar') return [{ ini: m.inicio, fim: m.inicio + m.duracao, rig: true }];
    if (m.acao === 'mover') return [{ ini: m.para, fim: m.para + i!.duracao, rig: false }];
    if (m.acao === 'reduzir' && m.inicio >= 0) return [{ ini: m.inicio, fim: m.inicio + m.para, rig: false }];
    if (m.acao === 'manter' && m.inicio !== undefined) return [{ ini: m.inicio, fim: m.inicio + i!.duracao, rig: i!.rigido }];
    return [];
  });
  for (const a of blocos) for (const b of blocos)
    if (a !== b && !(a.rig && b.rig)) expect(a.ini < b.fim + MARGEM && b.ini < a.fim + MARGEM).toBe(false);
}

describe('planejador do dia (ADR 0006)', () => {
  test('compromisso inesperado às 14h: só o que colide se move; rígido fica', () => {
    const d = dia([
      item('trabalho', { origem: 'compromisso', rigido: true, inicio: h('09:00'), duracao: 240, prioridade: 1 }),
      item('estudo', { inicio: h('14:00'), duracao: 60 }),
      item('limpeza', { inicio: h('18:00'), duracao: 45 }),
    ]);
    const p = planejarDia(d, { imprevistos: [{ inicio: '14:00', duracaoMin: 120, titulo: 'Resolver pendência' }] });
    expect(de(p.mudancas, 'trabalho')).toEqual({ acao: 'manter', id: 'trabalho', inicio: h('09:00') });
    expect(de(p.mudancas, 'limpeza')).toMatchObject({ acao: 'manter' });
    const estudo = de(p.mudancas, 'estudo');
    expect(estudo).toMatchObject({ acao: 'mover', de: h('14:00') });
    expect((estudo as { para: number }).para).toBeGreaterThanOrEqual(h('16:00') + MARGEM);
    expect(p.mudancas).toContainEqual({ acao: 'adicionar', titulo: 'Resolver pendência', inicio: h('14:00'), duracao: 120 });
    conferir(d, p.mudancas);
  });

  test('dormi quatro horas: opcional sai para descanso, com versão mínima e aviso de risco', () => {
    const d = dia([
      item('remedio', { inicio: h('09:00'), duracao: 5, prioridade: 1 }),
      item('treino', { inicio: h('10:00'), duracao: 60, minimo: 15 }),
      item('organizar-armario', { duracao: 90, prioridade: 3 }),
    ]);
    const p = planejarDia(d, { sonoHoras: 4 });
    expect(de(p.mudancas, 'remedio')).toMatchObject({ acao: 'manter' });
    expect(de(p.mudancas, 'treino')).toEqual({ acao: 'reduzir', id: 'treino', de: 60, para: 15, inicio: h('10:00') });
    expect(de(p.mudancas, 'organizar-armario')).toEqual({ acao: 'adiar', id: 'organizar-armario', motivo: 'descanso' });
    expect(p.avisos.join(' ')).toMatch(/dirigir/);
    conferir(d, p.mudancas);
  });

  test('"hoje não vou conseguir": fica só o essencial, curto; resto vai para amanhã sem punição', () => {
    const d = dia([
      item('remedio', { inicio: h('09:00'), duracao: 5, prioridade: 1 }),
      item('estudo', { inicio: h('15:00'), duracao: 90, minimo: 20, prioridade: 2 }),
      item('faxina', { duracao: 60, prioridade: 2 }),
    ]);
    const p = planejarDia(d, { semCondicoes: true });
    expect(de(p.mudancas, 'remedio')).toMatchObject({ acao: 'manter' });
    expect(de(p.mudancas, 'estudo')).toMatchObject({ acao: 'adiar', motivo: 'descanso' });
    expect(de(p.mudancas, 'faxina')).toMatchObject({ acao: 'adiar', motivo: 'descanso' });
    expect(p.avisos.join(' ')).toMatch(/prioriza o essencial e o descanso/);
  });

  test('plantão de 12h: flexíveis vão para fora do plantão; o que não cabe é adiado, não apagado', () => {
    const d = dia([
      item('plantao', { origem: 'compromisso', rigido: true, inicio: h('07:00'), duracao: 720, prioridade: 1 }),
      item('mercado', { inicio: h('10:00'), duracao: 60 }),
      item('lavar-roupa', { inicio: h('12:00'), duracao: 120, minimo: 30 }),
      item('curso', { inicio: h('16:00'), duracao: 180, prioridade: 3 }),
    ], '06:30');
    const p = planejarDia(d, {});
    expect(de(p.mudancas, 'plantao')).toMatchObject({ acao: 'manter' });
    expect(de(p.mudancas, 'mercado')).toMatchObject({ acao: 'mover', para: h('19:00') + MARGEM });
    expect(de(p.mudancas, 'curso')).toMatchObject({ acao: 'adiar', motivo: 'nao_cabe' });
    conferir(d, p.mudancas);
  });

  test('estabilidade: sem imprevisto, nada muda', () => {
    const d = dia([item('a', { inicio: h('09:00') }), item('b', { inicio: h('11:00') }), item('c', {})]);
    expect(mudancasReais(planejarDia(d, {}))).toEqual([]);
  });

  test('feito não entra; o que passou da hora vai para depois de agora', () => {
    const d = dia([item('feita', { inicio: h('08:00'), feito: true }), item('atrasada', { inicio: h('08:00') })], '10:00');
    const p = planejarDia(d, {});
    expect(de(p.mudancas, 'feita')).toBeUndefined();
    expect(de(p.mudancas, 'atrasada')).toMatchObject({ acao: 'mover', para: h('10:00') });
  });

  test('dois compromissos rígidos sobrepostos: conflito mostrado, nenhum movido', () => {
    const d = dia([
      item('consulta', { origem: 'compromisso', rigido: true, inicio: h('14:00'), duracao: 60 }),
      item('reuniao', { origem: 'compromisso', rigido: true, inicio: h('14:30'), duracao: 60 }),
    ]);
    const p = planejarDia(d, {});
    expect(p.conflitos).toEqual([{ a: 'consulta', b: 'reuniao' }]);
    expect(mudancasReais(p)).toEqual([]);
  });

  test('dia cheio de itens sem hora: os de menor prioridade vão para amanhã', () => {
    const d = dia([
      item('trabalho', { origem: 'compromisso', rigido: true, inicio: h('08:00'), duracao: 780 }),
      item('essencial', { duracao: 30, prioridade: 1 }),
      item('extra', { duracao: 60, prioridade: 3 }),
    ], '07:00');
    const p = planejarDia(d, {});
    expect(de(p.mudancas, 'essencial')).toMatchObject({ acao: 'manter' });
    expect(de(p.mudancas, 'extra')).toMatchObject({ acao: 'adiar', motivo: 'nao_cabe' });
  });
  test('imprevisto em cima de compromisso protegido: conflito mostrado, nada removido (revisão do Codex)', () => {
    const d = dia([item('consulta', { origem: 'compromisso', inicio: h('14:00'), duracao: 60, rigido: true })]);
    const p = planejarDia(d, { imprevistos: [{ inicio: '14:30', duracaoMin: 60 }] });
    expect(p.conflitos).toEqual([{ a: 'consulta', b: 'novo:0' }]);
    expect(de(p.mudancas, 'consulta')).toMatchObject({ acao: 'manter' });
  });

  test('sem cascata: o deslocado não toma o horário de quem não colidiu (revisão do Codex)', () => {
    const d = dia([item('A', { origem: 'atividade', inicio: h('14:00'), duracao: 60 }), item('B', { origem: 'atividade', inicio: h('16:10'), duracao: 30 })]);
    const p = planejarDia(d, { imprevistos: [{ inicio: '14:00', duracaoMin: 120 }] });
    expect(de(p.mudancas, 'B')).toMatchObject({ acao: 'manter', inicio: h('16:10') });
    const a = de(p.mudancas, 'A') as { acao: string; para: number };
    expect(a.acao).toBe('mover');
    expect(a.para).toBeGreaterThanOrEqual(h('16:40') + MARGEM);
    conferir(d, p.mudancas);
  });
});


test('três compromissos rígidos sobrepostos exibem todos os pares, sem mover nenhum', () => {
  const d = dia(['a','b','c'].map(id => item(id, { origem:'compromisso', inicio:h('14:00'), duracao:60, rigido:true })));
  const p = planejarDia(d,{});
  expect(p.conflitos).toEqual([{a:'a',b:'b'},{a:'a',b:'c'},{a:'b',b:'c'}]);
  expect(mudancasReais(p)).toEqual([]);
});
