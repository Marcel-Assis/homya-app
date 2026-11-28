/* A linha do tempo do Hoje (Gus 16/11): a ordem, o agora no meio, a próxima coisa do dia e o rótulo de quanto falta */
import { filtrarVisaoHoje, agruparLinhaHoje, feitosDoHoje, linhaDoHoje, progressoPlanoHoje, proximoPlanoHoje, proximaDoDia, quandoFalta, semAHora, temHora, type PlanoNaLinha } from '@/dados/regras/linhaDoTempo';
import type { ItemHoje } from '@/dados/regras/hoje';
import type { NaLinha } from '@/dados/regras/rotina';

const tarefa = (id: string, hora: string | null, o: Partial<ItemHoje> = {}) =>
  ({ tipo: 'tarefa', id, titulo: id, detalhe: hora ? [`${Number(hora.slice(0, 2))}h`] : [], estado: 'normal', hora, t: { id } as never, ...o }) as ItemHoje;
const comp = (id: string, hora: string) => ({ tipo: 'compromisso', id, titulo: id, detalhe: [], estado: 'normal', hora, e: { id } as never }) as ItemHoje;
const bloco = (id: string, s: number, papel?: string) => ({ id, t: id, s, e: s + 60, papel }) as NaLinha;

describe('linha do tempo do Hoje', () => {
  it('põe o que tem hora em ordem e o agora antes do que ainda não começou', () => {
    const L = linhaDoHoje([tarefa('b', '15:00'), tarefa('a', '09:00'), tarefa('sem', null)], [], 10 * 60);
    expect(L.map(x => (x.k === 'item' ? x.i.id : x.k))).toEqual(['a', 'agora', 'b']);
  });

  it('deixa fora o que venceu e o que não tem hora', () => {
    expect(temHora(tarefa('x', '08:00', { estado: 'atrasado' }))).toBe(false);
    expect(temHora(tarefa('y', null))).toBe(false);
    expect(temHora(tarefa('z', '08:00'))).toBe(true);
  });

  it('mistura os blocos da rotina, com o bloco antes do item na mesma hora, e deixa o antes de dormir na capa da noite', () => {
    const L = linhaDoHoje([tarefa('t', '08:00')], [bloco('trab', 8 * 60, 'turno'), bloco('antes', 21 * 60, 'antes'), bloco('dormir', 22 * 60, 'dormir')], 7 * 60);
    expect(L.map(x => (x.k === 'item' ? x.i.id : x.k === 'bloco' ? x.b.id : 'agora'))).toEqual(['agora', 'trab', 't', 'dormir']);
  });

  it('com tudo no passado, o agora fica no fim; sem nada com hora, não há linha', () => {
    expect(linhaDoHoje([tarefa('a', '08:00')], [], 20 * 60).map(x => x.k)).toEqual(['item', 'agora']);
    expect(linhaDoHoje([tarefa('a', null)], [], 20 * 60)).toEqual([]);
  });

  it('a próxima é a próxima com hora (até 30 min depois de começar), com o que vem depois', () => {
    const p = proximaDoDia([tarefa('a', '09:00'), tarefa('b', '11:00'), comp('dentista', '10:00')], [], 9 * 60 + 20);
    expect(p?.i.id).toBe('a');
    expect(p?.depois).toEqual({ t: 'dentista', s: 600 });
    expect(proximaDoDia([tarefa('a', '09:00'), tarefa('b', '11:00')], [], 9 * 60 + 40)?.i.id).toBe('b');
  });

  it('sem nada com hora pela frente: primeiro o que venceu, depois o primeiro sem hora', () => {
    const itens = [tarefa('sem', null), tarefa('velha', '07:00', { estado: 'atrasado' })];
    expect(proximaDoDia(itens, [], 12 * 60)?.i.id).toBe('velha');
    expect(proximaDoDia([tarefa('sem', null)], [], 12 * 60)?.s).toBeNull();
    expect(proximaDoDia([comp('so-lembra', '13:00')], [], 12 * 60)).toBeNull();
  });

  it('diz quanto falta em palavras do dia a dia', () => {
    expect(quandoFalta(660, 640)).toBe('em 20 min');
    expect(quandoFalta(930, 640)).toBe('em 4h50');
    expect(quandoFalta(642, 640)).toBe('agora');
    expect(quandoFalta(600, 640)).toBe('há 40 min');
  });

  it('a linha do item não repete a hora no detalhe', () => {
    expect(semAHora(tarefa('a', '09:00', { detalhe: ['9h', 'só eu'] })).detalhe).toEqual(['só eu']);
  });

  it('o que você fez hoje fica riscado: com hora na linha do tempo, sem hora no fim; a de dentro de outra tarefa não repete', () => {
    const feitas = [
      { id: 'c1', task_id: 'rem', title: 'Floratil', user_id: 'eu', completed_at: new Date(2026, 10, 16, 8, 10).toISOString() },
      { id: 'c2', task_id: 'lixo', title: 'Lixo', user_id: 'eu', completed_at: new Date(2026, 10, 16, 9, 0).toISOString() },
      { id: 'c3', task_id: 'dentro', title: 'Pia', user_id: 'eu', completed_at: new Date(2026, 10, 16, 9, 30).toISOString() },
    ] as never;
    const tarefas = [
      { id: 'rem', due_time: '08:00:00', opts: { rem: { g: 'g' } } },
      { id: 'lixo', due_time: null, opts: null },
      { id: 'dentro', due_time: null, opts: { in: 'mae' } },
    ];
    const F = feitosDoHoje(feitas, tarefas, [{ id: 'agua', title: 'Água' }]);
    expect(F.map(i => [i.titulo, i.hora, i.detalhe[0]])).toEqual([
      ['Floratil', '08:00', 'tomado às 8h10'],
      ['Lixo', null, 'feita às 9h'],
      ['Água', null, 'feito hoje'],
    ]);
    const L = linhaDoHoje([tarefa('b', '15:00'), ...F], [], 10 * 60);
    expect(L.map(x => (x.k === 'item' ? x.i.titulo : x.k))).toEqual(['Floratil', 'agora', 'b']);
  });
});

