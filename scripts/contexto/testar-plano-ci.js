const { classificar, parseDiff, complementos } = require('./plano-ci');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const p = (path, status = 'M') => ({ path, status });
test('curadoria isolada não roda aplicação nem banco', () => {
  const r = classificar([p('docs/product/curadoria/inventario/3.1/README.md')], { pronto: true });
  assert.equal(r.modo, 'documental'); assert.equal(r.curadoria, true); assert.equal(r.banco, false);
});
test('código localizado usa seleção, em rascunho e no PR pronto (DEC-M-021)', () => {
  const a = [p('src/regras/carro.ts'), p('docs/product/modulos/carro.md')];
  assert.equal(classificar(a).modo, 'seletivo');
  assert.equal(classificar(a, { pronto: true }).modo, 'seletivo');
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
test('complementos valem também no PR pronto e não são acionados por mera documentação', () => {
  const a = [p('src/components/compras/Item.tsx')];
  assert.equal(classificar(a).modo, 'seletivo');
  assert.ok(classificar(a).complementos.testes.includes('__tests__/compras.test.ts'));
  assert.ok(classificar(a, { pronto: true }).complementos.testes.includes('__tests__/compras.test.ts'));
  assert.deepEqual(classificar([p('docs/product/modulos/compras.md')]).complementos.testes, []);
  assert.deepEqual(classificar([p('__tests__/compras.test.ts')]).complementos.testes, []);
});

test('envio às lojas não pede regressão, mas o app.json e código junto pedem', () => {
  for (const a of ['eas.json', '.github/workflows/lojas.yml', 'lojas/ficha.md']) {
    const r = classificar([p(a), p('docs/product/padroes/expo.md')]);
    assert.equal(r.modo, 'documental', a); assert.deepEqual(r.criticos, []);
  }
  assert.equal(classificar([p('app.json')]).modo, 'completo');
  assert.equal(classificar([p('eas.json'), p('src/dados/fila.ts')]).modo, 'completo');
  assert.equal(classificar([p('eas.json'), p('src/regras/carro.ts')]).modo, 'seletivo');
});
