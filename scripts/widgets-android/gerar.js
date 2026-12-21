/* As imagens dos widgets do Android (Gus 08/12/2026): o widget do Android não faz degradê nem (antes do Android 12) canto
   arredondado, então a luz da Seda vai numa imagem pronta, e o seletor de widgets mostra uma prévia de cada um.
   Gera, com as cores de src/widgets/fotos.ts (coresDoWidget, a mesma luz do widget do iPhone):
   - assets/widgets/android/widget_fundo_<cor>_<modo>_<largo|quadrado>.png: o fundo (4 cores da casa × claro e escuro × 2 formatos)
   - assets/widgets/android/widget_previa_<widget>.png: a prévia no seletor (no escuro, verde, com um dia de exemplo)
   - com --maquete <pasta>: os prints para aprovação (tela inicial clara e escura e o seletor)
   O plugin plugins/widgets-abrem-o-app.js copia as imagens para o res/drawable-nodpi do app e liga a prévia (android:previewImage).
   Rodar: node scripts/widgets-android/gerar.js [--maquete /caminho] (usa o Playwright e o Chromium da máquina). */
const fs = require('fs');
const path = require('path');
const Module = require('module');

const RAIZ = path.join(__dirname, '../..');
const SAIDA = path.join(RAIZ, 'assets/widgets/android');

/* lê as cores pelo próprio fotos.ts (TypeScript com o "@/" do projeto) */
const resolver = Module._resolveFilename;
Module._resolveFilename = function (r, ...a) {
  return resolver.call(this, r.startsWith('@/') ? path.join(RAIZ, 'src', r.slice(2)) : r, ...a);
};
require(path.join(RAIZ, 'node_modules/sucrase/register'));
const { coresDoWidget } = require(path.join(RAIZ, 'src/widgets/fotos.ts'));

const CORES = ['verde', 'azul', 'ambar', 'ametista'];
const MODOS = ['escuro', 'claro'];
/* o tamanho de partida de cada formato em dp (4×2 e 2×2 células): a imagem estica para o tamanho real */
const FORMA = { largo: [340, 170], quadrado: [170, 170] };
const RAIO = 24;

/* a luz: o mesmo degradê radial do iPhone (ios.tsx: brilho → luz → fundo, centro em 105% × 115%, raio 190) */
const luz = c => `radial-gradient(circle 190px at 105% 115%, ${c.brilho} 0%, ${c.luz} 50%, ${c.fundo} 100%)`;

const css = `*{box-sizing:border-box;margin:0;padding:0}body{background:transparent;font-family:Inter,Roboto,sans-serif;-webkit-font-smoothing:antialiased}
.w{position:relative;overflow:hidden;border-radius:${RAIO}px}
.p{position:absolute;inset:0;padding:14px 16px 12px;display:flex;flex-direction:column}
.k{font:700 11px Inter;letter-spacing:.02em}
.row{display:flex;align-items:center}
.t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}`;

