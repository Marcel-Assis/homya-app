/* Os ícones do app com o "homya." escrito (Gus 06/12/2026: "trocar o logo do ícone no app, invés do H ser o homya escrito", e a
   escolha de outras variações do homya e do H; aprovou os de fundo liso, sem os de fundo verde). O padrão é o "homya." branco no preto
   com o ponto verde; as variações trocam a cor do ponto (as cores da casa da Seda), o fundo branco, e o H no preto e no branco.
   Gus 07/12/2026 (DEC-M-052): o padrão voltou a ser o H no preto (assets/images/icon.png, a frente e o monocromático do Android, os da
   web: os arquivos de antes do "homya.", feitos por lojas/icones.py e lojas/icones_web.py). Este gerador não mexe mais no padrão; o
   "homya." verde virou o HomyaVerde, e os "homya." usam o monocromático próprio (icones/homya-mono.png).
   O texto precisa da Hanken Grotesk de verdade (o espaçamento entre as letras), por isso o desenho sai de um navegador.
   Para cada ícone: o do iPhone (1024, sem transparência), a frente do Android (o desenho no transparente, dentro da zona segura do
   ícone adaptável: 66% do meio) e a prévia da grade (180). Os da web e o padrão do app.json são o H (veja abaixo).
   Rodar da raiz: node lojas/icones_homya.js (só precisa do Playwright). */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const PASTA = path.join(RAIZ, 'assets/images/icones');
const FONTE = fs.readFileSync(path.join(RAIZ, 'node_modules/@expo-google-fonts/hanken-grotesk/700Bold/HankenGrotesk_700Bold.ttf')).toString('base64');
const H = 'M22 22H37V44.75H63V22H78V78H63V65L72.75 55.25H37V78H22Z';
/* o ponto nas cores da casa (o acento do escuro em src/tema/seda.ts; no branco, o do claro) */
const PONTO = { verde: '#4CC38A', azul: '#7AAEFF', ambar: '#F0A35E', ametista: '#B79CFF', verdeClaro: '#087450' };

/* id (o nome nativo, igual ao app.json e a regras/icone.ts), fundo, cor do desenho, cor do ponto (null = o H) */
const ICONES = [
  ['HomyaVerde', '#000000', '#FFFFFF', PONTO.verde],
  ['HomyaAzul', '#000000', '#FFFFFF', PONTO.azul],
  ['HomyaAmbar', '#000000', '#FFFFFF', PONTO.ambar],
  ['HomyaAmetista', '#000000', '#FFFFFF', PONTO.ametista],
  ['HomyaBranco', '#FFFFFF', '#0D0D0D', PONTO.verdeClaro],
  ['HPreto', '#000000', '#FFFFFF', null],
];

/* tam: a fração da largura que o "homya." ocupa (o H usa a mesma fração na altura) */
const desenho = (cor, ponto, tam, fundo) => {
  const marca = ponto
    ? `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding-bottom:${Math.round(tam * 58)}px"><span style="font-family:H;font-size:${Math.round(tam * 362)}px;letter-spacing:${-tam * 13}px;color:${cor};line-height:1">homya<span style="color:${ponto}">.</span></span></div>`
    : `<svg style="position:absolute;inset:0" width="1024" height="1024" viewBox="${50 - 28 / tam} ${50 - 28 / tam} ${56 / tam} ${56 / tam}"><path d="${H}" fill="${cor}"/></svg>`;
  return `<style>@font-face{font-family:H;src:url(data:font/ttf;base64,${FONTE})}body{margin:0}</style><div style="position:relative;width:1024px;height:1024px;overflow:hidden;background:${fundo}">${marca}</div>`;
};

(async () => {
  const nav = await chromium.launch();
  const p = await nav.newPage({ viewport: { width: 1024, height: 1024 } });
  const foto = async (html, arquivo, transparente) => {
    await p.setViewportSize({ width: 1024, height: 1024 });
    await p.setContent(html);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: arquivo, omitBackground: !!transparente });
  };
  /* a mesma imagem em tamanho menor (a prévia da grade, os ícones da web) */
  const reduzir = async (de, para, n) => {
    await p.setViewportSize({ width: n, height: n });
    await p.setContent(`<body style="margin:0"><img style="width:${n}px;height:${n}px;display:block" src="data:image/png;base64,${fs.readFileSync(de).toString('base64')}"></body>`);
    await p.screenshot({ path: para });
  };
  for (const [id, fundo, cor, ponto] of ICONES) {
    const nome = id.toLowerCase();
    /* o iPhone: o desenho em 68% da largura (o H em 56%, como o de antes) */
    const ios = path.join(PASTA, `${nome}.png`);
    await foto(desenho(cor, ponto, ponto ? 0.68 : 0.56, fundo), ios);
    /* a prévia da grade (Seu perfil › Aparência › Ícone do app) */
    await reduzir(ios, path.join(PASTA, `${nome}-previa.png`), 180);
    /* a frente do Android: dentro da zona segura (o "homya." em 56%, o H em 37%, como o de antes) */
    const frente = path.join(PASTA, `${nome}-frente.png`);
    await foto(desenho(cor, ponto, ponto ? 0.56 : 0.37, 'transparent'), frente, true);
    if (id === 'HomyaVerde') {
      /* o monocromático dos "homya." (o Android pinta de uma cor só) */
      await foto(desenho('#FFFFFF', '#FFFFFF', 0.56, 'transparent'), path.join(PASTA, 'homya-mono.png'), true);
    }
  }
  await nav.close();
})();
