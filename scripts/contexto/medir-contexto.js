/* Medição de contexto (docs/product/medicao-contexto.md): para cada caso, compara a investigação "tradicional"
   (grep do termo em src/ e leitura dos arquivos achados inteiros; num problema, abrir inteiros os arquivos que o texto dele cita),
   a busca COMPETENTE (rg -n do termo e leitura seletiva: ±15 linhas em volta de cada acerto, até 30 acertos; num problema,
   ±15 linhas em volta das linhas que o texto cita) e o npm run context (a saída e só as linhas indicadas).
   Mede caracteres, linhas, arquivos, tempo e se os símbolos esperados (o gabarito, conferido à mão no código) aparecem.
   Tokens só como estimativa (caracteres / 4), rotulada. Uso: node scripts/contexto/medir-contexto.js [--json] */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = require('./lib/base');

const CASOS = [
  { caso: 'Calorias de hoje', consulta: 'calorias de hoje', grep: 'kcal', gabarito: ['Registrar.tsx#KcalDeHoje', 'energia.ts#balancoDoDia', 'dieta.ts#kcalDoDia'] },
  { caso: 'Registro de água', consulta: 'registro de água', grep: 'agua', gabarito: ['Registrar.tsx#Agua', 'agua.ts#aguaDoDia'] },
  { caso: 'Erro ao finalizar compra', consulta: 'erro ao finalizar compra', grep: 'finaliz', gabarito: ['compras.ts#useCompras.finalizar', 'mercado.tsx#Finalizar'] },
  { caso: 'Notificações', consulta: 'notificações', grep: 'notifica', gabarito: ['avisos.ts#useAvisos', 'Ajustes.tsx#OQueAvisar', 'Sino.tsx#SinoProvider'] },
  { caso: 'Sincronização (fila offline)', consulta: 'sincronização', grep: 'fila', gabarito: ['fila.ts#gravarLinha', 'partes.ts#lerPartes', 'dados.tsx#DadosProvider'] },
  { caso: 'Integração multimódulo: custo da dieta (dieta → compras → dinheiro)', consulta: 'custo mensal da dieta', grep: 'dieta', gabarito: ['dieta.ts#listaDaDieta', 'dieta.ts#gastoReal', 'dieta.ts#precoDoAlimento'] },
  { caso: 'IA-001 (compras sem preço)', consulta: 'IA-001', abrir: ['src/components/compras/Item.tsx'], linhas: [['src/components/compras/Item.tsx', 166, 166]], gabarito: ['compras/Item.tsx'] },
  { caso: 'IA-079 (fila)', consulta: 'IA-079', abrir: ['src/dados/fila.ts', 'src/dados/fila-regras.ts'], linhas: [['src/dados/fila.ts', 59, 69], ['src/dados/fila-regras.ts', 27, 41], ['src/dados/fila.ts', 140, 140]], gabarito: ['fila.ts'] },
  { caso: 'IA-009 (dieta põe na lista)', consulta: 'IA-009', abrir: ['src/components/eu/Registrar.tsx', 'src/dados/regras/habitos/dieta.ts'], linhas: [['src/components/eu/Registrar.tsx', 1158, 1161], ['src/dados/regras/habitos/dieta.ts', 537, 576]], gabarito: ['habitos/dieta.ts', 'eu/Registrar.tsx'] },
];

