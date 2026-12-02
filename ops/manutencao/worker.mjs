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
${!exclusao && acessoH1 ? '<a class="entrada" href="https://app.homya.app/">Acessar Homya</a><small>Acesso temporário para usuários autorizados.</small><br>' : ''}\n<a href="${escapar(contato)}">${exclusao?'Solicitar atendimento de dados':'Precisa de ajuda? Fale com a gente'}</a>
<footer><a href="/">Início</a><a href="/privacidade.html">Privacidade</a><a href="/termos.html">Termos</a><a href="/excluir-conta.html">Seus dados e conta</a></footer>
</main></body></html>`;
}
function responder(req, corpo, status=200, headers=HEADERS){
  return new Response(req.method==='HEAD'?null:corpo,{status,headers});
}
export default {
  async fetch(request, env) {
    if (!['GET','HEAD'].includes(request.method)) return responder(request,'Método não permitido.',405,{'Allow':'GET, HEAD','Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'});
    const path = new URL(request.url).pathname.replace(/\/$/,'') || '/';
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
    return responder(request,pagina(env.SUPORTE_EMAIL,EXCLUSAO.has(path),env.H1_ACESSO_PRIVADO==='true'));
  }
};
