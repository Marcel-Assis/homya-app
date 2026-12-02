/* Infraestrutura compartilhada de testes web. Somente build e fixtures locais. */
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const montar=require('./dados');
const RAIZ=path.resolve(__dirname,'../dist');
const TIPOS={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.ttf':'font/ttf','.ico':'image/x-icon','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.woff2':'font/woff2'};
async function servidor(){
  if (!fs.existsSync(path.join(RAIZ,'index.html'))) throw Error('Build dist ausente');
  const srv=http.createServer((q,r)=>{
    try {
      const nome=decodeURIComponent(new URL(q.url,'http://localhost').pathname);
      let f=path.resolve(RAIZ,'.'+nome);
      if(f!==RAIZ&&!f.startsWith(RAIZ+path.sep)){r.writeHead(403);r.end();return;}
      if(!fs.existsSync(f)||fs.statSync(f).isDirectory()) f=path.join(RAIZ,'index.html');
      r.setHeader('content-type',TIPOS[path.extname(f)]||'application/octet-stream');
      r.end(fs.readFileSync(f));
    } catch {r.writeHead(400);r.end();}
  });
  await new Promise((ok,fail)=>{srv.once('error',fail);srv.listen(0,'127.0.0.1',ok);});
  return {srv,base:'http://127.0.0.1:'+srv.address().port};
}
async function contexto(nav,base,opcoes={}){
  const ctx=await nav.newContext({timezoneId:'America/Sao_Paulo',locale:'pt-BR',serviceWorkers:'block',...opcoes});
  try {
    // Bloqueia todo HTTP externo, não apenas domínios conhecidos. Sem credenciais de produção.
    await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
    // Semeia antes do JS do app, uma vez por aba; navegação posterior conserva alterações locais.
    await ctx.addInitScript({content:`if(location.origin===${JSON.stringify(base)}&&!sessionStorage.getItem('homya-fixture-pronta')){
      (${montar.toString()})({paleta:'aurora',fake:'1',casa:true,carrinho:false,dinheiro:'1',habitos:true,hojex:''});
      sessionStorage.setItem('homya-fixture-pronta','1');
    }`});
    return ctx;
  } catch(e){await ctx.close();throw e;}
}
const ERRO_TELA=/Something went wrong|Unmatched Route|This screen doesn't exist|Unexpected error|Esta tela não abriu|Tem uma versão nova|Atualizando o Homya/i;
/* Prontidão preliminar: texto não vazio, fontes carregadas e conteúdo/largura estáveis.
 * Full mantém a janela de observação histórica de 1500ms após goto; só retirar após prova de paridade.
 * A estabilidade não certifica hidratação de todos os dados nem rotas protegidas. */
async function aguardarTela(p,modo='full'){
  const inicio=Date.now();
  await p.waitForFunction(({estavel, minimo})=>{
    const texto=document.body?.innerText?.trim()||'';
    if(!texto||/^carregando[. …]*$/i.test(texto)||document.fonts?.status==='loading')return false;
    const chave=texto+'|'+document.documentElement.scrollWidth+'|'+location.pathname;
    const agora=performance.now();
    const estado=window.__homyaTesteEstavel;
    if(!estado||estado.chave!==chave){window.__homyaTesteEstavel={chave,desde:agora};return false;}
    return agora-estado.desde>=estavel&&Date.now()>=minimo;
  },{estavel:300,minimo:inicio+(modo==='full'?1500:0)},{timeout:10000,polling:100});
}
module.exports={servidor,contexto,aguardarTela,ERRO_TELA};
