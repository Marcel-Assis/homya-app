/* O painel do admin (public/admin.html, a página que veio do PWA) lê o endereço e a chave pública do Supabase de /config.js.
   Depois do expo export da web, este script grava dist/config.js com as mesmas EXPO_PUBLIC_* do app (do ambiente do build
   ou do .env), para a chave pública não ficar no git. Só a chave pública: o painel entra com o login do app e o banco
   confere quem é admin (is_app_admin, app_admins). */
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const doEnv = {};
try {
  for (const l of fs.readFileSync(path.join(raiz, '.env'), 'utf8').split('\n')) {
    const m = l.match(/^\s*(EXPO_PUBLIC_(?:SUPABASE_(?:URL|ANON_KEY)|H1_MANUTENCAO))\s*=\s*"?([^"\r]*)"?\s*$/);
    if (m) doEnv[m[1]] = m[2];
  }
} catch (_) {
  /* sem .env: o build do Cloudflare passa as variáveis pelo ambiente */
}
const valor = k => process.env[k] || doEnv[k] || '';
const cfg = { SUPABASE_URL: valor('EXPO_PUBLIC_SUPABASE_URL'), SUPABASE_ANON_KEY: valor('EXPO_PUBLIC_SUPABASE_ANON_KEY') };
if (!cfg.SUPABASE_URL) console.warn('Painel: sem EXPO_PUBLIC_SUPABASE_URL, o painel vai mostrar que precisa do Supabase.');
fs.writeFileSync(path.join(raiz, 'dist', 'config.js'), `window.CASA_CONFIG=${JSON.stringify(cfg)};\n`);

// Só o build H1 expressamente preparado para a manutenção ganha o marcador.
const marcador=path.join(raiz,'dist','__homya_h1_login_v1.txt');
if(valor('EXPO_PUBLIC_H1_MANUTENCAO')==='true')fs.writeFileSync(marcador,'homya-h1-login-v1');
else if(fs.existsSync(marcador))fs.unlinkSync(marcador);
