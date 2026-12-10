/* Os ícones do app com a Mya (Gus 10/12/2026: "coloque a mya personalizada do usuário como opção de ícone na tela inicial"; só o Seixo,
   sem a Gota, um em cada cor da casa; prints em project-files/redesenho/etapa2/24b-mya-icone-seixo.jpg). O celular só troca para ícones
   que vêm prontos no build, então "Sua Mya" em Aparência › Ícone do app usa o Seixo na cor da Mya da pessoa (regras/icone.ts, iconeDaMya).
   O desenho sai do protótipo aprovado (docs/design/mya/mya-lib-casa.js), trocando o degradê verde pelas cores mya de cada cor da casa
   (CORES_DA_CASA[].mya em src/tema/seda.ts). Para cada ícone: o do iPhone (1024, sem transparência), a frente do Android (o desenho no
   transparente, dentro dos 66% do meio do ícone adaptável), a prévia da grade (180) e um monocromático (a silhueta branca, para o ícone
   temático do Android). Rodar da raiz: node lojas/icones_mya.js (só precisa do Playwright e do Pillow para o monocromático). */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const RAIZ = path.join(__dirname, '..');
const PASTA = path.join(RAIZ, 'assets/images/icones');
const LIB = fs.readFileSync(path.join(RAIZ, 'docs/design/mya/mya-lib-casa.js'), 'utf8');
const CORES = {
  MyaVerde: ['#4CC38A', '#36B9C9', '#8FE3B5'],
  MyaAzul: ['#7AAEFF', '#5ED3E0', '#A9A0FF'],
  MyaAmbar: ['#F2B154', '#F08A5D', '#F7D08A'],
  MyaAmetista: ['#B79CFF', '#8FA8FF', '#E0B8FF'],
};

const pagina = (px, cor, fundo, escala) => `<!DOCTYPE html><html><body style="margin:0;background:transparent">
<div id="i" style="width:${px}px;height:${px}px;display:flex;align-items:center;justify-content:center;${fundo ? `background:radial-gradient(90% 60% at 50% 105%,${cor[1]}55,transparent 70%),radial-gradient(120% 120% at 30% 15%,#1b1c21,#09090b 70%)` : ''}"></div>
<script>${LIB}</script><script>
{let s=mya(${Math.round(px * escala)},{v:'classico',e:'idle',t:1,crop:1});
s=s.split('#4CC38A').join('${cor[0]}').split('#36B9C9').join('${cor[1]}').split('#8FE3B5').join('${cor[2]}');
document.getElementById('i').innerHTML=s;}</script></body></html>`;

(async () => {
  const nav = await chromium.launch();
  const p = await nav.newPage({ viewport: { width: 1024, height: 1024 } });
  p.on('pageerror', e => console.error('erro na página:', e.message));
  for (const [id, cor] of Object.entries(CORES)) {
    const nome = id.toLowerCase();
    const tirar = async (html, px, arq, transparente) => {
      await p.setViewportSize({ width: px, height: px });
      await p.setContent(html);
      await p.waitForTimeout(100);
      await p.locator('#i').screenshot({ path: path.join(PASTA, arq), omitBackground: transparente });
    };
    await tirar(pagina(1024, cor, true, 1.02), 1024, `${nome}.png`, false);
    await tirar(pagina(180, cor, true, 1.02), 180, `${nome}-previa.png`, false);
    await tirar(pagina(1024, cor, false, 0.66), 1024, `${nome}-frente.png`, true);
  }
  await nav.close();
  /* o monocromático: a silhueta da frente em branco, com os olhos vazados (o Android pinta com a cor do tema da pessoa) */
  execFileSync('python3', ['-c', `
from PIL import Image
im=Image.open('${path.join(PASTA, 'myaverde-frente.png')}').convert('RGBA')
W,H=im.size;px=im.load()
a=Image.new('L',im.size,0);ap=a.load()
for y in range(H):
  for x in range(W):
    r,g,b,al=px[x,y]
    if al>90 and not (y>H*0.45 and (r+g+b)/3>170): ap[x,y]=255
w=Image.new('RGBA',im.size,(255,255,255,255));w.putalpha(a)
w.save('${path.join(PASTA, 'mya-mono.png')}')`]);
})();
