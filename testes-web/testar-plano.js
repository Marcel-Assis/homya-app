const {test}=require('node:test');
const assert=require('node:assert/strict');
const {plano}=require('./plano');
const lista=['/','/tarefas','/hoje/assistente','/compras','/habito/h1','/casa','/entrar'];
test('full preserva todos os casos em cada tema sem repetição, inclusive com 1 worker',()=>{
  for(const n of [1,2,3,4]){
    const p=plano(lista,['--workers',String(n)]);
    const casos=p.tarefas.flatMap(t=>t.rotas.map(r=>t.tema+'|'+r)).sort();
    assert.deepEqual(casos,p.casos.map(t=>t.tema+'|'+t.rota).sort());
    assert.equal(new Set(casos).size,2*lista.length);
  }
});
test('seleção explícita, dois temas e integração sem duplicatas',()=>{
  assert.deepEqual(plano(lista,['--modo','quick','--rota','/tarefas']).selecionadas,['/tarefas']);
  assert.deepEqual(plano(lista,['--modo','integration','--grupo','organizacao','--rota','/compras']).selecionadas,['/','/tarefas','/hoje/assistente','/compras','/habito/h1']);
});
test('não aceita modo vazio, rota desconhecida, seleção full reduzida ou workers inválidos',()=>{
  for(const a of [['--modo','quick'],['--modo','integration'],['--rota','/tarefas'],['--modo','quick','--rota','/nao-existe'],['--modo','integration','--grupo','constructor'],['--workers','0'],['--workers','5'],['--modo','x']])assert.throws(()=>plano(lista,a));
  assert.throws(()=>plano([]));assert.throws(()=>plano(['/','/']));
});
