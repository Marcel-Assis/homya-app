const { classificar, parseDiff, complementos, limiteSementes } = require('./plano-ci');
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

test('lote isolado v2 amplia limite sem dispensar descoberta; legado e críticos não ampliam', () => {
  const a = ['src/homya2/core/a.ts','src/homya2/plugins/b.ts','src/homya2/tema/c.ts','src/homya2/telas/D.tsx','__tests__/homya2-lote.test.ts'].map(x=>p(x));
  assert.equal(limiteSementes(classificar(a)),16);
  assert.equal(limiteSementes(classificar([...a,p('src/components/hoje/Resumo.tsx')])),4);
  assert.equal(limiteSementes(classificar(a,{pronto:true})),4);
  assert.equal(limiteSementes(classificar([...a,p('src/homya2/core/auth.ts')])),4);
  assert.equal(limiteSementes(classificar([...a,p('src/homya2/core/antigo.ts','D')])),4);
  assert.equal(limiteSementes(classificar([...a,p('__tests__/outro.test.ts')])),4);
});
