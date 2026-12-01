import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { catalogoCapacidades } from '../../supabase/functions/assistente/ia.ts';
import { criarPonte, validarContextoLocal, interpretarChatGPTLocal } from './ponte-chatgpt.mjs';
const codigo='a'.repeat(64);
const corpo={texto:'Crie tarefa',hoje:'2026-12-02',agora:'08:00',itens:[],memoria:[]};
const pedido={versao:1,intencoes:[{tipo:'criar_tarefa',titulo:'Arrumar a sala'}]};
test('contexto fechado, sem dados de conta ou refs duplicadas',()=>{
  assert.equal(validarContextoLocal({...corpo,owner:'outra'}),null);
  assert.equal(validarContextoLocal({...corpo,hoje:'2026-02-30'}),null);
  assert.equal(validarContextoLocal({...corpo,itens:[{ref:'r1',titulo:'x',origem:'tarefa',id:'privado'}]}),null);
  assert.equal(validarContextoLocal({...corpo,itens:[{ref:'r1',titulo:'x',origem:'tarefa'},{ref:'r1',titulo:'y',origem:'tarefa'}]}),null);
  assert.equal(validarContextoLocal(corpo).pedido,'Crie tarefa');
});
test('interpretação só retorna contrato válido; sem ferramenta livre',async()=>{
  const fake = {streamResponse:async o=>{assert.equal(o.model,'modelo-teste');assert.equal(o.input[0].role,'user');return {text:JSON.stringify(pedido)};}};
  assert.deepEqual(await interpretarChatGPTLocal(fake,'modelo-teste',validarContextoLocal(corpo),AbortSignal.timeout(1000)),pedido);
  assert.equal(await interpretarChatGPTLocal({streamResponse:async()=>({text:'{"versao":1,"intencoes":[{"tipo":"sql"}]}'})},'modelo-teste',validarContextoLocal(corpo)),null);
});
test('ponte exige origem loopback, pareamento e corpo válido antes de consumir assinatura',async()=>{
  let chamadas=0;
  const s=criarPonte({codigo,interpretar:async()=>{chamadas++;return pedido;}});
  await new Promise(ok=>s.listen(0,'127.0.0.1',ok));
  const enviar=(origin,chave,body,host)=>new Promise((ok,fail)=>{
    const r=http.request({hostname:'127.0.0.1',port:s.address().port,path:'/interpretar',method:'POST',headers:{origin,'content-type':'application/json','x-homya-pareamento':chave,'x-homya-catalogo':'1',...(host?{host}:{})}},res=>{
      res.resume();res.on('end',()=>ok(res.statusCode));
    });
    r.on('error',fail);r.end(JSON.stringify(body));
  });
  try {
    assert.equal(await enviar('https://homya.app',codigo,corpo),403);
    assert.equal(await enviar('http://localhost:8081','b'.repeat(64),corpo),403);
    assert.equal(await enviar('http://localhost:8081',codigo,corpo,'malicioso.invalid'),403);
    assert.equal(await enviar('http://localhost:8081',codigo,{...corpo,extra:'x'}),400);
    assert.equal(chamadas,0);
    assert.equal(await enviar('http://127.0.0.1:8081',codigo,corpo),200);
    assert.equal(chamadas,1);
  } finally {await new Promise(ok=>s.close(ok));}
});


test('descoberta requer pareamento, não consome franquia e rejeita versão antiga',async()=>{
  let chamadas=0;
  const s=criarPonte({codigo,interpretar:async()=>{chamadas++;return pedido;}});
  await new Promise(ok=>s.listen(0,'127.0.0.1',ok));
  const base='http://127.0.0.1:'+s.address().port;
  try {
    const headers={origin:'http://localhost:8081','x-homya-pareamento':codigo};
    const negado=await fetch(base+'/capacidades',{headers:{...headers,'x-homya-pareamento':'b'.repeat(64)}});
    assert.equal(negado.status,403); await negado.text();
    const r=await fetch(base+'/capacidades',{headers});
    assert.equal(r.status,200);
    assert.deepEqual((await r.json()).catalogo,catalogoCapacidades());
    const antiga=await fetch(base+'/interpretar',{method:'POST',headers:{...headers,'content-type':'application/json','x-homya-catalogo':'0'},body:JSON.stringify(corpo)});
    assert.equal(antiga.status,409); await antiga.text();
    assert.equal(chamadas,0);
  } finally {await new Promise(ok=>s.close(ok));}
});
