/* A web do app novo no lugar do PWA (public/): o service worker, o manifest e o que as lojas pedem no site */
declare const __dirname: string;
const fs = jest.requireActual('fs') as { readFileSync: (p: string, e: 'utf8') => string; existsSync: (p: string) => boolean };
const path = { join: (...ps: string[]) => ps.join('/') };

import { ABAS } from '@/dados/regras/avisos';

const pub = (f: string) => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');

describe('web instalável', () => {
  it('o aviso do navegador abre a mesma aba que o aviso do celular', () => {
    const m = /const ABAS = (\{[^}]+\})/.exec(pub('sw.js'));
    expect(m).not.toBeNull();
    const doSw = Function(`return ${m![1]}`)() as Record<string, string>;
    expect(doSw).toEqual(ABAS);
  });
  it('o manifest tem o mesmo id do PWA (o ícone instalado vira o app novo) e os ícones existem', () => {
    const man = JSON.parse(pub('manifest.json'));
    expect(man.id).toBe('/');
    expect(man.display).toBe('standalone');
    for (const i of man.icons) expect(fs.existsSync(path.join(__dirname, '..', 'public', i.src))).toBe(true);
  });
  it('o index.html liga o manifest e o ícone do iPhone', () => {
    const html = pub('index.html');
    expect(html).toContain('href="/manifest.json"');
    expect(html).toContain('apple-touch-icon');
    expect(html).toContain('lang="pt-BR"');
  });
  it('abre na hora: a abertura no index.html e a página da cópia, com o aviso de versão nova', () => {
    expect(pub('index.html')).toContain('id="abertura"');
    expect(pub('index.html')).toContain('class="fio"'); // o carregando (o fio de luz da Seda), se a abertura demorar
    const sw = pub('sw.js');
    expect(sw).toContain("tipo: 'nova-versao'");
    expect(pub('index.html')).toContain("'nova-versao'");
    // a cópia velha que pede um arquivo apagado não prende a abertura: recarrega no erro do arquivo e depois de 15 s
    expect(pub('index.html')).toContain("t.tagName === 'SCRIPT'");
    expect(pub('index.html')).toContain('15000');
    expect(sw).toContain("includes('text/html')"); // o arquivo que sumiu vira 404 e não fica guardado
  });
  it('as páginas que as lojas pedem ficam no site', () => {
    for (const f of ['privacidade.html', 'termos.html', 'excluir-conta.html', 'conectar-ia.html']) expect(pub(f)).toContain('<title>');
  });
  it('o service worker deixa as páginas soltas abrirem direto, sem virar o app', () => {
    const linha = pub('sw.js').match(/const PAGINA_SOLTA = (\/.+\/);/)?.[1] ?? '';
    const solta = new RegExp(linha.slice(1, -1));
    for (const c of ['/conectar-ia.html', '/conectar-ia', '/privacidade.html', '/admin', '/excluir-conta']) expect(solta.test(c)).toBe(true);
    for (const c of ['/', '/hoje', '/eu/homya2']) expect(solta.test(c)).toBe(false);
  });
});

describe('Plus na web', () => {
  it('no navegador fica escondido e liberado para todos; no celular, como o banco diz', () => {
    const { planoNoAparelho } = jest.requireActual('@/dados/regras/planos') as typeof import('@/dados/regras/planos');
    expect(planoNoAparelho(true, true, 'free')).toEqual({ ligados: false, plano: 'plus' });
    expect(planoNoAparelho(false, true, 'free')).toEqual({ ligados: true, plano: 'free' });
    expect(planoNoAparelho(false, false, 'plus')).toEqual({ ligados: false, plano: 'plus' });
  });
});
