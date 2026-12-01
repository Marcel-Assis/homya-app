/* Homya 2.0 — do que o app tem ao dia do planejador e à revisão: a IA só vê ref e título; compromisso nunca se move;
   ferramenta que o executor ainda não aplica vira observação; outro dia vira pergunta. Dados sintéticos. */
import { diaDoAssistente, incluirAtividades, incluirPlanos, DURACAO_TAREFA, fatosValidos, selecionarMemoria, consultarRecorteOperacional, escoposDoPedido } from '../src/dados/regras/assistente/dia';
import { revisaoDoPedido, APLICAVEIS, criarControleRevisao } from '../src/dados/regras/assistente/revisao';
import { ferramentaAplicavel, ferramentasAplicaveis, FERRAMENTAS } from '../supabase/functions/assistente/contrato';
import { colunasDe, formDe } from '../src/dados/regras/tarefas';
import { formReagendado, formTarefaDaOperacao, type Operacao } from '../src/dados/regras/assistente/operacoes';
import { interpretarLocal } from '../supabase/functions/assistente/simulado';
import type { Compromisso, Tarefa } from '../src/dados/regras/hoje';
import type { ItemLista } from '../src/dados/regras/compras';

const HOJE = '2026-12-02';
const t = (id: string, o: Partial<Tarefa> = {}): Tarefa => ({ id, household_id: 'c1', title: id, due_date: HOJE, due_time: null, status: 'open', assigned_to: null, private: false, recurrence_days: null, ...o });
const c = (id: string, o: Partial<Compromisso> = {}): Compromisso => ({ id, title: id, on_day: HOJE, at_time: '15:00:00', end_day: null, private: false, created_by: 'u', yearly: false, ...o });
const i = (id: string, o: Partial<ItemLista> = {}): ItemLista => ({ id, title: id, quantity: null, checked: false, ...o });

describe('dia do assistente', () => {
  test('só o de hoje e aberto; compromisso rígido; refs sem id real', () => {
    const d = diaDoAssistente(HOJE, 8 * 60, [t('a', { due_time: '14:00:00' }), t('feita', { status: 'done' }), t('amanha', { due_date: '2026-12-03' })], [c('consulta'), c('ontem', { on_day: '2026-12-01' })], [i('leite'), i('pao', { checked: true })]);
    expect(d.dia.itens.map(x => x.id)).toEqual(['a', 'consulta']);
    expect(d.dia.itens[0]).toMatchObject({ inicio: 14 * 60, duracao: DURACAO_TAREFA, rigido: false });
    expect(d.dia.itens[1]).toMatchObject({ inicio: 15 * 60, rigido: true });
    expect(d.refs.map(r => [r.ref, r.titulo, r.origem])).toEqual([['r1', 'a', 'tarefa'], ['r2', 'consulta', 'compromisso'], ['r3', 'leite', 'compra']]);
    // o que vai para a IA: só ref, título e origem (o app manda isso; o id fica no aparelho)
    expect(JSON.stringify(d.refs.map(({ ref, titulo, origem }) => ({ ref, titulo, origem })))).not.toContain('c1');
  });
  test('compromisso de vários dias que passa por hoje entra sem hora', () => {
    const d = diaDoAssistente(HOJE, 0, [], [c('viagem', { on_day: '2026-12-01', end_day: '2026-12-04' })], []);
    expect(d.dia.itens[0]).toMatchObject({ id: 'viagem', inicio: undefined, rigido: true });
  });
});

describe('dia do assistente: de quem e quando', () => {
  test('tarefa de outro morador não entra; sem responsável ou de quem saiu da casa entra', () => {
    const membros = [{ user_id: 'u' }, { user_id: 'outro' }] as never[];
    const d = diaDoAssistente(HOJE, 0, [t('minha', { assigned_to: 'u' }), t('dele', { assigned_to: 'outro' }), t('livre'), t('saiu', { assigned_to: 'ex' })], [], [], { eu: 'u', membros });
    expect(d.dia.itens.map(x => x.id)).toEqual(['minha', 'livre', 'saiu']);
  });
  test('compromisso anual de outro ano entra no aniversário, com a hora', () => {
    const d = diaDoAssistente(HOJE, 0, [], [c('aniversario', { on_day: '2020-12-02', yearly: true, at_time: '19:00:00' }), c('outro', { on_day: '2020-12-03', yearly: true })], []);
    expect(d.dia.itens).toHaveLength(1);
    expect(d.dia.itens[0]).toMatchObject({ id: 'aniversario', inicio: 19 * 60, rigido: true });
  });
  test('memória temporária vencida não vai para a IA', () => {
    expect(fatosValidos([{ valido_ate: null }, { valido_ate: '2026-12-01' }, { valido_ate: HOJE }], HOJE)).toHaveLength(2);
  });
});