const linhasDe = p => fs.readFileSync(path.join(B.RAIZ, p), 'utf8');
function tradicional(re, abrir) {
  const achados = abrir || execFileSync('grep', ['-rliE', re, 'src', '--include=*.ts', '--include=*.tsx'], { cwd: B.RAIZ, encoding: 'utf8' }).trim().split('\n').filter(Boolean);
  let chars = 0, linhas = 0;
  for (const p of achados) { const t = linhasDe(p); chars += t.length; linhas += t.split('\n').length; }
  return { arquivos: achados.length, linhas, chars, achados };
}
/* busca competente: rg -n e só as janelas em volta dos acertos (o que uma pessoa experiente faria sem o índice) */
const JANELA = 15;
function competente(re, linhasCitadas) {
  let hits = [];
  let saidaRg = '';
  if (linhasCitadas) hits = linhasCitadas.map(([p, de, ate]) => [p, de, ate]);
  else {
    saidaRg = execFileSync('rg', ['-n', '-i', '--sort', 'path', '-e', re, 'src', '-g', '*.ts', '-g', '*.tsx'], { cwd: B.RAIZ, encoding: 'utf8', maxBuffer: 32 << 20 });
    hits = saidaRg.trim().split('\n').filter(Boolean).slice(0, 30).map(l => { const m = l.match(/^([^:]+):(\d+):/); return [m[1], Number(m[2]), Number(m[2])]; });
  }
  /* junta janelas que se sobrepõem no mesmo arquivo */
  const porArq = new Map();
  for (const [p, de, ate] of hits) porArq.set(p, [...(porArq.get(p) || []), [Math.max(1, de - JANELA), ate + JANELA]]);
  let chars = saidaRg.length, linhas = saidaRg ? saidaRg.split('\n').length : 0;
  const lidas = [];
  for (const [p, js] of porArq) {
    const t = linhasDe(p).split('\n');
    js.sort((a, b) => a[0] - b[0]);
    const unidas = [];
    for (const j of js) if (unidas.length && j[0] <= unidas[unidas.length - 1][1]) unidas[unidas.length - 1][1] = Math.max(unidas[unidas.length - 1][1], j[1]); else unidas.push([...j]);
    for (const [de, ate] of unidas) { const pedaco = t.slice(de - 1, ate); chars += pedaco.join('\n').length; linhas += pedaco.length; lidas.push([p, de, ate]); }
  }
  return { arquivos: porArq.size, linhas, chars, lidas, acertosRg: saidaRg ? saidaRg.trim().split('\n').length : hits.length };
}
/* o gabarito está numa janela lida? (o símbolo é definido dentro de uma janela, ou é só o arquivo) */
function competenteAchou(c, g) {
  const [arq, sim] = g.split('#');
  return c.lidas.some(([p, de, ate]) => {
    if (!p.endsWith(arq)) return false;
    if (!sim) return true;
    const nome = sim.split('.').pop();
    const t = linhasDe(p).split('\n');
    return t.slice(de - 1, ate).some(l => new RegExp(`\\b(function|const|let)\\s+${nome}\\b|\\b${nome}\\s*[:=]\\s*(useCallback|\\()`).test(l));
  });
}
function novo(q) {
  const t0 = Date.now();
  const saida = execFileSync(process.execPath, ['scripts/contexto/contexto.js', q], { cwd: B.RAIZ, encoding: 'utf8', maxBuffer: 8 << 20 });
  const ms = Date.now() - t0;
  /* as linhas indicadas: "    simbolo :A-B" ou ":A-A" */
  let linhasCod = 0;
  let charsCod = 0;
  const arqs = new Set();
  let arqAtual = null;
  for (const l of saida.split('\n')) {
    const a = l.match(/^- ((?:src)\/\S+) \(/);
    if (a) arqAtual = a[1], arqs.add(a[1]);
    const m = l.match(/^\s{4}.*?:(\d+)(?:-(\d+))?/);
    if (m && arqAtual) {
      const de = Number(m[1]), ate = Number(m[2] || m[1]);
      linhasCod += ate - de + 1;
      charsCod += linhasDe(arqAtual).split('\n').slice(de - 1, ate).join('\n').length;
    }
  }
  /* custo real = a saída + ler as linhas indicadas */
  return { saida, ms, chars: saida.length, linhas: saida.split('\n').length, arquivos: arqs.size, linhasCod, total: saida.length + charsCod };
}
const acha = (texto, g) => {
  const [arq, sim] = g.split('#');
  if (!sim) return texto.includes(arq);
  const nome = sim.includes('.') ? sim : sim;
  return texto.split('\n').some((l, i, ls) => l.includes(` ${nome} :`) && ls.slice(Math.max(0, i - 40), i).reverse().find(x => /^- src\//.test(x))?.includes(arq));
};

const res = CASOS.map(c => {
  const t = tradicional(c.grep, c.abrir);
  const k = competente(c.grep, c.linhas);
  const n = novo(c.consulta);
  /* problema já localizado: o modo compacto no primeiro trecho citado */
  const cp = c.linhas ? execFileSync(process.execPath, ['scripts/contexto/contexto.js', `${c.linhas[0][0]}:${c.linhas[0][1]}-${c.linhas[0][2]}`], { cwd: B.RAIZ, encoding: 'utf8' }) : null;
  const achou = c.gabarito.map(g => [g, acha(n.saida, g)]);
  const tradAchou = c.gabarito.filter(g => t.achados.some(p => p.endsWith(g.split('#')[0]))).length;
  return { caso: c.caso, consulta: c.consulta, grep: c.grep || `abrir ${c.abrir.join(', ')}`, tradicional: { arquivos: t.arquivos, linhas: t.linhas, chars: t.chars, gabarito: `${tradAchou}/${c.gabarito.length}` },
    competente: { acertosRg: k.acertosRg, arquivos: k.arquivos, linhas: k.linhas, chars: k.chars, gabarito: `${c.gabarito.filter(g => competenteAchou(k, g)).length}/${c.gabarito.length}` },
    compacto: cp ? { chars: cp.length } : null,
    novo: { ms: n.ms, total: n.total, saidaChars: n.chars, saidaLinhas: n.linhas, arquivos: n.arquivos, linhasDeCodigo: n.linhasCod, gabarito: `${achou.filter(a => a[1]).length}/${c.gabarito.length}`, faltou: achou.filter(a => !a[1]).map(a => a[0]) } };
});
if (process.argv.includes('--json')) console.log(JSON.stringify(res, null, 1));
else for (const r of res) console.log(`${r.caso}\n  tradicional: ${r.tradicional.arquivos} arquivos, ${r.tradicional.linhas} linhas, ${r.tradicional.chars} caracteres (gabarito nos arquivos: ${r.tradicional.gabarito})\n  rg -n + leitura seletiva: ${r.competente.acertosRg} acertos, ${r.competente.arquivos} arquivos, ${r.competente.linhas} linhas, ${r.competente.chars} caracteres (gabarito nas janelas lidas: ${r.competente.gabarito})\n  context: total ${r.novo.total} caracteres (saída ${r.novo.saidaChars} + as linhas indicadas), ${r.novo.arquivos} arquivos indicados, ${r.novo.linhasDeCodigo} linhas de código indicadas, ${r.novo.ms} ms, gabarito ${r.novo.gabarito}${r.novo.faltou.length ? ' (faltou: ' + r.novo.faltou.join(', ') + ')' : ''}${r.compacto ? `\n  context compacto (arquivo:linha do problema): ${r.compacto.chars} caracteres` : ''}`);
