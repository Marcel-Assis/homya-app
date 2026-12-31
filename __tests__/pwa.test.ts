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
    for (const f of ['privacidade.html', 'termos.html', 'excluir-conta.html', 'conectar-ia.html', 'sobre.html']) expect(pub(f)).toContain('<title>');
    // as do Nivo (app pessoal), que abre em homya.app/nivo (Marcel 31/12/2026); a apresentação virou /nivo/sobre
    for (const f of ['privacidade', 'termos', 'excluir-conta', 'suporte', 'sobre']) expect(pub(`nivo/${f}.html`)).toContain('<title>');
  });
  it('o service worker deixa as páginas soltas abrirem direto, sem virar o app', () => {
    expect(pub('sw.js')).toContain("!k.startsWith('nivo-')"); // as cópias guardadas do Nivo ficam
    const linha = pub('sw.js').match(/const PAGINA_SOLTA = (\/.+\/);/)?.[1] ?? '';
    const solta = new RegExp(linha.slice(1, -1));
    for (const c of ['/conectar-ia.html', '/conectar-ia', '/sobre', '/privacidade.html', '/admin', '/excluir-conta', '/nivo/privacidade', '/nivo/excluir-conta.html', '/nivo', '/nivo/', '/nivo/homya/volta']) expect(solta.test(c)).toBe(true);
    for (const c of ['/', '/hoje', '/eu/homya2', '/nivos']) expect(solta.test(c)).toBe(false);
  });
});

describe('Plus na web', () => {
  /* P0 da avaliação (Gus 12/12/2026): o site valida o Plus pelo login, como o celular; antes liberava para todos */
  it('o plano vem do banco em qualquer aparelho: o site não libera o Plus para todos', () => {
    const P = jest.requireActual('@/dados/regras/planos') as typeof import('@/dados/regras/planos');
    expect('planoNoAparelho' in P).toBe(false);
    expect(P.planoDe('a', [])).toBe('free');
    expect(P.planoDe('a', [{ user_id: 'a', tier: 'plus', until: null, lifetime: false, source: 'admin', teste: false, casa: true } as never])).toBe('plus');
  });
  it('no site, quem quer assinar é levado ao app do celular, e o plano vale pelo login', () => {
    const web = fs.readFileSync(path.join(__dirname, '..', 'src/dados/loja.web.ts'), 'utf8');
    expect(web).toContain('FRASE_ASSINAR_NO_APP');
    const { FRASE_ASSINAR_NO_APP } = jest.requireActual('@/dados/regras/planos') as typeof import('@/dados/regras/planos');
    expect(FRASE_ASSINAR_NO_APP).toMatch(/celular/);
  });
});