describe('revisão do pedido', () => {
  const dia = () => diaDoAssistente(HOJE, 8 * 60, [t('estudar', { due_time: '14:00:00' }), t('lavar')], [c('consulta', { at_time: '17:00:00' })], [i('leite')]);
  test('imprevisto às 14h: cria o compromisso, move a tarefa, nunca move o compromisso', () => {
    const r = revisaoDoPedido(interpretarLocal('Tenho que resolver uma coisa às 14h, leva umas 2 horas', HOJE), dia());
    expect(r.operacoes.every(o => APLICAVEIS.has(o.ferramenta))).toBe(true);
    expect(r.operacoes.some(o => o.ferramenta === 'compromisso.criar' && o.args.hora === '14:00')).toBe(true);
    const mov = r.operacoes.find(o => o.alvo === 'estudar');
    expect(mov).toMatchObject({ ferramenta: 'tarefa.reagendar' });
    expect(r.operacoes.some(o => o.alvo === 'consulta')).toBe(false);
    expect(new Set(r.operacoes.map(o => o.id)).size).toBe(r.operacoes.length);
  });
  test('compra vira operação; marcar comprado de item que não existe vira pergunta', () => {
    const r = revisaoDoPedido({ versao: 1, intencoes: [{ tipo: 'adicionar_compra', itens: [{ nome: 'arroz' }] }, { tipo: 'marcar_comprado', ref: 'r9' }] }, dia());
    expect(r.operacoes.map(o => o.ferramenta)).toEqual(['compra.adicionar']);
    expect(r.perguntas).toHaveLength(1);
  });
  test('plano e atividade ainda não se aplicam: viram observação, não ação', () => {
    const r = revisaoDoPedido({ versao: 1, intencoes: [{ tipo: 'pausar_plano', ref: 'r1' }] }, dia());
    expect(r.operacoes).toHaveLength(0);
  });
  test('replanejar outro dia não inventa plano: pergunta', () => {
    const r = revisaoDoPedido({ versao: 1, intencoes: [{ tipo: 'replanejar_dia', data: '2026-12-05', sonoHoras: 4 }] }, dia());
    expect(r.operacoes).toHaveLength(0);
    expect(r.perguntas[0]).toMatch(/hoje/);
  });
  test('duas intenções iguais não duplicam a operação', () => {
    const x = { tipo: 'adicionar_compra' as const, itens: [{ nome: 'arroz' }] };
    const r = revisaoDoPedido({ versao: 1, intencoes: [x, x] }, dia());
    expect(r.operacoes).toHaveLength(1);
  });
});


describe('catálogo e autorização local de revisão', () => {
  const escopo = { pessoa: 'u', casa: 'c1', dia: HOJE };
  const op = (id: string, titulo = id): Operacao => ({ id, ferramenta: 'tarefa.criar', args: { titulo }, frase: titulo, aprovarPorPadrao: true });
  test('catálogo diferencia executável, planejado e desconhecido', () => {
    expect(ferramentasAplicaveis()).toHaveLength(9);
    expect([...APLICAVEIS]).toEqual(ferramentasAplicaveis());
    expect(Object.keys(FERRAMENTAS)).toHaveLength(9);
    for (const f of ['constructor', 'qualquer']) expect(ferramentaAplicavel(f)).toBe(false);
  });
  test('aprovação parcial usa argumentos canônicos e ordem da revisão', () => {
    const ctl = criarControleRevisao(), a = op('a'), b = op('b'), c = op('c');
    ctl.publicar('e1', escopo, [a, b, c]);
    a.args.titulo = 'alterado';
    expect(ctl.consumir('e1', escopo, ['c', 'a'])).toEqual([op('a'), op('c')]);
  });
  test('ID desconhecido, vazio ou duplicado não autoriza execução parcial acidental', () => {
    const ctl = criarControleRevisao();
    ctl.publicar('e1', escopo, [op('a')]);
    for (const ids of [[], ['a', 'a'], ['a', 'x']]) expect(ctl.consumir('e1', escopo, ids)).toBeNull();
    expect(ctl.consumir('e1', escopo, ['a'])).toEqual([op('a')]);
  });
  test('outra conta, casa ou dia não reaproveita uma proposta', () => {
    const ctl = criarControleRevisao();
    ctl.publicar('e1', escopo, [op('a')]);
    for (const e of [{ ...escopo, pessoa: 'v' }, { ...escopo, pessoa: null }, { ...escopo, casa: 'c2' }, { ...escopo, dia: '2026-12-03' }])
      expect(ctl.consumir('e1', e, ['a'])).toBeNull();
  });
  test('execução em andamento, repetição A/B/A e proposta anterior não são aceitas', () => {
    const ctl = criarControleRevisao();
    ctl.publicar('a', escopo, [op('x')]);
    expect(ctl.consumir('a', escopo, ['x'])).not.toBeNull();
    ctl.publicar('b', escopo, [op('y')]);
    expect(ctl.consumir('b', escopo, ['y'])).toBeNull();
    ctl.finalizar('a');
    expect(ctl.consumir('b', escopo, ['y'])).not.toBeNull();
    ctl.finalizar('b');
    expect(ctl.consumir('a', escopo, ['x'])).toBeNull();
    expect(ctl.consumir('b', escopo, ['y'])).toBeNull();
  });
  test('operação desconhecida nunca passa pelo executor', () => {
    const ctl = criarControleRevisao();
    ctl.publicar('e1', escopo, [{ ...op('a'), ferramenta: 'desconhecida' as Operacao['ferramenta'] }]);
    expect(ctl.consumir('e1', escopo, ['a'])).toBeNull();
  });
});


