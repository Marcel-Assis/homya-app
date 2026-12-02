#!/usr/bin/env node
/* Plano conservador compartilhado entre agentes e CI. Não usa permissões nem toca produção. */
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const RAIZ = path.resolve(__dirname, '../..');
const DOCS = /^(docs\/.*\.(md|csv|json|ya?ml|txt)$|(?:AGENTS|CLAUDE|HOMYA|LEIA-ME|README)\.md$)/i;
// Somente o estudo estático explicitamente inventariado, fora do build Expo/Worker.
// Novos caminhos, remoções e alterações em ferramentas continuam conservadores.
const PROTOTIPO = /^prototipos\/homya-2\/primeira-fatia\/(?:index\.html|estilo\.css|interface\.mjs|modelo\.mjs|modelo\.test\.mjs|README\.md)$/;
const CURADORIA = /^docs\/product\/curadoria\//;
const BANCO = /^(supabase\/|scripts\/banco\/|src\/dados\/banco\.tipos\.ts$|\.github\/workflows\/banco\.yml$)/;
// Lista de permissão estreita: o que não conseguimos classificar exige regressão.
const CODIGO = /^(src|__tests__)\/.*\.(tsx?|jsx?)$/;
const CRITICO = /^(src\/(dados|auth|tema|components\/ui)\/|src\/app\/.*_layout\.|__tests__\/apoio\/|src\/.*(?:auth|sessao|sincron|permiss|recorr|assinatura|entitlement|revenuecat|notifica|fila|cache|privacidade)[^/]*\.(tsx?|jsx?)$)/i;
const DOC_VIVA = /^(docs\/|scripts\/contexto\/|(?:AGENTS|CLAUDE|HOMYA|LEIA-ME|README)\.md$)/;
/* Complementos conservadores de contratos conhecidos. Só ampliam a seleção; não substituem
   as dependências descobertas pelo Jest nem a regressão final. Referência: docs/product/testes/fora-do-jest.md. */
const GRUPOS = [
  { id:'core-assistente', caminho:/^src\/dados\/regras\/assistente\/(planejador|controleRevisao|lacunas)\.ts$/, suites:['assistente-planejador','assistente-revisao','assistente-operacoes','assistente-contrato','assistente-lacunas'] },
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
  const prototipo = itens.some(a => PROTOTIPO.test(a.path));
  const soPrototipo = prototipo && itens.every(a => (DOCS.test(a.path) || PROTOTIPO.test(a.path)) && ['A','M'].includes(a.status));
  const soDocs = nomes.length > 0 && nomes.every(p => DOCS.test(p));
  // Apenas candidatas SQL/Python conhecidas e docs de evolução H2: não são
  // insumos do build Expo H1. Mudança desconhecida, exclusão, config, código
  // ou --tudo conserva a regressão web. Banco H2 e SDK continuam obrigatórios.
  const candidatoH2 = /^ambientes\/homya-2\/(?:candidatas\/(?:recibos_tarefas|series_tarefas|operacoes_ocorrencias|criacao_series|recorte_ocorrencias|aprovacao_ocorrencias|detalhes_tarefas|compromissos|habitos|rotinas|organizacao_pessoal|habitos_rotinas|consulta_organizacao|confirmacao_series|transporte_organizacao|transporte_dominios|orcamento_ia)(?:\.test)?\.sql|testes\/(?:http_recibos|concorrencia_ocorrencias|concorrencia_series)\.py)$/;
  const docH2 = /^docs\/evolution\/homya-2\/[^/]+\.md$/;
  const somenteBancoH2 = !tudo && !incerto && itens.some(a => candidatoH2.test(a.path)) &&
    itens.every(a => ['A','M'].includes(a.status) && (candidatoH2.test(a.path) || docH2.test(a.path) || a.path === '.github/workflows/banco-h2.yml'));
  const webH1 = !somenteBancoH2;

  // Exceção estreita para funções puras já isoladas e testadas, nunca para contratos, fila, banco ou adaptadores.
  const regraPura = /^src\/dados\/regras\/assistente\/(planejador|controleRevisao|lacunas)\.ts$/;
  const criticos = itens.filter(a => !DOCS.test(a.path) && (a.status === 'D' || a.status === 'T' || !CODIGO.test(a.path) || (CRITICO.test(a.path) && !regraPura.test(a.path)) || BANCO.test(a.path)));
  let modo, motivo;
  if (tudo || incerto) { modo = 'completo'; motivo = 'solicitação integral ou diff incerto'; }
  else if (!nomes.length) { modo = 'nenhum'; motivo = 'nenhuma alteração detectada'; }
  else if (soDocs) { modo = 'documental'; motivo = 'somente documentação'; }
  else if (soPrototipo) { modo = 'prototipo'; motivo = 'estudo estático isolado; executar sua suíte nativa, sem build H1'; }
  else if (pronto || criticos.length) { modo = 'completo'; motivo = pronto ? 'PR funcional pronto: regressão no SHA atual' : 'arquivo crítico, removido ou não classificado'; }
  else { modo = 'seletivo'; motivo = 'código localizado: dependências do Jest e fallback'; }
  return { modo, motivo, webH1, arquivos: nomes, criticos: criticos.map(a => a.path), banco, docs, curadoria, prototipo, codigo: nomes.filter(p => CODIGO.test(p)), complementos: modo === 'seletivo' ? complementos(nomes) : { grupos: [], testes: [] } };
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
