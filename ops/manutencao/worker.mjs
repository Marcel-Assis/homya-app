/* Worker temporário independente do app, sem dependências, sem acesso ao Supabase.
   Configure HOMYA_ORIGEM (Service binding para homya-app) e SUPORTE_EMAIL (canal público verificado). */
const LEGAIS = new Set(['/privacidade','/privacidade.html','/termos','/termos.html']);
const EXCLUSAO = new Set(['/excluir-conta','/excluir-conta.html']);
const PUBLICOS = new Set(['/icons/logo.svg','/icons/favicon-32.png','/icons/icon-192.png','/sw.js','/favicon.ico','/manifest.json']);
const HEADERS = {
  'Content-Type':'text/html; charset=utf-8',
  'Cache-Control':'no-store, max-age=0',
  'X-Robots-Tag':'noindex, nofollow',
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
};
const emailValido = valor => typeof valor === 'string' && /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(valor) && valor.length <= 254;
// Entrada Access específica do H1. Nenhum segredo ou e-mail no código.
const ENTRADA='/acesso-homya';
const SAIDA='/sair-homya';
const COOKIE='__Host-homya-h1';
const HOST='https://homya.app';
const MAX_SESSAO=3600;
const CHAVES=new Map();
const encoder=new TextEncoder();
const decoder=new TextDecoder('utf-8',{fatal:true});
function configuracao(env){
  if(env.H1_ACESSO_PRIVADO!=='true')return null;
  const issuer=env.H1_ACCESS_ISSUER,aud=env.H1_ACCESS_AUD;
  if(typeof issuer!=='string'||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)||typeof aud!=='string'||! /^[a-f0-9]{64}$/.test(aud))return null;
  const emails=typeof env.H1_ACCESS_EMAILS==='string'?env.H1_ACCESS_EMAILS.split(',').map(e=>e.trim().toLowerCase()).filter(Boolean):[];
  if(!emails.length||emails.length>20||!emails.every(emailValido))return null;
  return {issuer,aud,emails:new Set(emails)};
}
function bytes(s){
  if(typeof s!=='string'||! /^[A-Za-z0-9_-]+$/.test(s)||s.length%4===1)throw Error('base64url');
  return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
}
function json(s){return JSON.parse(decoder.decode(bytes(s)));}
async function chaves(issuer){
  const existente=CHAVES.get(issuer),agora=Date.now();
  if(existente&&existente.ate>agora)return existente.promessa;
  // Cache limitado somente de chaves públicas. Falha de rede nunca autoriza.
  if(CHAVES.size>=4)CHAVES.clear();
  const promessa=(async()=>{
    const r=await fetch(issuer+'/cdn-cgi/access/certs',{redirect:'error',headers:{accept:'application/json'},signal:AbortSignal.timeout(4000)});
    if(!r.ok)throw Error('JWKS');
    const j=await r.json();
    if(!Array.isArray(j.keys)||j.keys.length>32)throw Error('JWKS');
    return j.keys;
  })();
  CHAVES.set(issuer,{ate:agora+300000,promessa});
  try{return await promessa;}catch(e){CHAVES.delete(issuer);throw e;}
}
async function verificar(token,cfg){
  if(!cfg||typeof token!=='string'||token.length>8192)return null;
  try{
    const p=token.split('.');
    if(p.length!==3)return null;
    const h=json(p[0]),c=json(p[1]),agora=Math.floor(Date.now()/1000);
    if(h.alg!=='RS256'||typeof h.kid!=='string'||h.kid.length>128||h.crit!==undefined)return null;
    if(c.iss!==cfg.issuer||c.type!=='app'||!Array.isArray(c.aud)||!c.aud.includes(cfg.aud)||
       !Number.isSafeInteger(c.exp)||!Number.isSafeInteger(c.iat)||c.exp<=agora||c.iat>agora+30||
       c.exp-c.iat>MAX_SESSAO||c.iat<agora-MAX_SESSAO||
       (c.nbf!==undefined&&(!Number.isSafeInteger(c.nbf)||c.nbf>agora))||
       typeof c.sub!=='string'||!c.sub||!emailValido(c.email)||!cfg.emails.has(c.email.toLowerCase()))return null;
    const key=(await chaves(cfg.issuer)).find(k=>k.kid===h.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256')&&(!k.use||k.use==='sig'));
    if(!key)return null;
    const pub=await crypto.subtle.importKey('jwk',key,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',pub,bytes(p[2]),encoder.encode(p[0]+'.'+p[1])))return null;
    return {exp:c.exp};
  }catch{return null;}
}
function cookie(req){
  const valores=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(COOKIE+'='));
  return valores.length===1?valores[0].slice(COOKIE.length+1):null;
}
function cookieSessao(token,maxAge){
  return COOKIE+'='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+maxAge;
}
function redirecionar(req,token,maxAge){
  return responder(req,'',303,{...HEADERS,'Location':'/','Set-Cookie':cookieSessao(token,maxAge),'Vary':'Cookie'});
}
function indisponivel(req,status=503){
  return responder(req,'Serviço temporariamente indisponível.',status,{'Cache-Control':'no-store, private','Vary':'Cookie','Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff'});
}
async function encaminharH1(req,env){
  if(!env.HOMYA_ORIGEM?.fetch)return indisponivel(req);
  try{
    // O Access JWT e os cookies jamais seguem para a origem H1.
    const alvo=new URL(req.url);alvo.hash='';
    const cab=new Headers();
    for(const nome of ['accept','accept-language','range']){const v=req.headers.get(nome);if(v)cab.set(nome,v);}
    const origem=await env.HOMYA_ORIGEM.fetch(new Request(alvo,{method:req.method,headers:cab,redirect:'manual'}));
    const headers=new Headers(origem.headers);
    headers.delete('set-cookie');headers.set('Cache-Control','no-store, private');headers.set('Vary','Cookie');
    headers.set('X-Robots-Tag','noindex, nofollow');
    const loc=headers.get('location');
    if(loc&&new URL(loc,alvo).origin!==HOST)return indisponivel(req,502);
    return new Response(req.method==='HEAD'?null:origem.body,{status:origem.status,headers});
  }catch{return indisponivel(req);}
}

const SW_REDE="/* Manutenção H1: somente rede, preservar registros e notificações. Não ler/apagar caches ou IndexedDB. */\nself.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));\nself.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));\n/* avisos (Web Push): as abas do PWA e onde elas moram no app novo (o mesmo que destinoDoAviso, em src/dados/regras/avisos.ts) */\nconst ABAS = { hoje: '/', tarefas: '/', compras: '/compras', contas: '/dinheiro', bills: '/dinheiro', objetivos: '/eu', goals: '/eu', placar: '/casa', anotacoes: '/casa' };\nconst destino = u => {\n  try {\n    const p = new URL(u || '/', self.registration.scope).searchParams;\n    const rota = ABAS[p.get('aba') || ''] || '/';\n    const casa = p.get('casa');\n    return rota + (casa && /^[0-9a-f-]{36}$/i.test(casa) ? '?casa=' + casa : '');\n  } catch (_) {\n    return '/';\n  }\n};\n\nself.addEventListener('push', e => {\n  let d = {};\n  try {\n    d = e.data ? e.data.json() : {};\n  } catch (_) {\n    d = { body: e.data && e.data.text() };\n  }\n  e.waitUntil(\n    self.registration.showNotification(d.title || 'Homya', {\n      body: d.body || '',\n      tag: d.tag,\n      renotify: !!d.renotify,\n      icon: '/icons/icon-192.png',\n      badge: '/icons/selo-96.png', // o Android pinta o selo de uma cor só: o H em branco sobre o transparente (lojas/icones_web.py)\n      data: { url: destino(d.url) },\n    }),\n  );\n});\n\nself.addEventListener('notificationclick', e => {\n  e.notification.close();\n  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.registration.scope).href;\n  e.waitUntil(\n    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {\n      for (const w of ws) if ('navigate' in w && 'focus' in w) return w.navigate(url).then(x => (x || w).focus());\n      return self.clients.openWindow(url);\n    }),\n  );\n});\n";
const escapar = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function pagina(email, exclusao = false, acessoH1 = false) {
  const assunto = exclusao ? 'Solicitação de dados ou exclusão de conta' : 'Suporte Homya';
  const contato = 'mailto:' + email.split('@').map(encodeURIComponent).join('@') + '?subject=' + encodeURIComponent(assunto);
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#fefcfb"><title>${exclusao?'Seus dados':'Estamos evoluindo'} · Homya</title>
<link rel="icon" href="/icons/logo.svg" type="image/svg+xml">
<style>
:root{color-scheme:light dark;--bg:#fefcfb;--text:#19213a;--muted:#576078;--accent:#454dba;--line:#dddfe8;--glow:#eeebff}
@media(prefers-color-scheme:dark){:root{--bg:#0a1128;--text:#f0f1f8;--muted:#b7c0d7;--accent:#aeb5ff;--line:#313a55;--glow:#202951}}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 50% 0%,var(--glow),transparent 55%),var(--bg);color:var(--text);font:16px/1.65 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:28px 20px}main{width:min(100%,580px);text-align:center}header{display:flex;align-items:center;justify-content:center;gap:10px;margin-bottom:50px}header img{width:38px;height:38px}.marca{font-weight:700;letter-spacing:-.06em;font-size:32px}h1{font-size:clamp(36px,7vw,58px);letter-spacing:-.055em;line-height:1.12;margin:14px 0 20px;font-weight:650}.eyebrow{color:var(--accent);font-size:12px;letter-spacing:.13em;text-transform:uppercase;font-weight:650}.intro{color:var(--muted);font-size:18px;max-width:460px;margin:0 auto 26px}.seguro{border:1px solid var(--line);border-radius:18px;padding:16px 20px;margin:24px auto;color:var(--muted);max-width:460px;font-size:14px}.seguro strong{color:var(--text)}a{color:var(--accent);text-underline-offset:4px;display:inline-flex;align-items:center;min-height:44px}a.entrada{display:flex;justify-content:center;max-width:320px;margin:0 auto 12px;padding:12px 24px;border:1px solid var(--accent);border-radius:12px;font-weight:650;text-decoration:none;background:var(--accent);color:var(--bg)}a:focus-visible{outline:2px solid var(--accent);outline-offset:4px}footer{margin-top:44px;border-top:1px solid var(--line);padding-top:12px;display:flex;flex-wrap:wrap;justify-content:center;gap:0 18px;font-size:13px}small{color:var(--muted)}
</style></head><body><main><header><img src="/icons/logo.svg" alt=""><span class="marca">homya.</span></header>
<p class="eyebrow">Homya 2.0 · Em desenvolvimento</p>
<h1>${exclusao?'Seus dados, suas escolhas.':'Estamos evoluindo.'}</h1>
<p class="intro">${exclusao?'O aplicativo está temporariamente em manutenção. Você ainda pode solicitar uma cópia dos seus dados ou a exclusão da sua conta pelo nosso canal de atendimento.':'Uma nova experiência para organizar, compreender e transformar sua vida está sendo construída.'}</p>
<div class="seguro"><strong>${exclusao?'Atendimento durante a manutenção':'Seus dados serão preservados.'}</strong><br>${exclusao?'Entre em contato pelo e-mail cadastrado na sua conta. A equipe verificará sua identidade antes de atender ao pedido. Não envie sua senha.':'A manutenção é temporária. Não será necessário criar uma nova conta para voltar.'}</div>
${!exclusao && acessoH1 ? '<a class="entrada" href="/acesso-homya">Acessar Homya</a><small>Acesso temporário para usuários autorizados.</small><br>' : ''}\n<a href="${escapar(contato)}">${exclusao?'Solicitar atendimento de dados':'Precisa de ajuda? Fale com a gente'}</a>
<footer><a href="/">Início</a><a href="/privacidade.html">Privacidade</a><a href="/termos.html">Termos</a><a href="/excluir-conta.html">Seus dados e conta</a></footer>
</main></body></html>`;
}
function responder(req, corpo, status=200, headers=HEADERS){
  return new Response(req.method==='HEAD'?null:corpo,{status,headers});
}
export default {
  async fetch(request, env) {
    if (!['GET','HEAD'].includes(request.method)) return responder(request,'Método não permitido.',405,{'Allow':'GET, HEAD','Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'});
    const url=new URL(request.url);
    const path = url.pathname.replace(/\/$/,'') || '/';
    const cfg=url.origin===HOST?configuracao(env):null;
    if(url.origin===HOST&&path===SAIDA)return redirecionar(request,'',0);
    if(path===ENTRADA){
      if(!cfg||request.method!=='GET')return indisponivel(request,403);
      const token=request.headers.get('Cf-Access-Jwt-Assertion');
      const acesso=await verificar(token,cfg);
      if(!acesso)return indisponivel(request,403);
      return redirecionar(request,token,Math.max(0,acesso.exp-Math.floor(Date.now()/1000)));
    }
    if(url.origin===HOST&&env.H1_ACESSO_PRIVADO==='true'&&path==='/sw.js')return responder(request,SW_REDE,200,{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store, private','Service-Worker-Allowed':'/','X-Content-Type-Options':'nosniff'});
    // Validação independente do Access em TODOS os caminhos que podem servir H1.
    // Fora do caminho protegido, somente nosso cookie HttpOnly com JWT assinado.
    if(cfg&&await verificar(cookie(request),cfg))return encaminharH1(request,env);
    if (LEGAIS.has(path) || PUBLICOS.has(path)) {
      if (!env.HOMYA_ORIGEM?.fetch) return responder(request,'Serviço temporariamente indisponível.',503,{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'});
      try {
        // Encaminha exclusivamente documentos públicos e arquivos conhecidos; nunca rotas do app.
        const alvo = new URL(request.url);
        alvo.search = ''; alvo.hash = '';
        const origem = await env.HOMYA_ORIGEM.fetch(new Request(alvo,{method:request.method,redirect:'manual'}));
        const headers = new Headers(origem.headers);
        headers.delete('set-cookie');
        if(path==='/sw.js')headers.set('Cache-Control','no-store');
        return new Response(request.method==='HEAD'?null:origem.body,{status:origem.status,headers});
      }catch{return responder(request,'Serviço temporariamente indisponível.',503,{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'});}
    }
    if(path.startsWith('/_expo/')||path.startsWith('/assets/')||path.startsWith('/icons/'))return responder(request,'Recurso indisponível durante a manutenção.',404,{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'});
    if (!emailValido(env.SUPORTE_EMAIL)) return responder(request,'Manutenção em configuração. Canal de atendimento ainda não configurado.',503,{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'});
    // 200 + noindex: o SW existente só substitui o cache de navegação quando recebe 2xx.
    // Não é revogação de sessão; não altera cache de dados/filas nem executa JS do aplicativo.
    return responder(request,pagina(env.SUPORTE_EMAIL,EXCLUSAO.has(path),Boolean(cfg)));
  }
};