describe('paridade da tarefa composta com o formulário manual', () => {
  test('horário, aviso, recorrência e data final passam pela conversão existente', () => {
    const d = diaDoAssistente(HOJE, 480, [], [], []);
    const r = revisaoDoPedido({ versao: 1, intencoes: [{ tipo: 'criar_tarefa', titulo: 'Corrida', data: HOJE, hora: '09:00', fim: '10:00', avisoMin: 30, recorrencia: { tipo: 'dias', intervalo: 2 }, ate: '2026-12-31' }] }, d);
    expect(r.operacoes).toHaveLength(1);
    const o = r.operacoes[0];
    expect(colunasDe(formTarefaDaOperacao(o.args, HOJE))).toEqual(colunasDe({ ...formDe(null, HOJE), titulo: 'Corrida', dia: HOJE, hora: '09:00', fim: '10:00', aviso: 30, repete: 'd', cada: 2, ate: '2026-12-31', soEu: true }));
    expect(o.frase).toContain('09:00–10:00');
    expect(o.frase).toContain('a cada 2 dias');
  });
  test('primeira ocorrência normalizada é exibida e respeita a data final', () => {
    const d = diaDoAssistente(HOJE, 480, [], [], []);
    const x = { tipo: 'criar_tarefa' as const, titulo: 'Revisão', data: HOJE, recorrencia: { tipo: 'semanal' as const, dias: [5] } };
    const r = revisaoDoPedido({ versao: 1, intencoes: [x] }, d);
    expect(r.operacoes[0].frase).toContain('2026-12-04');
    const bloqueada = revisaoDoPedido({ versao: 1, intencoes: [{ ...x, ate: HOJE }] }, d);
    expect(bloqueada.operacoes).toHaveLength(0);
    expect(bloqueada.perguntas).toHaveLength(1);
  });
});


test('checklist aprovado usa passos existentes e IDs distintos do executor', () => {
  const d = diaDoAssistente(HOJE, 480, [], [], []);
  const r = revisaoDoPedido({ versao: 1, intencoes: [{ tipo: 'criar_tarefa', titulo: 'Limpar', passos: ['Varrer', 'Passar pano'] }] }, d);
  let n = 0;
  expect(formTarefaDaOperacao(r.operacoes[0].args, HOJE, () => 'passo' + ++n).passos).toEqual([{ id: 'passo1', t: 'Varrer', done: false }, { id: 'passo2', t: 'Passar pano', done: false }]);
  expect(r.operacoes[0].frase).toContain('Varrer; Passar pano');
});


describe('contexto de memória econômico', () => {
  const f = (chave: string, valor: string, valido_ate: string | null = null) => ({ chave, valor, valido_ate });
  test('prioriza chave relevante e remove vencidas e irrelevantes', () => {
    const lista = [f('tecido', 'algodão'), f('corrida', 'horário da manhã'), f('corrida', 'antiga', '2026-12-01'), f('atividade', 'corrida leve')];
    expect(selecionarMemoria(lista, 'Quero organizar minha corrida', HOJE)).toEqual([lista[1], lista[3]]);
  });
  test('normaliza acentos e limita seis fatos, sem adicionar contexto aleatório', () => {
    const lista = Array.from({ length: 10 }, (_, n) => f('alimentação', 'preferência ' + n));
    expect(selecionarMemoria(lista, 'alimentacao', HOJE)).toEqual(lista.slice(0, 6));
    expect(selecionarMemoria(lista, 'Como fazer isso hoje?', HOJE)).toEqual([]);
  });
});


