/* Service worker do Homya na web (o app novo, exportado pelo expo export). Mora no mesmo endereço do PWA antigo (/sw.js):
   o navegador de quem já usava o PWA troca o antigo por este sozinho, e este apaga as cópias guardadas do PWA (casa-em-dia-vNNN).
   - Abre rápido e sem internet: a página (index.html) vem da rede primeiro e, com internet ruim, espera no máximo 3 s e abre a cópia;
     os arquivos com o hash no nome (/_expo/static, /assets) vêm da cópia, porque não mudam.
   - Os dados nunca vêm daqui: o Supabase (outra origem) passa direto, e o app guarda o que precisa no aparelho.
   - Avisos: a inscrição do Web Push do PWA continua neste service worker, então quem recebia avisos no navegador continua
     recebendo (a função push do banco manda o mesmo aviso, com o endereço do PWA "./?aba=compras&casa=…"). */
const CACHE = 'homya-web-1';
const PAGINA = '/';

self.addEventListener('install', e => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then(c => c.add(PAGINA))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

/* apaga tudo o que não é deste service worker (as cópias do PWA antigo e a lista de avisos dele) */
self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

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

  /* a página: qualquer endereço do app abre o mesmo index.html (o roteador decide a tela) */
  if (req.mode === 'navigate') {
    if (/\.html$/.test(url.pathname) && url.pathname !== '/index.html') return; // privacidade, termos, excluir-conta: direto
    const rede = fetch(req).then(r => (url.search ? r : guardar(PAGINA, r)));
    e.waitUntil(rede.catch(() => {}));
    const copia = () => caches.match(PAGINA);
    const espera = new Promise(res => setTimeout(res, 3000)).then(copia);
    e.respondWith(
      Promise.race([rede, espera.then(c => c || rede)])
        .then(r => r || rede)
        .catch(() => copia().then(c => c || Response.error())),
    );
    return;
  }

  /* com o hash no nome: da cópia (e guarda na primeira vez) */
  if (url.pathname.startsWith('/_expo/static/') || url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => guardar(req, r))));
    return;
  }

  /* o resto (ícones, manifest): rede primeiro, cópia sem internet */
  if (url.pathname.startsWith('/icons/') || url.pathname === '/manifest.json' || url.pathname === '/favicon.ico') {
    e.respondWith(fetch(req).then(r => guardar(req, r)).catch(() => caches.match(req).then(c => c || Response.error())));
  }
});

/* avisos (Web Push): as abas do PWA e onde elas moram no app novo (o mesmo que destinoDoAviso, em src/dados/regras/avisos.ts) */
const ABAS = { hoje: '/', tarefas: '/', compras: '/compras', contas: '/dinheiro', bills: '/dinheiro', objetivos: '/eu', goals: '/eu', placar: '/casa', anotacoes: '/casa' };
const destino = u => {
  try {
    const p = new URL(u || '/', self.registration.scope).searchParams;
    const rota = ABAS[p.get('aba') || ''] || '/';
    const casa = p.get('casa');
    return rota + (casa && /^[0-9a-f-]{36}$/i.test(casa) ? '?casa=' + casa : '');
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
    self.registration.showNotification(d.title || 'Homya', {
      body: d.body || '',
      tag: d.tag,
      renotify: !!d.renotify,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: destino(d.url) },
    }),
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.registration.scope).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
      for (const w of ws) if ('navigate' in w && 'focus' in w) return w.navigate(url).then(x => (x || w).focus());
      return self.clients.openWindow(url);
    }),
  );
});