describe('experiência integrada do Hoje', () => {
  const plano = (id:string,hora:string,extra:Partial<PlanoNaLinha>={}):PlanoNaLinha => ({id,planId:'p',titulo:id,hora,feito:false,opcional:false,marcavel:true,...extra});
  it('não perde uma atividade com horário passado quando não há próximas',()=>{
    expect(proximaDoDia([tarefa('passou','08:00')],[],720)?.s).toBe(480);
  });
  it('separa progresso obrigatório de opcionais e registros',()=>{
    expect(progressoPlanoHoje([plano('a','08:00',{feito:true}),plano('b',''),plano('c','',{opcional:true}),plano('d','',{marcavel:false})])).toEqual({feitas:1,total:2});
  });
  it('sugere o plano próximo, mas não substitui uma pendência vencida sem horário',()=>{
    const p=plano('a','10:15');
    expect(proximoPlanoHoje([p],proximaDoDia([tarefa('b','11:00')],[],600),600)?.id).toBe('a');
    expect(proximoPlanoHoje([p],proximaDoDia([tarefa('b',null,{estado:'atrasado'})],[],600),600)).toBeNull();
    expect(proximoPlanoHoje([plano('opt','',{opcional:true}),plano('feito','',{feito:true})],null,600)).toBeNull();
  });
  it('agrupa tarefas e planos no mesmo horário sem juntar o bloco e o Agora',()=>{
    const grupos=agruparLinhaHoje(linhaDoHoje([tarefa('t','08:00')],[bloco('b',480)],420,[plano('p','08:00')]));
    expect(grupos.map(g=>g.map(x=>x.k))).toEqual([['agora'],['bloco'],['item','plano']]);
  });
});


test('foco conserva pendências vencidas e flexíveis, mas não opcionais, concluídas e compromissos',()=>{
  const ps:PlanoNaLinha[]=[{id:'a',planId:'p',titulo:'a',hora:'09:00',feito:false,opcional:false,marcavel:true},{id:'b',planId:'p',titulo:'b',hora:'10:00',feito:false,opcional:true,marcavel:true},{id:'c',planId:'p',titulo:'c',hora:'',feito:true,opcional:false,marcavel:true}];
  const xs=[tarefa('passou','08:00'),tarefa('livre',null),tarefa('logo','11:00'),tarefa('depois','12:30'),comp('comp','10:30')];
  expect(filtrarVisaoHoje(xs,ps,[],600,'foco').itens.map(i=>i.id)).toEqual(['passou','livre','logo']);
  expect(filtrarVisaoHoje(xs,ps,[],600,'foco').planos.map(p=>p.id)).toEqual(['a']);
  expect(filtrarVisaoHoje(xs,ps,[],600,'planos').itens).toEqual([]);
  expect(filtrarVisaoHoje(xs,ps,[],600,'agenda').planos).toEqual([]);
  expect(filtrarVisaoHoje(xs,ps,[],600,'tudo').planos).toEqual(ps);
});
