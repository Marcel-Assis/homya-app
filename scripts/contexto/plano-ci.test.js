const { classificar, parseDiff } = require('./plano-ci');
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