/* ---------- o que o widget desenha (o mesmo de src/widgets/android.tsx, em HTML, para a prévia e os prints) ---------- */
const EX = {
  hoje: {
    dia: 'ter, 8 dez', rotulo: '2 de 7 feitas', segs: [1, 1, 0, 0, 0, 0, 0],
    linhas: [
      { semana: 'SEG\n7', cat: 'limpeza', t: 'Tirar o lixo reciclável', d: 'venceu ontem', venceu: true, marcar: true },
      { semana: 'TODO\nDIA', cat: 'servicos', t: 'Internet', d: 'R$ 119,90 · vence hoje' },
      { dia: '15h30', cat: 'saude', t: 'Dentista da Ana', d: 'compromisso' },
    ],
  },
  habito: [{ nome: 'Beber água', texto: '1 L de 2 L', feito: false }, { nome: 'Caminhar', texto: '', feito: true }, { nome: 'Ler', texto: '10 de 20 páginas', feito: false }],
  compras: { n: 11, est: 'uns R$ 145', itens: ['Leite', 'Pão de forma'] },
  contas: { valor: 'R$ 1.240', pilula: '1 atrasada', urgente: 'Luz venceu ontem', pagou: 'Água: paga por Ana · hoje', acerto: 'Ana te deve R$ 82' },
};
const col = (c, l) => {
  if (l.dia) return `<div style="width:40px;text-align:center;font:700 13px Inter;color:${c.texto}">${l.dia}</div>`;
  const [s, d] = l.semana.split('\n');
  return /^\d+$/.test(d || '')
    ? `<div style="width:40px;text-align:center"><div style="font:700 9px Inter;color:${c.suave}">${s}</div><div style="font:700 14px Inter;color:${c.texto};line-height:1.1">${d}</div></div>`
    : `<div style="width:40px;text-align:center;font:700 9px/1.15 Inter;color:${c.suave}">${s}<br>${d || ''}</div>`;
};
const fundo = (c, forma) => `background:${luz(c)};width:${FORMA[forma][0]}px;height:${FORMA[forma][1]}px`;
const W = {
  hoje: c => `<div class="w" style="${fundo(c, 'largo')}"><div class="p">
    <div class="row" style="height:28px;justify-content:space-between"><div class="row"><span style="font:700 15px Inter;color:${c.texto}">Hoje</span><span style="width:6px"></span><span style="font:400 13px Inter;color:${c.suave}">${EX.hoje.dia}</span></div><div class="row"><span style="font:400 12px Inter;color:${c.suave}">${EX.hoje.rotulo}</span><span style="width:10px"></span><span style="width:28px;height:28px;border-radius:14px;background:${c.linha};display:flex;align-items:center;justify-content:center;font:700 18px Inter;color:${c.texto}">+</span></div></div>
    <div class="row" style="margin-top:8px;gap:4px">${EX.hoje.segs.map(on => `<i style="width:22px;height:4px;border-radius:2px;background:${on ? c.marca : c.barra}"></i>`).join('')}</div>
    <div style="height:6px"></div>
    ${EX.hoje.linhas.map(l => `<div class="row" style="height:36px">${col(c, l)}<span style="width:8px"></span><i style="width:3px;height:28px;border-radius:2px;background:${c[l.cat]}"></i><span style="width:10px"></span>
      <div style="min-width:0;flex:1"><div class="t" style="font:400 14px Inter;color:${c.texto}">${l.t}</div><div class="t" style="font:400 12px Inter;color:${l.venceu ? c.erro : c.suave}">${l.d}</div></div>${l.marcar ? `<span style="width:44px;display:flex;justify-content:center"><i style="width:20px;height:20px;border-radius:12px;border:2px solid ${c.suave}"></i></span>` : ''}</div>`).join('')}
  </div></div>`,
  /* o widget Adicionar (DEC-M-214): os três botões, cada um com a faixa da cor do tipo */
  adicionar: c => `<div class="w" style="${fundo(c, 'quadrado')}"><div class="p" style="padding:14px 13px 6px">
    <div class="k" style="color:${c.suave}">ADICIONAR</div><div style="height:8px"></div>
    ${[['Tarefa', c.limpeza], ['Gasto', c.casa], ['Compra', c.compras]].map(([t, cor]) => `<div class="row" style="height:36px;border-radius:12px;background:${c.linha};padding:0 12px;margin-bottom:7px"><i style="width:3px;height:16px;border-radius:2px;background:${cor}"></i><span style="width:10px"></span><span style="font:700 14px Inter;color:${c.texto}">${t}</span></div>`).join('')}
  </div></div>`,
  habito: c => `<div class="w" style="${fundo(c, 'quadrado')}"><div class="p">
    <div class="k" style="color:${c.suave}">HÁBITOS DE HOJE</div><div style="height:8px"></div>
    ${EX.habito.map(o => `<div class="row" style="height:38px"><i style="width:3px;height:28px;border-radius:2px;background:${o.feito ? c.ok : c.marca}"></i><span style="width:10px"></span>
      <div style="min-width:0"><div class="t" style="font:400 14px Inter;color:${c.texto}">${o.nome}</div><div class="t" style="font:400 12px Inter;color:${o.feito ? c.ok : c.suave}">${o.feito ? 'feito hoje' : o.texto}</div></div></div>`).join('')}
  </div></div>`,
  compras: c => `<div class="w" style="${fundo(c, 'quadrado')}"><div class="p">
    <div class="k" style="color:${c.suave}">MERCADO</div><div style="height:4px"></div>
    <div style="font:700 26px Inter;color:${c.texto}">${EX.compras.n} itens</div><div style="font:400 13px Inter;color:${c.suave}">${EX.compras.est}</div><div style="height:8px"></div>
    ${EX.compras.itens.map(t => `<div class="row" style="height:22px"><i style="width:3px;height:16px;border-radius:2px;background:${c.compras}"></i><span style="width:8px"></span><span class="t" style="font:400 14px Inter;color:${c.texto}">${t}</span></div>`).join('')}
  </div></div>`,
  contas: (c, esconder) => `<div class="w" style="${fundo(c, 'quadrado')}"><div class="p">
    <div class="k" style="color:${c.suave}">FALTA PAGAR</div><div style="height:4px"></div>
    <div style="font:700 24px Inter;color:${c.texto}">${esconder ? 'R$ •••' : EX.contas.valor}</div><div style="height:6px"></div>
    <div><span style="font:700 12px Inter;color:${c.erro};background:${c.erroFundo};border-radius:10px;padding:3px 8px">${EX.contas.pilula}</span></div><div style="height:8px"></div>
    <div class="t" style="font:400 13px Inter;color:${c.texto}">${EX.contas.urgente}</div>
    <div class="t" style="font:400 12px Inter;color:${c.suave}">${EX.contas.pagou}</div>
    <div class="t" style="font:400 12px Inter;color:${c.suave}">${esconder ? 'Ana te deve R$ •••' : EX.contas.acerto}</div>
  </div></div>`,
};