describe('duração e integridade da tarefa reagendada', () => {
  const tarefa = t('corrida', { due_time: '09:00:00', opts: { e: '10:00', a: 30 } });
  test('planejador usa horário final persistido', () => {
    const d = diaDoAssistente(HOJE, 480, [tarefa], [], []);
    expect(d.dia.itens[0].duracao).toBe(60);
  });
  test('mover preserva duração e aviso; adiar preserva horário', () => {
    expect(formReagendado(tarefa, { data: HOJE, hora: '12:00' }, HOJE)).toMatchObject({ hora: '12:00', fim: '13:00', aviso: 30 });
    expect(formReagendado(tarefa, { data: '2026-12-03', hora: null }, HOJE)).toMatchObject({ dia: '2026-12-03', hora: '09:00', fim: '10:00', aviso: 30 });
  });
  test('não aceita fim após meia-noite ou ocorrência além da validade', () => {
    expect(formReagendado(tarefa, { data: HOJE, hora: '23:30' }, HOJE)).toBeNull();
    expect(formReagendado({ ...tarefa, recurrence_days: 1, repeat_until: HOJE }, { data: '2026-12-03', hora: null }, HOJE)).toBeNull();
  });
});


test('hábito composto aparece como operação privada revisável', () => {
  const d = diaDoAssistente(HOJE, 480, [], [], []);
  const habito = { tipo: 'corrida' as const, titulo: 'Corrida', meta: 3, unidade: 'dias' as const, dias: [1,3,5] };
  const r = revisaoDoPedido({ versao: 1, intencoes: [{ tipo: 'criar_habito', habito }] }, d);
  expect(r.operacoes).toHaveLength(1);
  expect(r.operacoes[0]).toMatchObject({ ferramenta: 'habito.criar', args: { habito: JSON.stringify(habito) } });
  expect(r.operacoes[0].frase).toContain('3 dias por semana');
  expect(r.operacoes[0].frase).toContain('Só eu');
});


test('plano ativo recebe referência efêmera e revisão esperada; plano pausado não entra', () => {
  const d = incluirPlanos(diaDoAssistente(HOJE, 480, [], [], []), [
    { id: 'privado', nome: 'Rotina', status: 'active', current_revision: 3 },
    { id: 'outro', nome: 'Antigo', status: 'paused', current_revision: 1 }
  ]);
  expect(d.refs).toHaveLength(1);
  const r = revisaoDoPedido({ versao: 1, intencoes: [{ tipo: 'pausar_plano', ref: 'r1' }] }, d);
  expect(r.operacoes[0]).toMatchObject({ ferramenta: 'plano.pausar', alvo: 'privado', args: { revisao: 3 } });
  expect(r.operacoes[0].frase).toContain('histórico');
});


test('fallback local referencia somente plano ou compra de nome inequívoco', () => {
  const d = incluirPlanos(diaDoAssistente(HOJE, 480, [], [], [i('leite')]), [
    { id: 'p1', nome: 'Rotina de manhã', status: 'active', current_revision: 2 },
  ]);
  expect(revisaoDoPedido(interpretarLocal('Pausar plano Rotina de manhã', HOJE, d.refs), d).operacoes[0]).toMatchObject({ ferramenta: 'plano.pausar', alvo: 'p1' });
  expect(revisaoDoPedido(interpretarLocal('Comprei leite', HOJE, d.refs), d).operacoes[0]).toMatchObject({ ferramenta: 'compra.marcar_comprado', alvo: 'leite' });
  expect(interpretarLocal('Comprei pão', HOJE, d.refs).intencoes[0].tipo).toBe('pergunta');
  expect(interpretarLocal('Pausar plano Rotina de manhã', HOJE, [...d.refs, {...d.refs[1], ref: 'r3'}]).intencoes[0].tipo).toBe('pergunta');
});


