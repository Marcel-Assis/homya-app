/* O que o Google confere no homya.app sem login: o nome, para que serve, o uso dos dados do login e os links de privacidade e termos.
   O texto da tela (SobreOHomya) e o do <noscript> do index.html têm de ser o mesmo. */
declare const __dirname: string;
const fs = jest.requireActual('fs') as { readFileSync: (p: string, e: 'utf8') => string };

const ler = (p: string) => fs.readFileSync(`${__dirname}/../${p}`, 'utf8');
const junto = (t: string) => t.replace(/\s+/g, ' ');
const tela = junto(ler('src/components/entrada/SobreOHomya.tsx'));
const pagina = junto(ler('public/index.html').match(/<noscript>[\s\S]*?<\/noscript>/)?.[0] ?? '');

test('o index.html explica o Homya sem JavaScript, com os links', () => {
  expect(pagina).toContain('<h1>Homya</h1>');
  for (const l of ['/privacidade.html', '/termos.html', '/excluir-conta.html']) {
    expect(pagina).toContain(`href="${l}"`);
    expect(tela).toContain(l);
  }
});

test('cada parágrafo do index.html é o mesmo da tela', () => {
  const paragrafos = [...pagina.matchAll(/<p>([^<]+)<\/p>/g)].map(m => m[1]).filter(t => !t.startsWith('Para entrar'));
  expect(paragrafos.length).toBeGreaterThanOrEqual(6);
  for (const t of paragrafos) expect(tela).toContain(t);
});
