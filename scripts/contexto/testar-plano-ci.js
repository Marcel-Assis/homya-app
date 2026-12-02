const { classificar, parseDiff, complementos } = require('./plano-ci');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const p = (path, status = 'M') => ({ path, status });
test('curadoria isolada não roda aplicação nem banco', () => {
  const r = classificar([p('docs/product/curadoria/inventario/3.1/README.md')], { pronto: true });
  assert.equal(r.modo, 'documental'); assert.equal(r.curadoria, true); assert.equal(r.banco, false);
});
test('código localizado em rascunho usa seleção; PR pronto usa tudo', () => {
  const a = [p('src/regras/carro.ts'), p('docs/product/modulos/carro.md')];
  assert.equal(classificar(a).modo, 'seletivo');
  assert.equal(classificar(a, { pronto: true }).modo, 'completo');
});
test('autenticação, dados, tema, UI compartilhada e configuração exigem tudo', () => {
  for (const a of ['src/dados/fila.ts','src/auth/login.ts','src/tema/tokens.ts','src/components/ui/Botao.tsx','package-lock.json','scripts/contexto/verificar.js','.github/workflows/testes.yml']) {
    assert.equal(classificar([p(a)]).modo, 'completo', a);
  }
});
test('banco e exclusões não são descartados', () => {
  const r = classificar([p('supabase/migrations/teste.sql', 'D')]);
  assert.equal(r.banco, true); assert.equal(r.modo, 'completo');
  assert.equal(classificar([p('src/regras/carro.ts','D')]).modo, 'completo');
});
test('diff vazio, falha de git e solicitação integral são distintos', () => {
  assert.equal(classificar([]).modo, 'nenhum');
  assert.equal(classificar([], { incerto: true }).modo, 'completo');
  assert.equal(classificar([], { tudo: true }).modo, 'completo');
});
test('diff NUL conserva espaços e remoções, falha se malformado', () => {
  assert.deepEqual(parseDiff('M\0docs/a b.md\0D\0src/a.ts\0'), [p('docs/a b.md'),p('src/a.ts','D')]);
  assert.throws(() => parseDiff('M\0'));
});

test('contratos de organização, finanças e casa ampliam sem duplicar', () => {
  const c = complementos(['src/components/tarefas/Agenda.tsx', 'src/app/(abas)/compras.tsx', 'src/components/casa/X.tsx']);
  assert.deepEqual(c.grupos, ['organizacao', 'compras-financas', 'casa-pedidos']);
  assert.ok(c.testes.includes('__tests__/ligacoes.test.tsx'));
  assert.ok(c.testes.includes('__tests__/dieta-compra.test.ts'));
  assert.ok(c.testes.includes('__tests__/pedidos.test.ts'));
  assert.equal(new Set(c.testes).size, c.testes.length);
});
test('complementos não dispensam regressão nem são acionados por mera documentação', () => {
  const a = [p('src/components/compras/Item.tsx')];
  assert.equal(classificar(a).modo, 'seletivo');
  assert.ok(classificar(a).complementos.testes.includes('__tests__/compras.test.ts'));
  assert.deepEqual(classificar(a, { pronto: true }).complementos.testes, []);
  assert.deepEqual(classificar([p('docs/product/modulos/compras.md')]).complementos.testes, []);
  assert.deepEqual(classificar([p('__tests__/compras.test.ts')]).complementos.testes, []);
});

test('regras puras isoladas do assistente selecionam contratos complementares no rascunho; release continua full',()=>{
  for(const path of ['planejador','controleRevisao','lacunas']){
    const a=[p('src/dados/regras/assistente/'+path+'.ts')];
    assert.equal(classificar(a).modo,'seletivo');
    assert.ok(classificar(a).complementos.testes.includes('__tests__/assistente-contrato.test.ts'));
    assert.equal(classificar(a,{pronto:true}).modo,'completo');
  }
  for(const path of ['src/dados/assistente.ts','src/dados/regras/assistente/chatgptLocal.ts','supabase/functions/assistente/contrato.ts'])assert.equal(classificar([p(path)]).modo,'completo');
});

test('protótipo isolado usa suíte nativa também no PR pronto; não dispensa full explícito',()=>{
  const a=[p('prototipos/homya-2/primeira-fatia/modelo.mjs'),p('docs/evolution/homya-2/primeira-fatia.md')];
  assert.equal(classificar(a).modo,'prototipo');
  assert.equal(classificar(a,{pronto:true}).modo,'prototipo');
  assert.equal(classificar(a,{tudo:true}).modo,'completo');
  assert.equal(classificar(a,{incerto:true}).modo,'completo');
  assert.equal(classificar([...a,p('src/dados/fila.ts')]).modo,'completo');
  assert.equal(classificar([...a,p('prototipos/homya-2/primeira-fatia/desconhecido.mjs')]).modo,'completo');
  assert.equal(classificar([p('prototipos/homya-2/primeira-fatia/modelo.mjs','D')]).modo,'completo');
  assert.equal(classificar([...a,p('.github/workflows/testes.yml')]).modo,'completo');
});

test('candidata H2 isolada preserva regressão de código mas dispensa apenas web H1',()=>{
  const a=[p('ambientes/homya-2/candidatas/recibos_tarefas.sql'),p('ambientes/homya-2/candidatas/recibos_tarefas.test.sql','A'),p('ambientes/homya-2/testes/http_recibos.py'),p('.github/workflows/banco-h2.yml'),p('docs/evolution/homya-2/recibos-persistidos-candidata.md')];
  for(const pronto of [false,true]){
    const r=classificar(a,{pronto});
    assert.equal(r.modo,'completo');
    assert.equal(r.webH1,false);
  }
  for(const extra of ['src/dados/homya2/authH2.ts','src/dados/fila.ts','package-lock.json','ambientes/homya-2/supabase/config.toml','ambientes/homya-2/candidatas/desconhecida.sql','supabase/migrations/x.sql','.github/workflows/testes.yml','docs/product/catalogos/funcionalidades/assistente.yaml']){
    assert.equal(classificar([...a,p(extra)],{pronto:true}).webH1,true,extra);
  }
  assert.equal(classificar([...a,p('ambientes/homya-2/candidatas/series_tarefas.sql','D')]).webH1,true);
  assert.equal(classificar(a,{tudo:true}).webH1,true);
  assert.equal(classificar(a,{incerto:true}).webH1,true);
  assert.equal(classificar([p('.github/workflows/banco-h2.yml')]).webH1,true);
  assert.equal(classificar([],{incerto:true}).webH1,true);
});

test('candidatas de organização H2 conhecidas dispensam apenas web H1 em diff isolado',()=>{
  const nomes=['criacao_series','recorte_ocorrencias','aprovacao_ocorrencias','detalhes_tarefas','compromissos','habitos','rotinas','consulta_organizacao','confirmacao_series','transporte_organizacao','transporte_dominios','orcamento_ia'];
  for(const n of nomes){
    const r=classificar([p('ambientes/homya-2/candidatas/'+n+'.sql')],{pronto:true});
    assert.equal(r.modo,'completo');assert.equal(r.webH1,false,n);
  }
  assert.equal(classificar([p('ambientes/homya-2/candidatas/habitos_rotinas.test.sql')]).webH1,false);
  assert.equal(classificar([p('ambientes/homya-2/testes/concorrencia_series.py')]).webH1,false);
  assert.equal(classificar([p('ambientes/homya-2/candidatas/orcamento_ia.sql'),p('tsconfig.json')],{pronto:true}).webH1,true);
});
