#!/usr/bin/env node
/* Plano conservador compartilhado entre agentes e CI. Não usa permissões nem toca produção. */
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const RAIZ = path.resolve(__dirname, '../..');
const DOCS = /^(docs\/.*\.(md|csv|json|ya?ml|txt)$|(?:AGENTS|CLAUDE|HOMYA|LEIA-ME|README)\.md$)/i;
/* Envio às lojas: o eas.json e o que só o build das lojas usa. Não muda o app nem a web, então não pede regressão
   (Gus, 14/12/2026). O app.json fica fora daqui: ele entra na compilação da web. */
const LOJAS = /^(eas\.json$|lojas\/|\.github\/workflows\/lojas\.yml$)/;
const CURADORIA = /^docs\/product\/curadoria\//;
const BANCO = /^(supabase\/|scripts\/banco\/|src\/dados\/banco\.tipos\.ts$|\.github\/workflows\/banco\.yml$)/;
// Lista de permissão estreita: o que não conseguimos classificar exige regressão.
const CODIGO = /^(src|__tests__)\/.*\.(tsx?|jsx?)$/;
const CRITICO = /^(src\/(dados|auth|tema|components\/ui)\/|src\/app\/.*_layout\.|__tests__\/apoio\/|src\/.*(?:auth|sessao|sincron|permiss|recorr|assinatura|entitlement|revenuecat|notifica|fila|cache|privacidade)[^/]*\.(tsx?|jsx?)$)/i;
const DOC_VIVA = /^(docs\/|scripts\/contexto\/|(?:AGENTS|CLAUDE|HOMYA|LEIA-ME|README)\.md$)/;
/* Complementos conservadores de contratos conhecidos. Só ampliam a seleção; não substituem
   as dependências descobertas pelo Jest nem a regressão final. Referência: docs/product/testes/fora-do-jest.md. */
const GRUPOS = [
  { id:'organizacao', caminho:/^src\/(?:components\/(?:tarefas|hoje|rotina|projetos|habitos|agenda)\/|app\/(?:\([^/]+\)\/)?(?:tarefas|hoje|rotina|projeto|projetos|habito|habitos|agenda)(?:\/|\.))/i, suites:['tarefas','hoje','amanha','agenda-habito','projetos','dia-escolhido','ligacoes.tsx'] },
  { id:'compras-financas', caminho:/^src\/(?:components\/(?:compras|dinheiro)\/|app\/(?:\([^/]+\)\/)?(?:compras|dinheiro|carro|conta)(?:\/|\.))/i, suites:['compras','compras-registrar','bolsos','dinheiro','dinheiro-gasto','paginas-dinheiro','dieta-compra','ligacoes.tsx','hoje'] },
  { id:'casa-pedidos', caminho:/^src\/(?:components\/(?:casa|pedidos|gamificacao)\/|app\/(?:\([^/]+\)\/)?(?:casa|pedidos)(?:\/|\.))/i, suites:['pedidos','casa','pontos-pwa','morador','ligacoes.tsx','hoje'] }
];
function complementos(arquivos) {
  const grupos=GRUPOS.filter(g=>arquivos.some(a=>g.caminho.test(a)));
  const testes=[...new Set(grupos.flatMap(g=>g.suites.map(s=>'__tests__/'+(s.endsWith('.tsx')?s.replace(/\.tsx$/,'.test.tsx'):s+'.test.ts'))))].sort();
  return { grupos:grupos.map(g=>g.id), testes };
}

function classificar(arquivos, { pronto = false, tudo = false, incerto = false } = {}) {
  const itens = [...new Map(arquivos.map(a => [a.path, a])).values()];
  const nomes = itens.map(a => a.path);
  const banco = nomes.some(p => BANCO.test(p));
  const curadoria = nomes.some(p => CURADORIA.test(p));
  const docs = tudo || incerto || nomes.some(p => DOC_VIVA.test(p) || CODIGO.test(p) || BANCO.test(p));
  const soDocs = nomes.length > 0 && nomes.every(p => DOCS.test(p));
  const soDocsELojas = nomes.length > 0 && nomes.every(p => DOCS.test(p) || LOJAS.test(p));
  const criticos = itens.filter(a => !DOCS.test(a.path) && !LOJAS.test(a.path) && (a.status === 'D' || a.status === 'T' || !CODIGO.test(a.path) || CRITICO.test(a.path) || BANCO.test(a.path)));
  let modo, motivo;
  if (tudo || incerto) { modo = 'completo'; motivo = 'solicitação integral ou diff incerto'; }
  else if (!nomes.length) { modo = 'nenhum'; motivo = 'nenhuma alteração detectada'; }
  else if (soDocs) { modo = 'documental'; motivo = 'somente documentação'; }
  else if (soDocsELojas) { modo = 'documental'; motivo = 'somente envio às lojas (eas.json, lojas/) e documentação: não muda o app'; }
  /* Rascunho ou pronto dá o mesmo plano: o CI roda uma vez por commit (Gus, 14/12/2026). PR pronto também usa a seleção por impacto: o Gus quer lotes grandes e só os testes do que mudou (04/12/2026, DEC-M-021).
     A regressão inteira fica para arquivo crítico (compartilhado por todas as telas), diff incerto e acionamento manual. */
  else if (criticos.length) { modo = 'completo'; motivo = 'arquivo crítico, removido ou não classificado'; }
  else { modo = 'seletivo'; motivo = 'código localizado: dependências do Jest e fallback'; }
  return { modo, motivo, arquivos: nomes, criticos: criticos.map(a => a.path), banco, docs, curadoria, codigo: nomes.filter(p => CODIGO.test(p)), complementos: modo === 'seletivo' ? complementos(nomes) : { grupos: [], testes: [] } };
}
function git(args) {
  const r = spawnSync('git', args, { cwd: RAIZ, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (r.error || r.status !== 0) throw new Error('git ' + args.join(' ') + ': ' + (r.error?.message || r.stderr || r.status));
  return r.stdout;
}
function parseDiff(s) {
  const partes = s.split('\0').filter(Boolean), saida = [];
  if (partes.length % 2) throw new Error('diff inesperado');
  for (let i = 0; i < partes.length; i += 2) saida.push({ status: partes[i], path: partes[i + 1] });
  return saida;
}
function coletar(base = 'origin/main', local = true) {
  const ponto = git(['merge-base', 'HEAD', base]).trim();
  if (!ponto) throw new Error('sem merge-base');
  const arquivos = parseDiff(git(['diff', '--name-status', '-z', '--no-renames', ponto, ...(local ? [] : ['HEAD'])]));
  if (local) for (const p of git(['ls-files', '--others', '--exclude-standard', '-z']).split('\0').filter(Boolean)) arquivos.push({ status: 'A', path: p });
  return arquivos;
}
if (require.main === module) {
  const args = process.argv.slice(2), i = args.indexOf('--base');
  let plano;
  try { plano = classificar(coletar(i >= 0 ? args[i+1] : undefined, !args.includes('--ci')), { pronto: args.includes('--pronto'), tudo: args.includes('--tudo') }); }
  catch (e) { plano = classificar([], { incerto: true }); plano.motivo += ': ' + e.message; plano.banco = true; }
  console.log(JSON.stringify(plano, null, args.includes('--compacto') ? 0 : 2));
}
module.exports = { classificar, parseDiff, coletar, complementos };
