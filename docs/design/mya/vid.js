const {chromium}=require('playwright');
(async()=>{const nav=await chromium.launch();const p=await nav.newPage({viewport:{width:1400,height:1100},deviceScaleFactor:1.5});
for(const [tela,cl] of [['ia',null],['hoje',null]]){
 await p.goto('about:blank');await p.goto('file:///tmp/rd/site/ff.html#'+tela);await p.waitForTimeout(900);
 await p.addStyleTag({content:'.top{display:none!important}.app{animation:none!important}'});
 const N=72;for(let i=0;i<N;i++){await p.evaluate(a=>document.getElementById('app').style.setProperty('--ang',a+'deg'),i*360/N);
  await p.locator('.phone').screenshot({path:`/tmp/rd/vid/${tela}-${String(i).padStart(3,'0')}.png`});}
}
await nav.close();})();
