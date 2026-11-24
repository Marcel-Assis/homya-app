/* Medição de contexto (docs/product/medicao-contexto.md): para cada caso, compara a investigação "tradicional"
   (grep do termo em src/ e leitura dos arquivos achados inteiros; num problema, abrir inteiros os arquivos que o texto dele cita) com o npm run context (a saída e só as linhas indicadas).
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
  { caso: 'IA-001 (compras sem preço)', consulta: 'IA-001', abrir: ['src/components/compras/Item.tsx'], gabarito: ['compras/Item.tsx'] },
  { caso: 'IA-079 (fila)', consulta: 'IA-079', abrir: ['src/dados/fila.ts', 'src/dados/fila-regras.ts'], gabarito: ['fila.ts'] },
  { caso: 'IA-009 (dieta põe na lista)', consulta: 'IA-009', abrir: ['src/components/eu/Registrar.tsx', 'src/dados/regras/habitos/dieta.ts'], gabarito: ['habitos/dieta.ts', 'eu/Registrar.tsx'] },
];

const linhasDe = p => fs.readFileSync(path.join(B.RAIZ, p), 'utf8');
function tradicional(re, abrir) {
  const achados = abrir || execFileSync('grep', ['-rliE', re, 'src', '--include=*.ts', '--include=*.tsx'], { cwd: B.RAIZ, encoding: 'utf8' }).trim().split('\n').filter(Boolean);
  let chars = 0, linhas = 0;
  for (const p of achados) { const t = linhasDe(p); chars += t.length; linhas += t.split('\n').length; }
  return { arquivos: achados.length, linhas, chars, achados };
}
function novo(q) {
  const t0 = Date.now();
  const saida = execFileSync(process.execPath, ['scripts/contexto/contexto.js', q], { cwd: B.RAIZ, encoding: 'utf8', maxBuffer: 8 << 20 });
  const ms = Date.now() - t0;
  /* as linhas indicadas: "    simbolo :A-B" ou ":A-A" */
  let linhasCod = 0;
  const arqs = new Set();
  let arqAtual = null;
  for (const l of saida.split('\n')) {
    const a = l.match(/^- ((?:src)\/\S+) \(/);
    if (a) arqAtual = a[1], arqs.add(a[1]);
    const m = l.match(/^\s{4}\S+ :(\d+)-(\d+)/);
    if (m && arqAtual) linhasCod += Number(m[2]) - Number(m[1]) + 1;
  }
  return { saida, ms, chars: saida.length, linhas: saida.split('\n').length, arquivos: arqs.size, linhasCod };
}
const acha = (texto, g) => {
  const [arq, sim] = g.split('#');
  if (!sim) return texto.includes(arq);
  const nome = sim.includes('.') ? sim : sim;
  return texto.split('\n').some((l, i, ls) => l.includes(` ${nome} :`) && ls.slice(Math.max(0, i - 40), i).reverse().find(x => /^- src\//.test(x))?.includes(arq));
};

const res = CASOS.map(c => {
  const t = tradicional(c.grep, c.abrir);
  const n = novo(c.consulta);
  const achou = c.gabarito.map(g => [g, acha(n.saida, g)]);
  const tradAchou = c.gabarito.filter(g => t.achados.some(p => p.endsWith(g.split('#')[0]))).length;
  return { caso: c.caso, consulta: c.consulta, grep: c.grep || `abrir ${c.abrir.join(', ')}`, tradicional: { arquivos: t.arquivos, linhas: t.linhas, chars: t.chars, gabarito: `${tradAchou}/${c.gabarito.length}` },
    novo: { ms: n.ms, saidaChars: n.chars, saidaLinhas: n.linhas, arquivos: n.arquivos, linhasDeCodigo: n.linhasCod, gabarito: `${achou.filter(a => a[1]).length}/${c.gabarito.length}`, faltou: achou.filter(a => !a[1]).map(a => a[0]) } };
});
if (process.argv.includes('--json')) console.log(JSON.stringify(res, null, 1));
else for (const r of res) console.log(`${r.caso}\n  tradicional: ${r.tradicional.arquivos} arquivos, ${r.tradicional.linhas} linhas, ${r.tradicional.chars} caracteres (gabarito nos arquivos: ${r.tradicional.gabarito})\n  context: saída ${r.novo.saidaChars} caracteres, ${r.novo.arquivos} arquivos indicados, ${r.novo.linhasDeCodigo} linhas de código indicadas, ${r.novo.ms} ms, gabarito ${r.novo.gabarito}${r.novo.faltou.length ? ' (faltou: ' + r.novo.faltou.join(', ') + ')' : ''}`);
