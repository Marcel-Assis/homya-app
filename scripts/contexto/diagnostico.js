/* Os números do diagnóstico da arquitetura (docs/product/arquitetura/diagnostico.md): tamanho, complexidade, acoplamento,
   ciclos, duplicação literal e exports sem uso. Lê o índice montado na hora; não muda nada.
   Uso: node scripts/contexto/diagnostico.js [--mortos] [--duplicados] */
const fs = require('fs');
const path = require('path');
const B = require('./lib/base');
const { carregar } = require('./lib/indice');

const ix = carregar({ fresco: true });
const cm = ix.codeMap;
const dep = ix.dep;
const ler = p => fs.readFileSync(path.join(B.RAIZ, p), 'utf8');
const src = Object.entries(cm).filter(([p]) => p.startsWith('src/'));
const arg = process.argv.slice(2);

console.log('# Números gerais');
console.log(`arquivos em src: ${src.length} (${src.reduce((a, [, c]) => a + c.linhas, 0)} linhas)`);
console.log(`testes: ${Object.keys(cm).filter(p => p.startsWith('__tests__/')).length}`);
const sims = [];
for (const [p, c] of src) for (const s of c.simbolos) sims.push({ p, ...s });
const cxs = sims.filter(s => s.cx && !s.nome.includes('.')).map(s => s.cx).sort((a, b) => a - b);
console.log(`símbolos: ${sims.length}; complexidade mediana ${cxs[cxs.length >> 1]}, p90 ${cxs[Math.floor(cxs.length * 0.9)]}, ≥50: ${cxs.filter(x => x >= 50).length}, ≥100: ${cxs.filter(x => x >= 100).length}`);

console.log('\n# Mais complexos');
sims.filter(s => !s.nome.includes('.')).sort((a, b) => (b.cx || 0) - (a.cx || 0)).slice(0, 15)
  .forEach(s => console.log(`${s.cx}\t${s.ate - s.de + 1} linhas\t${s.p}:${s.de} ${s.nome}`));

const arqs = Object.entries(dep.arquivos).filter(([p]) => p.startsWith('src/'));
console.log('\n# Mais importados');
arqs.sort((a, b) => b[1].importadoPor.length - a[1].importadoPor.length).slice(0, 10).forEach(([p, v]) => console.log(`${v.importadoPor.length}\t${p}`));
console.log('\n# Que mais importam');
arqs.sort((a, b) => b[1].importa.length - a[1].importa.length).slice(0, 10).forEach(([p, v]) => console.log(`${v.importa.length}\t${p}`));
console.log('\n# Ciclos');
console.log(JSON.stringify(dep.ciclos));
console.log('\n# Fronteiras: regras/ com dependência fora de regras/ e lib/');
for (const [p, v] of arqs)
  if (p.startsWith('src/dados/regras/')) {
    const fora = v.importa.filter(i => !i.startsWith('src/dados/regras/') && !i.startsWith('src/lib/'));
    if (fora.length) console.log(`${p} -> ${fora.join(', ')}`);
  }

if (arg.includes('--duplicados')) {
  console.log('\n# Duplicação literal (8 linhas iguais entre arquivos)');
  const W = 8;
  const mapa = new Map();
  for (const [p] of src) {
    if (p.includes('banco.tipos')) continue;
    const L = ler(p).split('\n').map((l, i) => [l.trim(), i + 1])
      .filter(([l]) => l.length > 3 && !/^(\/\/|\/\*|\*|import)/.test(l) && !/^[})\];,]+$/.test(l));
    for (let i = 0; i + W <= L.length; i++) {
      const k = L.slice(i, i + W).map(x => x[0]).join('\n');
      if (k.length < 200) continue;
      mapa.set(k, (mapa.get(k) || []).concat(`${p}:${L[i][1]}`));
    }
  }
  for (const v of mapa.values()) if (new Set(v.map(x => x.split(':')[0])).size > 1) console.log(v.join('  ='));
}

if (arg.includes('--mortos')) {
  console.log('\n# Exports sem uso fora do próprio arquivo (conferir antes de tirar: a busca é por nome)');
  const todos = Object.keys(cm).filter(p => /^(src|__tests__|testes-web)\//.test(p));
  const txt = Object.fromEntries(todos.map(p => [p, ler(p)]));
  for (const s of sims) {
    if (!s.exp || s.nome.includes('.') || s.p.startsWith('src/app/')) continue;
    const re = new RegExp(`\\b${s.nome.replace(/\$/g, '\\$')}\\b`);
    const emSrc = todos.some(f => f !== s.p && f.startsWith('src/') && re.test(txt[f]));
    const noProprio = (txt[s.p].match(new RegExp(`\\b${s.nome.replace(/\$/g, '\\$')}\\b`, 'g')) || []).length;
    if (emSrc || noProprio > 1) continue;
    const emTeste = todos.some(f => !f.startsWith('src/') && re.test(txt[f]));
    console.log(`${s.tipo}\t${s.p}:${s.de} ${s.nome}${emTeste ? '\t(só testes)' : ''}`);
  }
}
