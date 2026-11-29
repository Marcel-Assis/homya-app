#!/usr/bin/env node
/* Validação local/CI, nunca deploy. Requer Playwright e Chromium já instalados. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const raiz = path.resolve(__dirname, '../..');
const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'homya-lab-web-'));
const env = Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('EXPO_PUBLIC_') && !/SENTRY.*TOKEN/i.test(k)));
Object.assign(env, {
  EXPO_NO_DOTENV:'1',
  EXPO_PUBLIC_SUPABASE_URL:'https://btxhdniugpyfmhtspiqj.supabase.co',
  EXPO_PUBLIC_SUPABASE_ANON_KEY:'chave-de-teste',
  HOMYA_DIST:dist,
  CI:'1',
});
function rodar(args) {
  const inicio = Date.now();
  const r=spawnSync(process.execPath,args,{cwd:raiz,env,stdio:'inherit'});
  if(r.error || r.status!==0) throw Error('Falha em '+args[0]+': '+(r.error?.message || r.signal || r.status));
  console.log('Etapa concluída: '+Math.round((Date.now()-inicio)/1000)+' s');
}
try {
  require.resolve('playwright',{paths:[raiz]});
  rodar(['testes-web/homya2-indexeddb.js']);
  rodar(['testes-web/homya2-recuperacao.js']);
  const cli = path.join(path.dirname(require.resolve('expo/package.json',{paths:[raiz]})),'bin','cli');
  rodar([cli,'export','--platform','web','--output-dir',dist]);
  rodar(['testes-web/homya2-produto.js']);
  rodar(['testes-web/telas.js']);
  rodar(['testes-web/rolagem.js']);
  console.log('Build e smoke web descartáveis aprovados; nenhum deploy realizado.');
} catch(e) {
  console.error(e.message);
  console.error('Para preparar o navegador quando ausente: npm i --no-save playwright@1.63.0; npx playwright install chromium.');
  process.exitCode=1;
} finally {
  fs.rmSync(dist,{recursive:true,force:true});
}