test('replanejamento inclui atividade real e prepara exceção diária com versão anterior', () => {
  const d = incluirAtividades(diaDoAssistente(HOJE, 480, [], [], []), [{
    id: 'p:a', planId: 'p', activityId: 'a', titulo: 'Leitura', hora: '14:00', feito: false, opcional: false,
    revision: 2, exceptionVersion: 3, exceptionActive: true, durationMinutes: 30, day: HOJE, modo: 'done',
  }]);
  const r = revisaoDoPedido({ versao: 1, intencoes: [{ tipo: 'replanejar_dia', data: HOJE, imprevistos: [{ inicio: '14:00', duracaoMin: 60 }] }] }, d);
  expect(r.operacoes.find(o => o.ferramenta === 'atividade.reagendar')).toMatchObject({ args: { plano: 'p', atividade: 'a', data: HOJE, hora: '15:10', duracao: 30, revisao: 2, versao: 3, anteriorAtiva: 1, anteriorHora: '14:00', anteriorDuracao: 30 } });
  expect(d.refs).toHaveLength(0);
});
test('atividade opcional adiada pelo planejador não é transferida nem pulada automaticamente', () => {
  const d = incluirAtividades(diaDoAssistente(HOJE, 480, [], [], []), [{
    id: 'p:a', planId: 'p', activityId: 'a', titulo: 'Leitura', hora: '14:00', feito: false, opcional: true,
    revision: 2, exceptionVersion: 0, exceptionActive: false, durationMinutes: 30, day: HOJE,
  }]);
  const r = revisaoDoPedido({ versao: 1, intencoes: [{ tipo: 'replanejar_dia', data: HOJE, semCondicoes: true }] }, d);
  expect(r.operacoes).toHaveLength(0);
  expect(r.observacoes.join(' ')).toContain('Não foi transferida');
});


test('problema aberto separa hipóteses, orientação e ações aprováveis', () => {
  const d = diaDoAssistente(HOJE, 480, [], [], []);
  const orientacao = { tipo: 'orientar' as const, resumo: 'Organizar o espaço pode reduzir atrito.', possibilidades: ['Objetos sem local definido'], proximosPassos: ['Separar objetos por categoria'] };
  const p = { versao: 1 as const, intencoes: [orientacao] };
  const r = revisaoDoPedido(p, d);
  expect(r.operacoes).toHaveLength(0);
  expect(r.orientacoes).toEqual([{ resumo: orientacao.resumo, possibilidades: orientacao.possibilidades, proximosPassos: orientacao.proximosPassos }]);
  expect(revisaoDoPedido({ versao: 1, intencoes: [orientacao, { tipo: 'criar_tarefa', titulo: 'Separar objetos' }] }, d).operacoes).toHaveLength(1);
});


describe('recorte operacional do Core', () => {
  const d = incluirPlanos(diaDoAssistente(HOJE, 480, [t('privado-t', { title: 'Arrumar sala' })], [c('privado-c', { title: 'Compromisso particular' })], [i('privado-i', { title: 'Leite' })]), [
    { id: 'privado-p', nome: 'Rotina de estudos', status: 'active', current_revision: 3 }
  ]);
  test('não envia todos os módulos quando a solicitação é sobre compras', () => {
    const texto = 'Comprei leite';
    const recorte = consultarRecorteOperacional(d, escoposDoPedido(texto), texto);
    expect(recorte.itens).toEqual([{ref:'r3',titulo:'Leite',origem:'compra'}]);
    expect(JSON.stringify(recorte.itens)).not.toContain('privado');
    expect(d.dia.itens).toHaveLength(2);
    expect(revisaoDoPedido({versao:1,intencoes:[{tipo:'adiar_item',ref:'r1'}]}, {...d,refs:recorte.refs}).operacoes).toHaveLength(0);
  });
  test('pedido aberto não entrega agenda ou compras automaticamente; título citado é preservado', () => {
    expect(consultarRecorteOperacional(d, escoposDoPedido('Quero melhorar a organização da casa'), 'Quero melhorar a organização da casa').itens).toEqual([]);
    expect(consultarRecorteOperacional(d, [], 'E a tarefa Arrumar sala?').itens).toEqual([{ref:'r1',titulo:'Arrumar sala',origem:'tarefa'}]);
    expect(consultarRecorteOperacional(d, escoposDoPedido('Pausar plano Rotina de estudos'), 'Pausar plano Rotina de estudos').itens).toEqual([{ref:'r4',titulo:'Rotina de estudos',origem:'plano'}]);
  });
});


test('referência de agenda órfã não se transforma em compra', () => {
  const d = diaDoAssistente(HOJE,480,[],[],[]);
  d.refs.push({ref:'r1',id:'tarefa-inexistente',titulo:'Tarefa',origem:'tarefa'});
  const r = revisaoDoPedido({versao:1,intencoes:[{tipo:'marcar_comprado',ref:'r1'}]},d);
  expect(r.operacoes).toHaveLength(0);
  expect(r.perguntas).toHaveLength(1);
});
