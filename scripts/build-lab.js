// Build isolado; nunca chama Expo, wrangler ou deploy. esbuild fixado na instalação separada do CI.
const fs=require('node:fs');
const path=require('node:path');
const {build}=require('esbuild');
const root=path.resolve(__dirname,'..');
const src=path.join(root,'apps/homya-lab');
const out=path.join(root,'dist-lab');
async function main(){
  const ativo=process.env.EXPO_PUBLIC_HOMYA_H2_HABILITADO==='true';
  const organizacao=ativo&&process.env.EXPO_PUBLIC_HOMYA_H2_ORGANIZACAO==='true';
  const ia=organizacao&&process.env.EXPO_PUBLIC_HOMYA_H2_IA==='true';
  const chave=process.env.EXPO_PUBLIC_HOMYA_H2_CHAVE_PUBLICAVEL||'';
  if(ativo&&!/^sb_publishable_[A-Za-z0-9_-]+$/.test(chave))throw Error('Lab ativo exige chave publicável H2');
  // Nunca embutir chave secreta, mesmo em build inativo.
  const resultado=await build({entryPoints:[path.join(src,'entrada.ts')],outfile:path.join(out,'lab.js'),
    bundle:true,platform:'browser',format:'iife',target:'es2022',minify:true,metafile:true,write:false,
    define:{'process.env.EXPO_PUBLIC_HOMYA_H2_HABILITADO':JSON.stringify(ativo?'true':'false'),'process.env.EXPO_PUBLIC_HOMYA_H2_ORGANIZACAO':JSON.stringify(organizacao?'true':'false'),'process.env.EXPO_PUBLIC_HOMYA_H2_IA':JSON.stringify(ia?'true':'false'),'process.env.EXPO_PUBLIC_HOMYA_H2_CHAVE_PUBLICAVEL':JSON.stringify(ativo?chave:'')},logLevel:'silent'});
  const entradas=Object.keys(resultado.metafile.inputs);
  const indevido=entradas.filter(x=>/^(src\/app\/|src\/dados\/(supabase|sessao|pwa|erros|uso|instalar)\.|src\/tema\/|node_modules\/(expo|react-native|@sentry\/))/u.test(x.replaceAll('\\','/')));
  if(indevido.length)throw Error('Dependência H1 encontrada no bundle privado');
  const js=resultado.outputFiles[0].text;
  if(js.includes('btxhdniugpyfmhtspiqj'))throw Error('Origem H1 encontrada');
  // O SDK contém a constante literal sb_secret_ para reconhecer tipos de chave.
  // Rejeitar credencial completa (não o prefixo isolado); a entrada também é allowlistada.
  if(/sb_secret_[A-Za-z0-9_-]{16,}/.test(js))throw Error('Credencial privada encontrada');
  fs.mkdirSync(out,{recursive:true});
  const permitidos=new Set(['index.html','lab.css','lab.js','_headers']);
  if(fs.readdirSync(out).some(n=>!permitidos.has(n)))throw Error('Pasta dist-lab contém arquivo estranho: limpar manualmente antes de build');
  for(const f of ['index.html','lab.css','_headers'])fs.copyFileSync(path.join(src,f),path.join(out,f));
  fs.writeFileSync(path.join(out,'lab.js'),js);
  console.log('Lab build isolado: '+entradas.length+' módulos; '+Buffer.byteLength(js)+' bytes JS; ativação '+(ativo?'habilitada':'desabilitada'));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
