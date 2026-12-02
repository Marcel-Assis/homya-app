/* Worker temporário independente do app, sem dependências. Consulta somente Supabase Auth H1 com chave pública e token apresentado.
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
// Login é do H1; cookie de intenção abre somente a tela de entrada, nunca autoriza dados.
const ENTRADA='/acesso-homya',SAIDA='/sair-homya',AUTORIZAR='/__homya/h1/autorizar';
const COOKIE='__Host-homya-h1-entrada',HOST='https://homya.app';
const SUPABASE='https://btxhdniugpyfmhtspiqj.supabase.co';
const MARCADOR='/__homya_h1_login_v1.txt';
function chavePublica(k){
  if(typeof k!=='string'||k.length>4096)return false;
  if(/^sb_publishable_[A-Za-z0-9_-]+$/.test(k))return true;
  try{
    const p=k.split('.');
    if(p.length!==3||!p.every(s=>/^[A-Za-z0-9_-]+$/.test(s)))return false;
    const c=JSON.parse(atob(p[1].replace(/-/g,'+').replace(/_/g,'/')));
    return c.role==='anon'&&c.ref==='btxhdniugpyfmhtspiqj';
  }catch{return false;}
}
function configuracao(env){
  if(env.H1_ACESSO_PRIVADO!=='true'||!chavePublica(env.H1_SUPABASE_CHAVE_PUBLICA))return null;
  const emails=typeof env.H1_ACCESS_EMAILS==='string'?env.H1_ACCESS_EMAILS.split(',').map(e=>e.trim().toLowerCase()).filter(Boolean):[];
  if(!emails.length||emails.length>20||!emails.every(emailValido))return null;
  return {chave:env.H1_SUPABASE_CHAVE_PUBLICA,emails:new Set(emails)};
}
function intencao(req){
  const vs=(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(COOKIE+'='));
  return vs.length===1&&vs[0]===COOKIE+'=1';
}
function cookieEntrada(abrir){return COOKIE+'='+(abrir?'1':'')+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(abrir?86400:0);}
function redirecionar(req,abrir){
  return responder(req,'',303,{...HEADERS,'Location':abrir?'/entrar':'/','Set-Cookie':cookieEntrada(abrir),'Vary':'Cookie'});
}
function indisponivel(req,status=503){
  return responder(req,'Serviço temporariamente indisponível.',status,{'Cache-Control':'no-store, private','Vary':'Cookie','Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff'});
}
function respostaAutorizacao(req,status,body){
  return responder(req,JSON.stringify(body),status,{'Cache-Control':'no-store, private','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','Vary':'Origin, Cookie, Authorization'});
}
async function buildPreparado(env){
  if(!env.HOMYA_ORIGEM?.fetch)return false;
  try{
    const r=await env.HOMYA_ORIGEM.fetch(new Request(HOST+MARCADOR,{redirect:'manual'}));
    return r.status===200&&(await r.text())==='homya-h1-login-v1';
  }catch{return false;}
}
async function autorizar(req,cfg,env){
  if(!cfg||req.method!=='POST'||req.headers.get('origin')!==HOST||!intencao(req))return respostaAutorizacao(req,403,{permitido:false});
  const bearer=req.headers.get('authorization')||'';
  if(bearer.length>8192||!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(bearer))return respostaAutorizacao(req,401,{permitido:false});
  if(!await buildPreparado(env))return respostaAutorizacao(req,503,{permitido:false});
  try{
    const r=await fetch(SUPABASE+'/auth/v1/user',{method:'GET',headers:{apikey:cfg.chave,authorization:bearer,accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(4000)});
    if(r.status===401||r.status===403)return respostaAutorizacao(req,403,{permitido:false});
    // Manual é suportado também em runtimes anteriores a 2026-12-22; nunca seguir redirects com bearer.
    if(r.status!==200)return respostaAutorizacao(req,503,{permitido:false});
    const u=await r.json();
    if(u.role!=='authenticated'||u.is_anonymous!==false||!emailValido(u.email)||!cfg.emails.has(u.email.toLowerCase())||
       typeof u.email_confirmed_at!=='string'||!Number.isFinite(Date.parse(u.email_confirmed_at))||
       typeof u.id!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(u.id))return respostaAutorizacao(req,403,{permitido:false});
    return respostaAutorizacao(req,200,{permitido:true,uid:u.id});
  }catch{return respostaAutorizacao(req,503,{permitido:false});}
}
async function encaminharH1(req,env){
  if(!env.HOMYA_ORIGEM?.fetch)return indisponivel(req);
  try{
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
    const url=new URL(request.url);
    const path=url.pathname.replace(/\/$/,'')||'/';
    const cfg=url.origin===HOST?configuracao(env):null;
    if(path===AUTORIZAR)return autorizar(request,cfg,env);
    if (!['GET','HEAD'].includes(request.method)) return responder(request,'Método não permitido.',405,{'Allow':'GET, HEAD','Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'});
    if(url.origin===HOST&&path===SAIDA)return redirecionar(request,false);
    if(path===ENTRADA){
      if(!cfg||request.method!=='GET'||!await buildPreparado(env))return indisponivel(request,503);
      return redirecionar(request,true);
    }
    if(url.origin===HOST&&env.H1_ACESSO_PRIVADO==='true'&&path==='/sw.js')return responder(request,SW_REDE,200,{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-store, private','Service-Worker-Allowed':'/','X-Content-Type-Options':'nosniff'});
    // Nenhum painel de administração ou configuração do painel é encaminhado por esta entrada.
    let normalizado;
    try{normalizado=decodeURIComponent(path).replace(/\\/g,'/').replace(/\/{2,}/g,'/');}catch{return indisponivel(request,400);}
    // Não encaminhar paths ambíguos, encoding duplo ou traversals ao binding.
    const bloqueado=normalizado!==path||normalizado.includes('%')||normalizado.split('/').some(p=>p==='.'||p==='..')||/^\/(?:admin(?:[./]|$)|config\.js$|__homya(?:[\/_]|$))/i.test(normalizado);
    // Cookie é intenção de abrir a shell. Mesmo com ele forjado, o build precisa ter gate.
    // PKCE e recuperação voltam ao apex; permitir shell nesses callbacks, não conceder acesso.
    const callback=path==='/'&&(url.searchParams.has('code')||url.searchParams.get('recuperar')==='1'||url.searchParams.has('error'));
    if(cfg&&!bloqueado&&!EXCLUSAO.has(path)&&!LEGAIS.has(path)&&(intencao(request)||callback)){
      if(!await buildPreparado(env))return indisponivel(request);
      const resposta=await encaminharH1(request,env);
      if(callback&&!intencao(request)&&resposta.ok){
        // Recuperação em outro navegador precisa da intenção também para os assets.
        const headers=new Headers(resposta.headers);headers.set('Set-Cookie',cookieEntrada(true));
        return new Response(resposta.body,{status:resposta.status,headers});
      }
      return resposta;
    }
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
