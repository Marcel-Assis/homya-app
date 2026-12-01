import test from 'node:test';
import assert from 'node:assert/strict';
import { exemplo, HOJE, HORA, diaValido, horaValida, somarDia, visao, proximo, semana, aplicar } from './modelo.mjs';
test('dia civil e hora: não aceitar datas normalizadas ou horários impossíveis', () => {
  for(const d of ['2026-02-29','2026-13-01','2026-12-32','2026-1-01',null]) assert.equal(diaValido(d),false);
  assert.equal(diaValido('2028-02-29'),true);
  assert.equal(somarDia('2026-12-31',1),'2027-01-01');
  for(const h of ['24:00','12:60','9:00','',undefined]) assert.equal(horaValida(h),false);
  assert.equal(horaValida(null),true);
});
test('Hoje: separar vencidas, horários, flexíveis e concluídas sem duplicar', () => {
  const r=exemplo(), v=visao(r,HOJE);
  assert.deepEqual(v.pendentes.map(x=>x.id),['t1']);
  assert.deepEqual(v.comHora.map(x=>x.id),['c1','t3']);
  assert.deepEqual(v.semHora.map(x=>x.id),['t4']);
  assert.deepEqual(v.concluidas.map(x=>x.id),['t2']);
  assert.equal(v.total,3); assert.equal(v.feitas,1);
  assert.equal(proximo(r,HOJE,HORA).id,'c1');
  assert.equal(visao(r,'2026-12-02').pendentes.length,0);
});
test('semana e dia referenciam os mesmos registros; projeção não altera fonte', () => {
  const r=exemplo(), antes=JSON.stringify(r), s=semana(r,HOJE);
  assert.equal(s.length,7);
  assert.equal(s[0].registros.find(x=>x.id==='c1'),r.find(x=>x.id==='c1'));
  assert.equal(JSON.stringify(r),antes);
});
test('concluir e reabrir uma tarefa atualiza todas as visões sem duplicar', () => {
  const r=exemplo(), a=aplicar(r,{tipo:'concluir',id:'t3',revisao:0});
  assert.equal(a.ok,true); assert.equal(a.registros.length,r.length);
  assert.equal(visao(a.registros,HOJE).feitas,2);
  assert.equal(r.find(x=>x.id==='t3').estado,'aberta');
  const b=aplicar(a.registros,{tipo:'reabrir',id:'t3',revisao:1});
  assert.equal(b.ok,true); assert.equal(visao(b.registros,HOJE).feitas,1);
});
test('reagendamento altera o mesmo registro, remove atraso, não altera compromisso', () => {
  const r=exemplo(), a=aplicar(r,{tipo:'reagendar',id:'t1',revisao:0,dia:HOJE,hora:null});
  assert.equal(a.ok,true); assert.equal(visao(a.registros,HOJE).pendentes.length,0);
  assert.equal(a.registros.filter(x=>x.id==='t1').length,1);
  for(const tipo of ['concluir','reabrir','reagendar']) {
    const b=aplicar(r,{tipo,id:'c1',revisao:0,dia:HOJE,hora:'13:00'});
    assert.equal(b.ok,false); assert.equal(b.registros,r);
  }
});
test('comandos obsoletos, duplicados e entradas inválidas falham sem mutar', () => {
  const r=exemplo();
  for(const a of [{tipo:'concluir',id:'t3',revisao:99},{tipo:'concluir',id:'t2',revisao:0},{tipo:'reagendar',id:'t3',revisao:0,dia:'2026-02-30',hora:null},{tipo:'criar',id:'t3',titulo:'Duplicada',dia:HOJE,hora:null},{tipo:'criar',id:'nova',titulo:' ',dia:HOJE,hora:null},{tipo:'concluir',id:'inexistente',revisao:0}]) {
    const b=aplicar(r,a); assert.equal(b.ok,false); assert.equal(b.registros,r);
  }
});
test('criação válida aparece uma única vez em dia e semana', () => {
  const r=exemplo(), a=aplicar(r,{tipo:'criar',id:'nova',titulo:' Ler ',dia:HOJE,hora:'16:00'});
  assert.equal(a.ok,true); assert.equal(a.registros.find(x=>x.id==='nova').titulo,'Ler');
  assert.equal(visao(a.registros,HOJE).comHora.filter(x=>x.id==='nova').length,1);
  assert.equal(semana(a.registros,HOJE)[0].registros.filter(x=>x.id==='nova').length,1);
});
test('vazio não inventa próxima ação ou progresso', () => {
  assert.equal(proximo([],HOJE,HORA),null);
  assert.deepEqual(visao([],HOJE),{pendentes:[],comHora:[],semHora:[],concluidas:[],total:0,feitas:0});
});

test('reagendar para além da semana inicial preserva a identidade e a projeção', () => {
  const dia=somarDia(HOJE,14), r=exemplo();
  const a=aplicar(r,{tipo:'reagendar',id:'t3',revisao:0,dia,hora:null});
  assert.equal(a.ok,true);
  assert.equal(visao(a.registros,HOJE).comHora.some(x=>x.id==='t3'),false);
  assert.equal(semana(a.registros,dia)[0].registros.find(x=>x.id==='t3').revisao,1);
});
