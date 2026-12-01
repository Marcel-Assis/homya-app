/* A rolagem vem antes do arrastar das linhas (Gus 02/11: no celular, tocar numa tarefa e subir não rolava o Hoje).
   Com toque de verdade (CDP), começa o dedo no meio de cada linha que desliza e sobe quase na vertical: a tela tem que rolar
   e as ações (Amanhã, Excluir) não podem abrir. Depois desliza uma linha para o lado: as ações abrem e o Amanhã funciona.
   Roda no CI depois da compilação web. Uso: node testes-web/rolagem.js */
const { chromium } = require('playwright');
const { servidor, contexto, aguardarTela } = require('./navegador');
const ROTAS = ['/', '/tarefas'];

(async () => {
  const {srv,base}=await servidor();
  let nav;
  try {
  nav=await chromium.launch();
  const ctx=await contexto(nav,base,{ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });
  const p=await ctx.newPage();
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
    await aguardarTela(p);
    // Exige uma linha em cada rota, não apenas alguma linha em todo o roteiro.
    let candidatas=await linhas();
    if(!candidatas.length){
      await p.evaluate(()=>{const b=document.querySelector('[aria-label^="Excluir:"]');if(b)b.scrollIntoView({block:'center',inline:'nearest'});});
      await p.waitForTimeout(200);
      candidatas=await linhas();
    }
    if(!candidatas.length)erros.push(rota+': nenhuma linha deslizável exercitada');
    for (const l of candidatas.slice(0, 3)) {
      vistas++;
      await p.evaluate(nome => {const b=[...document.querySelectorAll('[aria-label^="Excluir:"]')].find(e=>e.getAttribute('aria-label')==='Excluir: '+nome); if(b)b.scrollIntoView({block:'center',inline:'nearest'});},l.nome);
      await p.waitForTimeout(200);
      const visivel=(await linhas()).find(x=>x.nome===l.nome);
      if(!visivel){erros.push(rota+' '+l.nome+': linha não ficou visível');continue;}
      const antes = await rolagem();
      await arrastar(200, visivel.y, 14, -150); // para cima, com um pouco para o lado, como o dedo de verdade
      const rolou = (await rolagem()) - antes;
      if (rolou < 40) erros.push(`${rota} "${l.nome}": subir começando na linha não rolou a tela (${rolou} px)`);
      if (await abertas()) erros.push(`${rota} "${l.nome}": subir começando na linha abriu as ações`);
    }
  }
  if (!vistas) erros.push('nenhuma linha que desliza no Hoje nem em Tarefas (os dados de exemplo mudaram?)');

  /* deslizar para o lado continua abrindo as ações, e o Amanhã faz a ação */
  await p.goto(base + '/tarefas');
  await aguardarTela(p);
  const [l] = await linhas();
  if(!l)erros.push('Tarefas: nenhuma linha disponível para gesto lateral');
  if (l) {
    await arrastar(300, l.y, -200, 4);
    if (!(await abertas())) erros.push(`deslizar "${l.nome}" para a esquerda não abriu as ações`);
    else {
      const b = await p.locator(`[aria-label="Amanhã: ${l.nome}"]`).boundingBox();
      if (!b) erros.push('Ação Amanhã não ficou disponível');
      else await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
      await p.waitForTimeout(800);
      if (!(await p.evaluate(n => document.body.innerText.includes(`${n}: fica para amanhã`), l.nome))) erros.push(`tocar em Amanhã na linha "${l.nome}" não jogou para amanhã`);
    }
  }
  await ctx.close();
  console.log(`${vistas} linhas que deslizam, no Hoje e em Tarefas`);
  if (erros.length) {
    console.error(`\n${erros.length} problema(s):\n` + erros.map(e => ' - ' + e).join('\n'));
    throw Error('Regressão de gestos');
  }
  console.log('A rolagem vem antes do arrastar.');
  } finally {try{if(nav)await nav.close();}finally{await new Promise(ok=>srv.close(ok));}}
})().catch(e => {
  console.error(e);
  process.exitCode=1;
});
