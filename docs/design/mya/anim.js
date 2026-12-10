const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [modo,fps,sc]=[process.argv[2],+process.argv[3]||30,+process.argv[4]||1];const nav=await chromium.launch();
const p=await nav.newPage({viewport:{width:1500,height:1400},deviceScaleFactor:sc});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///tmp/rd/site/seixo.html');await p.waitForTimeout(1200);
const el=modo==='um'?'#um':'#grade';await p.evaluate(e=>document.querySelector(e).style.display='',el);
const TOT=await p.evaluate(()=>TOT);const N=process.argv[5]?+process.argv[5]:Math.round(TOT*fps);const dir='/tmp/rd/anim/'+modo;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
const loc=p.locator(el);
for(let i=0;i<N;i++){const t=process.argv[6]?+process.argv[6]:i/fps;await p.evaluate(([m,t])=>m==='um'?frameUm(t):frameGrade(t),[modo,t]);await loc.screenshot({path:`${dir}/${String(i).padStart(4,'0')}.png`})}
console.log(errs.join('\n')||'ok',N);await nav.close()})();
