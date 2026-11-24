const fs = require('node:fs/promises');
const path = require('node:path');
const { createServer } = require('node:http');
const { chromium } = require('playwright');
const seed = require('../../../testes-web/dados');
const [dist, output] = process.argv.slice(2).map(value => path.resolve(value));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf' };

async function run() {
  const server = createServer(async (request, response) => {
    try {
      const pathname = new URL(request.url, 'http://localhost').pathname;
      const file = path.join(dist, path.extname(pathname) ? pathname : 'index.html');
      const bytes = await fs.readFile(file);
      response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
      response.end(bytes);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch();
    const base = `http://127.0.0.1:${server.address().port}`;
    await fs.mkdir(output, { recursive: true });
    for (const [theme, width, route, expected] of [['light', 375, '/tarefas', 'Trocar a roupa de cama'], ['dark', 344, '/compras', 'Registrar compra']]) {
      const context = await browser.newContext({ viewport: { width, height: 760 }, colorScheme: theme, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      const page = await context.newPage();
      await page.goto(base);
      await page.evaluate(seed, { paleta: 'aurora', fake: '1', casa: true, carrinho: false, dinheiro: '1', habitos: true, hojex: '' });
      await page.goto(base + route);
      await page.getByText(expected, { exact: true }).first().waitFor({ state: 'attached', timeout: 12000 }).catch(async error => {
        console.error('Texto observado:', (await page.locator('body').innerText()).slice(0, 350));
        throw error;
      });
      await page.screenshot({ path: path.join(output, `${route.slice(1)}-${theme}-topo.png`), animations: 'disabled' });
      const actual = await page.evaluate(() => {
        const boxes = [document.scrollingElement, ...document.querySelectorAll('body *')].filter(el => el && el.clientHeight > 100 && el.scrollHeight > el.clientHeight + 5);
        for (const box of boxes) box.scrollTop = box.scrollHeight;
        return Math.max(0, ...boxes.map(box => box.scrollTop));
      });
      await page.screenshot({ path: path.join(output, `${route.slice(1)}-${theme}-fim.png`), animations: 'disabled' });
      console.log(JSON.stringify({ route, theme, width, fixtureText: expected, scrollPx: actual }));
      await context.close();
    }
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(base);
    await page.evaluate(seed, { paleta: 'aurora', fake: '1', casa: true, carrinho: false, dinheiro: '1', habitos: true, hojex: '' });
    for (const alias of ['/metas', '/eu/rotina']) {
      await page.goto(base + alias);
      await page.waitForURL(url => url.pathname === '/rotina');
      console.log(JSON.stringify({ alias, target: '/rotina' }));
    }
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.goto(base + '/compras');
    await page.getByLabel('Abrir Detergente').click();
    await page.waitForTimeout(750);
    const dialogOpen = await page.getByLabel('Nome do item').count() > 0;
    const exception = errors.some(message => /reading ['"]suf['"]/.test(message));
    console.log(JSON.stringify({ case: 'V07 IA-001 F-001', route: '/compras', syntheticItem: 'Detergente', dialogOpen, exception }));
    if (dialogOpen || !exception) throw Error('O navegador não reproduziu a exceção esperada de V07.');

    await page.goto(base + '/eu/recompensas');
    await page.waitForURL(url => url.pathname === '/voce', { timeout: 12000 });
    console.log(JSON.stringify({ case: 'IA-072', deepLink: '/eu/recompensas', target: '/voce', platform: 'web' }));
  } finally {
    await browser?.close();
    server.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
