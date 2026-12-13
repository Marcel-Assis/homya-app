/* Abre todas as telas da web (o dist do `expo export`) num celular, com os dados de exemplo e sem internet, e falha quando
   alguma quebra: erro na página, tela de erro do Expo Router, rota que não existe ou a página mais larga que a tela
   (rolagem para o lado). Roda no CI depois da compilação web. Uso: node testes-web/telas.js [pasta-dos-prints]
   Página nova com [id] no caminho: uma linha em EXEMPLOS, com um id que existe em dados.js. */
const { chromium } = require('playwright');
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const montar = require('./dados');

const RAIZ = path.join(__dirname, '..', 'dist');
const APP = path.join(__dirname, '..', 'src', 'app');
const prints = process.argv[2];

/* os caminhos com [parâmetro] e um exemplo que existe nos dados */
const EXEMPLOS = {
  '/casa/filme/[id]': null, // os filmes vêm da rede
  '/casa/morador/[id]': '/casa/morador/ma',
  '/casa/nota/[id]': null, // as anotações vêm da rede
  '/comodo/[id]': '/comodo/cozinha',
  '/compras/cardapio/[id]': '/compras/cardapio/rc1',
  '/compras/cardapio/passos/[id]': '/compras/cardapio/passos/rc1',
  '/compras/compra/[id]': '/compras/compra/p1',
  '/compras/lista/[k]': '/compras/lista/Farmácia',
  '/compras/produto/[k]': '/compras/produto/leite',
  '/compras/ritmo/[k]': '/compras/ritmo/leite',
  '/conta/[id]': '/conta/bi',
  '/dinheiro/[...resto]': '/dinheiro/gastos', // o endereço antigo leva para /financas/gastos
  '/financas/categoria/[k]': '/financas/categoria/Transporte',
  '/financas/objetivo/[id]': '/financas/objetivo/o1',
  '/eu/personalizar/[secao]': ['/eu/personalizar/hoje', '/eu/personalizar/casa', '/eu/personalizar/compras'],
  '/habito/[id]': ['/habito/hw', '/habito/hr', '/habito/hc', '/habito/hg', '/habito/hs', '/habito/hm', '/habito/hh', '/habito/hk', '/habito/hd', '/habito/hl'],
  '/habito/[id]/[ex]': '/habito/hg/e1',
  '/habito/[id]/corrida/[dia]': null,
  '/habito/[id]/livro/[livro]': '/habito/hr/livro/b1',
  '/habito/[id]/materia/[sid]': null,
  '/nota/[id]': null,
  '/projeto/[id]': null,
  '/rotina/[tipo]': ['/rotina/trab', '/rotina/folga'],
};

/* as rotas a partir dos arquivos de src/app: (abas) sai do caminho, index vira a pasta, _layout não é tela */
function rotas() {
  const out = [];
  const andar = (dir, base) => {
    for (const f of fs.readdirSync(dir).sort()) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isDirectory()) andar(p, /^\(.*\)$/.test(f) ? base : `${base}/${f}`);
      else if (f.endsWith('.tsx') && !f.startsWith('_')) out.push(f === 'index.tsx' ? base || '/' : `${base}/${f.replace(/\.tsx$/, '')}`);
    }
  };
  andar(APP, '');
  const faltam = [];
  const lista = out.flatMap(r => {
    if (!r.includes('[')) return [r];
    if (!(r in EXEMPLOS)) return faltam.push(r), [];
    const e = EXEMPLOS[r];
    return e ? [].concat(e) : [];
  });
  if (faltam.length) throw new Error(`Página nova sem exemplo em testes-web/telas.js (EXEMPLOS): ${faltam.join(', ')}`);
  return lista;
}

const TIPOS = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ttf': 'font/ttf', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const servidor = () =>
  new Promise(ok => {
    const srv = http
      .createServer((q, r) => {
        let f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]));
        if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(RAIZ, 'index.html');
        r.setHeader('content-type', TIPOS[path.extname(f)] || 'application/octet-stream');
        r.end(fs.readFileSync(f));
      })
      .listen(0, () => ok(srv));
  });

/* barulho de quem está sem internet (a rede do Supabase está cortada de propósito) */
const RUIDO = /supabase|Failed to load resource|ERR_FAILED|net::|fetch|NetworkError|Network request failed/i;

(async () => {
  const lista = rotas();
  const srv = await servidor();
  const base = `http://localhost:${srv.address().port}`;
  const nav = await chromium.launch();
  const erros = [];
  /* claro no iPhone SE (375) e escuro no Galaxy Z Fold dobrado (344), como pede o CLAUDE.md */
  for (const [tema, largura] of [
    ['light', 375],
    ['dark', 344],
  ]) {
    const ctx = await nav.newContext({ viewport: { width: largura, height: 760 }, colorScheme: tema, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.route(/supabase\.co|googleapis|google\.com|apple\.com|cloudflare/, r => r.abort());
    const p = await ctx.newPage();
    let atual = '';
    p.on('pageerror', e => erros.push(`${tema} ${atual}: erro na página: ${e.message.split('\n')[0]}`));
    p.on('console', m => m.type() === 'error' && !RUIDO.test(m.text()) && erros.push(`${tema} ${atual}: console: ${m.text().split('\n')[0].slice(0, 300)}`));
    await p.goto(base + '/');
    await p.evaluate(montar, { paleta: 'aurora', fake: '1', casa: true, carrinho: false, dinheiro: '1', habitos: true, hojex: '' });
    for (const r of lista) {
      atual = r;
      await p.goto(base + encodeURI(r));
      await p.waitForTimeout(1500);
      const { texto, largo } = await p.evaluate(() => ({ texto: document.body.innerText, largo: document.documentElement.scrollWidth - window.innerWidth }));
      if (/Something went wrong|Unmatched Route|This screen doesn't exist|Unexpected error/i.test(texto)) erros.push(`${tema} ${r}: tela de erro: ${texto.slice(0, 160).replace(/\n/g, ' ')}`);
      if (largo > 1) erros.push(`${tema} ${r}: a página passa ${largo} px da tela (rola para o lado)`);
      if (prints) {
        fs.mkdirSync(prints, { recursive: true });
        await p.screenshot({ path: path.join(prints, `${tema}${r.replace(/\//g, '_') || '_'}.png`) });
      }
    }
    await ctx.close();
  }
  await nav.close();
  srv.close();
  console.log(`${lista.length} telas, claro (375 px) e escuro (344 px)`);
  if (erros.length) {
    console.error(`\n${erros.length} problema(s):\n` + erros.map(e => ' - ' + e).join('\n'));
    process.exit(1);
  }
  console.log('Nenhuma tela quebrou.');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
