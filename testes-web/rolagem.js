/* A rolagem vem antes do arrastar das linhas (Gus 02/11: no celular, tocar numa tarefa e subir não rolava o Hoje).
   Com toque de verdade (CDP), começa o dedo no meio de cada linha que desliza e sobe quase na vertical: a tela tem que rolar
   e as ações (Amanhã, Excluir) não podem abrir. Depois desliza uma linha para o lado: as ações abrem e o Amanhã funciona.
   Roda no CI depois da compilação web. Uso: node testes-web/rolagem.js */
const { chromium } = require('playwright');
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const montar = require('./dados');

const RAIZ = process.env.HOMYA_DIST ? path.resolve(process.env.HOMYA_DIST) : path.join(__dirname, '..', 'dist');
const TIPOS = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.ttf': 'font/ttf' };
const ROTAS = ['/', '/tarefas'];

(async () => {
  const srv = http
    .createServer((q, r) => {
      let f = path.join(RAIZ, decodeURIComponent(q.url.split('?')[0]));
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(RAIZ, 'index.html');
      r.setHeader('content-type', TIPOS[path.extname(f)] || 'application/octet-stream');
      r.end(fs.readFileSync(f));
    })
    .listen(0);
  await new Promise(ok => srv.on('listening', ok));
  const base = `http://localhost:${srv.address().port}`;
  const nav = await chromium.launch();
  const ctx = await nav.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
  await ctx.route(/supabase\.co|googleapis|google\.com|apple\.com|cloudflare/, r => r.abort());
  const p = await ctx.newPage();
  await p.goto(base + '/');
  await p.evaluate(montar, { paleta: 'aurora', fake: '1', casa: true, carrinho: false, dinheiro: '1', habitos: true, hojex: '' });
  const cdp = await ctx.newCDPSession(p);
  const rolagem = () =>
    p.evaluate(() => [...document.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 5 && /auto|scroll/.test(getComputedStyle(e).overflowY)).reduce((a, e) => a + e.scrollTop, 0));
  const arrastar = async (x, y, dx, dy) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 12; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 12, y: y + (dy * i) / 12 }] });
      await p.waitForTimeout(16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await p.waitForTimeout(500);
  };
  /* o meio de cada linha que desliza (a linha é a caixa larga acima do botão Excluir escondido) */
  const linhas = () =>
    p.evaluate(() => {
      const out = [];
      document.querySelectorAll('[aria-label^="Excluir:"]').forEach(b => {
        let e = b;
        for (let i = 0; i < 6 && e; i++) {
          e = e.parentElement;
          const r = e.getBoundingClientRect();
          if (r.width > 300) return out.push({ y: r.top + r.height / 2, nome: b.getAttribute('aria-label').slice(9) });
        }
      });
      return out.filter(l => l.y > 120 && l.y < 520);
    });
  const abertas = () => p.evaluate(() => [...document.querySelectorAll('[aria-label^="Excluir:"]')].some(b => getComputedStyle(b.parentElement).opacity !== '0'));
  const erros = [];
  let vistas = 0;
  for (const rota of ROTAS) {
    await p.goto(base + rota);
    await p.waitForTimeout(2500);
    for (const l of (await linhas()).slice(0, 3)) {
      vistas++;
      await p.evaluate(() => document.querySelectorAll('*').forEach(e => e.scrollTop && (e.scrollTop = 0)));
      await p.waitForTimeout(200);
      const antes = await rolagem();
      await arrastar(200, l.y, 14, -150); // para cima, com um pouco para o lado, como o dedo de verdade
      const rolou = (await rolagem()) - antes;
      if (rolou < 40) erros.push(`${rota} "${l.nome}": subir começando na linha não rolou a tela (${rolou} px)`);
      if (await abertas()) erros.push(`${rota} "${l.nome}": subir começando na linha abriu as ações`);
    }
  }
  if (!vistas) erros.push('nenhuma linha que desliza no Hoje nem em Tarefas (os dados de exemplo mudaram?)');

  /* deslizar para o lado continua abrindo as ações, e o Amanhã faz a ação */
  await p.goto(base + '/tarefas');
  await p.waitForTimeout(2500);
  const [l] = await linhas();
  if (l) {
    await arrastar(300, l.y, -200, 4);
    if (!(await abertas())) erros.push(`deslizar "${l.nome}" para a esquerda não abriu as ações`);
    else {
      const b = await p.locator(`[aria-label="Amanhã: ${l.nome}"]`).boundingBox();
      if (b) await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      await p.waitForTimeout(800);
      if (!(await p.evaluate(n => document.body.innerText.includes(`${n}: fica para amanhã`), l.nome))) erros.push(`tocar em Amanhã na linha "${l.nome}" não jogou para amanhã`);
    }
  }
  await nav.close();
  srv.close();
  console.log(`${vistas} linhas que deslizam, no Hoje e em Tarefas`);
  if (erros.length) {
    console.error(`\n${erros.length} problema(s):\n` + erros.map(e => ' - ' + e).join('\n'));
    process.exit(1);
  }
  console.log('A rolagem vem antes do arrastar.');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
