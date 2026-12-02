/* Smoke web offline: full visita cada rota com os dois temas; modos reduzidos são somente desenvolvimento. */
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const { plano } = require('./plano');
const { servidor, contexto, aguardarTela, ERRO_TELA } = require('./navegador');
const APP = path.join(__dirname,'..','src','app');

/* os caminhos com [parâmetro] e um exemplo que existe nos dados */
const EXEMPLOS = {
  '/casa/filme/[id]': null, // os filmes vêm da rede
  '/casa/morador/[id]': '/casa/morador/ma',
  '/casa/nota/[id]': null, // as anotações vêm da rede
  '/comodo/[id]': '/comodo/cozinha',
  '/compras/compra/[id]': '/compras/compra/p1',
  '/compras/lista/[k]': '/compras/lista/Farmácia',
  '/compras/produto/[k]': '/compras/produto/leite',
  '/conta/[id]': '/conta/bi',
  '/dinheiro/categoria/[k]': '/dinheiro/categoria/Transporte',
  '/dinheiro/objetivo/[id]': '/dinheiro/objetivo/o1',
  '/eu/personalizar/[secao]': ['/eu/personalizar/hoje', '/eu/personalizar/eu', '/eu/personalizar/casa', '/eu/personalizar/compras', '/eu/personalizar/dinheiro'],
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

/* Mantém o filtro anterior de mensagens esperadas de rede; pageerror nunca é ignorado. */
const RUIDO = /supabase|Failed to load resource|ERR_FAILED|net::|fetch|NetworkError|Network request failed/i;
(async()=>{
  const p=plano(rotas(),process.argv.slice(2),process.env);
  const inicio=Date.now(), erros=[], visitadas=new Set();
  const {srv,base}=await servidor();
  let nav;
  try {
    nav=await chromium.launch();
    let proxima=0;
    async function executar(){
      for(;;){
        const t=p.tarefas[proxima++];
        if(!t)return;
        const ctx=await contexto(nav,base,{viewport:{width:t.largura,height:760},colorScheme:t.tema});
        try {
          const page=await ctx.newPage();
          let atual='';
          page.on('pageerror',e=>erros.push(t.tema+' '+atual+': erro na página: '+e.message.split('\n')[0]));
          page.on('console',m=>{if(m.type()==='error'&&!RUIDO.test(m.text()))erros.push(t.tema+' '+atual+': console: '+m.text().split('\n')[0].slice(0,300));});
          for(const rota of t.rotas){
            atual=rota;
            try{
              await page.goto(base+encodeURI(rota),{timeout:15000});
              await aguardarTela(page,p.modo);
              const {texto,largo}=await page.evaluate(()=>({texto:document.body.innerText,largo:document.documentElement.scrollWidth-window.innerWidth}));
              if(ERRO_TELA.test(texto))erros.push(t.tema+' '+rota+': tela de erro: '+texto.slice(0,160).replace(/\n/g,' '));
              if(largo>1)erros.push(t.tema+' '+rota+': overflow '+largo+' px');
              if(p.prints){
                fs.mkdirSync(p.prints,{recursive:true});
                await page.screenshot({path:path.join(p.prints,t.tema+(rota.replace(/\//g,'_')||'_')+'.png')});
              }
              visitadas.add(t.tema+'|'+rota);
            }catch(e){erros.push(t.tema+' '+rota+': '+String(e.message||e).split('\n')[0]);}
          }
        }finally{await ctx.close();}
      }
    }
    // Espera TODOS os workers antes de fechar o navegador; erro de infraestrutura também falha.
    const resultados=await Promise.allSettled(Array.from({length:Math.min(p.workers,p.tarefas.length)},()=>executar()));
    for(const x of resultados)if(x.status==='rejected')erros.push('Worker: '+String(x.reason));
  }finally{try{if(nav)await nav.close();}finally{await new Promise(ok=>srv.close(ok));}}
  const faltam=p.casos.filter(x=>!visitadas.has(x.tema+'|'+x.rota));
  if(faltam.length)erros.push('Casos não concluídos: '+faltam.map(x=>x.tema+' '+x.rota).join(', '));
  console.log(JSON.stringify({modo:p.modo,rotas:p.selecionadas.length,esperadas:p.casos.length,visitadas:visitadas.size,workers:p.workers,segundos:Math.round((Date.now()-inicio)/100)/10}));
  if(erros.length)throw Error(erros.join('\n'));
  console.log('Nenhuma tela quebrou. '+(p.modo==='full'?'Cobertura integral do inventário testável.':'Seleção parcial; não vale como gate de publicação.'));
})().catch(e=>{console.error(e);process.exitCode=1;});
