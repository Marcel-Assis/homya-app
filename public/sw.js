/* Service worker do Homya na web (o app novo, exportado pelo expo export). Mora no mesmo endereço do PWA antigo (/sw.js):
   o navegador de quem já usava o PWA troca o antigo por este sozinho, e este apaga as cópias guardadas do PWA (casa-em-dia-vNNN).
   - Abre rápido e sem internet: a página (index.html) vem da cópia guardada na hora e a nova é buscada por trás; quando a nova
     mudou, a página que está abrindo recarrega (assim ninguém fica numa versão velha que pede um arquivo que já saiu do site).
     Os arquivos com o hash no nome (/_expo/static, /assets) vêm da cópia, porque não mudam.
   - Os dados nunca vêm daqui: o Supabase (outra origem) passa direto, e o app guarda o que precisa no aparelho.
   - Avisos: a inscrição do Web Push do PWA continua neste service worker, então quem recebia avisos no navegador continua
     recebendo (a função push do banco manda o mesmo aviso, com o endereço do PWA "./?aba=compras&casa=…"). */
const CACHE = 'homya-web-2'; // 2: a cópia de antes pode ter guardado a página no lugar de um arquivo do app
const PAGINA = '/';
/* as páginas soltas de public/ (não são o app). O site responde /admin.html com um redirecionamento para /admin, e o navegador
   pede /admin de novo por aqui: sem o endereço sem o .html nesta lista, ele abria o app (o Hoje) no lugar do painel (12/11).
   /nivo e tudo dentro: o app Nivo, com o service worker dele, e as páginas das lojas (Marcel 31/12/2026). */
const PAGINA_SOLTA = /^\/(admin|privacidade|termos|excluir-conta|conectar-ia|sobre|nivo(\/.*)?)(\.html)?\/?$/;

self.addEventListener('install', e => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then(c => c.add(PAGINA))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

/* apaga tudo o que não é deste service worker (as cópias do PWA antigo e a lista de avisos dele), menos as cópias do Nivo, que mora
   no mesmo endereço (/nivo) e tem o service worker dele */
self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE && !k.startsWith('nivo-')).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/* versão nova publicada: a página que acabou de abrir recarrega (ver src/dados/pwa.ts) */
const avisar = () => self.clients.matchAll({ type: 'window' }).then(ws => ws.forEach(w => w.postMessage({ tipo: 'nova-versao' })));

const guardar = (chave, r) => {
  if (r && r.ok && r.type === 'basic') {
    const copia = r.clone();
    caches.open(CACHE).then(c => c.put(chave, copia));
  }
  return r;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;

  /* a página: qualquer endereço do app abre o mesmo index.html (o roteador decide a tela). Abre na hora pela cópia guardada
     e busca a nova por trás; se a nova mudou (versão publicada), avisa a página, que recarrega se ainda está abrindo. */
  if (req.mode === 'navigate') {
    if (PAGINA_SOLTA.test(url.pathname)) return; // painel do admin, privacidade, termos, excluir-conta, conectar-ia, sobre: direto
    const rede = fetch(PAGINA, { cache: 'no-store' });
    const copia = caches.match(PAGINA);
    e.respondWith(
      copia
        .then(c => c || rede.then(r => r.clone()))
        .catch(() => copia.then(c => c || Response.error())),
    );
    e.waitUntil(
      Promise.all([copia, rede])
        .then(async ([c, r]) => {
          if (!r.ok || r.type !== 'basic') return;
          const depois = await r.clone().text();
          const antes = c ? await (await caches.match(PAGINA)).text() : depois;
          await caches.open(CACHE).then(x => x.put(PAGINA, r));
          if (depois !== antes) avisar();
        })
        .catch(() => {}),
    );
    return;
  }

  /* com o hash no nome: da cópia (e guarda na primeira vez) */
  if (url.pathname.startsWith('/_expo/static/') || url.pathname.startsWith('/assets/')) {
    /* um arquivo que saiu do site (versão velha pedindo um pedaço que a nova apagou) volta como a página (o site responde
       qualquer endereço com ela): vira 404, nunca fica guardado, e a abertura recarrega na versão nova (public/index.html) */
    const sumiu = r => ((r.headers.get('content-type') || '').includes('text/html') ? new Response('', { status: 404 }) : r);
    e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => guardar(req, sumiu(r)))));
    return;
  }

  /* o resto (ícones, manifest): rede primeiro, cópia sem internet */
  if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.json' || url.pathname === '/favicon.ico') {
    e.respondWith(fetch(req).then(r => guardar(req, r)).catch(() => caches.match(req).then(c => c || Response.error())));
  }
});

/* avisos (Web Push): as abas do PWA e onde elas moram no app novo (o mesmo que destinoDoAviso, em src/dados/regras/avisos.ts) */
const ABAS = { hoje: '/', tarefas: '/', compras: '/compras', contas: '/financas', bills: '/financas', objetivos: '/eu', goals: '/eu', placar: '/casa', anotacoes: '/casa', mya: '/pedir', plus: '/eu/plus' };
const destino = u => {
  try {
    const p = new URL(u || '/', self.registration.scope).searchParams;
    const rota = ABAS[p.get('aba') || ''] || '/';
    const casa = p.get('casa');
    const q = new URLSearchParams();
    if (casa && /^[0-9a-f-]{36}$/i.test(casa)) q.set('casa', casa);
    /* a ideia da Mya abre a conversa com o pedido pronto (DEC-M-108); de=eu: nasce só da pessoa */
    const pedido = (p.get('pedido') || '').trim().slice(0, 300);
    if (p.get('aba') === 'mya' && pedido) {
      q.set('pedido', pedido);
      q.set('vez', String(Date.now()));
      if (p.get('de') === 'eu') q.set('de', 'eu');
    }
    /* fechar o dia (DEC-M-128): o Hoje abre a folha */
    if (rota === '/' && p.get('fechar') === '1') q.set('fechar', String(Date.now()));
    /* o resumo da semana de domingo (DEC-M-247): o Resumo na parte da casa, na semana do aviso */
    if (p.get('aba') === 'resumo') {
      q.set('tipo', 'semana');
      q.set('parte', 'casa');
      const de = p.get('de') || '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(de)) q.set('de', de);
      const s = q.toString();
      return '/resumo?' + s;
    }
    const s = q.toString();
    return rota + (s ? '?' + s : '');
  } catch (_) {
    return '/';
  }
};

self.addEventListener('push', e => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch (_) {
    d = { body: e.data && e.data.text() };
  }
  e.waitUntil(
    self.registration.showNotification(d.title || 'Aviso da casa', {
      body: d.body || '',
      tag: d.tag,
      renotify: !!d.renotify,
      icon: '/icons/icon-192.png',
      badge: '/icons/selo-96.png', // o Android pinta o selo de uma cor só: o H em branco sobre o transparente (lojas/icones_web.py)
      data: { url: destino(d.url) },
    }),
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const u = new URL((e.notification.data && e.notification.data.url) || '/', self.registration.scope);
  // o app conta o aviso tocado (aba Funil do painel) e tira a marca do endereço; com de=eu (ideia da Mya do Pessoal), a marca vai em aviso=1
  if (u.searchParams.get('de') === 'eu') u.searchParams.set('aviso', '1');
  else u.searchParams.set('de', 'aviso');
  const url = u.href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
      for (const w of ws) if ('navigate' in w && 'focus' in w) return w.navigate(url).then(x => (x || w).focus());
      return self.clients.openWindow(url);
    }),
  );
});