async function foto(page, html, arq, escala = 2) {
  await page.setViewportSize({ width: 800, height: 800 });
  await page.setContent(`<style>${css}</style><div id="x" style="display:inline-block">${html}</div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#x > *').first().screenshot({ path: arq, omitBackground: true, scale: escala === 2 ? 'device' : 'css' });
}

/* os prints para aprovação: a tela inicial com os 4 e o seletor com as prévias */
function maquete(modo, esconder) {
  const c = coresDoWidget(modo, 'verde');
  const papel = modo === 'escuro' ? 'radial-gradient(120% 70% at 10% 0%,#3a3f5c 0%,#1b1d2b 45%,#0b0c12 100%)' : 'radial-gradient(120% 70% at 10% 0%,#e9d9c8 0%,#cfd8e6 50%,#b9c4d6 100%)';
  const t = modo === 'escuro' ? '#fff' : '#111';
  return `<div style="width:393px;height:640px;background:${papel};padding:50px 18px 0;position:relative">
    <div style="position:absolute;top:14px;left:30px;right:26px;display:flex;justify-content:space-between;font:600 15px Inter;color:${t}"><span>11:08</span><span>100%</span></div>
    <div style="font:600 13px Inter;color:${t};opacity:.8;margin:0 0 10px 4px">Android, ${modo}${esconder ? ' · com "Esconder valores" ligado' : ''}</div>
    ${W.hoje(c)}<div style="height:16px"></div>
    <div style="display:flex;gap:16px">${W.contas(c, esconder)}${W.compras(c)}</div><div style="height:16px"></div>
    ${W.habito(c)}</div>`;
}
function seletor() {
  const c = coresDoWidget('escuro', 'verde');
  const item = (html, nome, celulas, larg) => `<div style="display:flex;flex-direction:column;align-items:center;width:${larg}px"><div style="transform:scale(0.62);transform-origin:top center;height:108px">${html}</div><div style="font:600 13px Inter;color:#fff;margin-top:4px">${nome}</div><div style="font:400 11px Inter;color:#ffffffaa">${celulas}</div></div>`;
  return `<div style="width:393px;background:#0b0c12;padding:24px 10px 30px">
    <div style="font:600 13px Inter;color:#ffffffcc;margin:0 0 14px 8px">Seletor de widgets (Android): a prévia de cada um</div>
    <div style="display:flex;justify-content:center;margin-bottom:18px">${item(W.hoje(c), 'Hoje', '4 × 2', 220)}</div>
    <div style="display:flex;justify-content:space-around">${item(W.contas(c), 'Contas da casa', '2 × 2', 110)}${item(W.compras(c), 'Mercado', '2 × 2', 110)}${item(W.habito(c), 'Hábitos', '2 × 2', 110)}</div></div>`;
}

(async () => {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  fs.mkdirSync(SAIDA, { recursive: true });
  /* o fundo: só a luz com os cantos, 2× a densidade de referência (o widget estica) */
  for (const cor of CORES)
    for (const modo of MODOS)
      for (const forma of Object.keys(FORMA))
        await foto(page, `<div class="w" style="${fundo(coresDoWidget(modo, cor), forma)}"></div>`, path.join(SAIDA, `widget_fundo_${cor}_${modo}_${forma}.png`));
  /* as prévias do seletor */
  const c = coresDoWidget('escuro', 'verde');
  for (const [nome, k] of [['hoje', 'hoje'], ['habito', 'habito'], ['compras', 'compras'], ['dinheiro', 'contas'], ['adicionar', 'adicionar']])
    await foto(page, W[k](c), path.join(SAIDA, `widget_previa_${nome}.png`));
  const i = process.argv.indexOf('--maquete');
  if (i > 0) {
    const pasta = process.argv[i + 1];
    fs.mkdirSync(pasta, { recursive: true });
    await foto(page, maquete('escuro', false), path.join(pasta, '1-tela-inicial-escuro.png'));
    await foto(page, maquete('claro', false), path.join(pasta, '2-tela-inicial-claro.png'));
    await foto(page, seletor(), path.join(pasta, '3-seletor-de-widgets.png'));
    await foto(page, maquete('escuro', true), path.join(pasta, '4-com-esconder-valores.png'));
  }
  await browser.close();
})();
