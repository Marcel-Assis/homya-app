/* A página da nota lida no celular: as mesmas notas salvas do PWA (casa-em-dia/tests/notas), a página curta do RJ e o bloqueio. */
import { lerPaginaDaNota, notaPeloCelular, paginaBloqueada, passoDaPagina, proximoEndereco } from '../src/dados/regras/paginaDaNota';
import { NOTAS } from './apoio/notas';

test.each(NOTAS.map(x => [x.nome, x] as const))('nota salva %s: itens, mercado, data e totais', (_, { html, e }) => {
  const n = lerPaginaDaNota(html);
  expect(n.items.map(i => [i.name, i.qty, i.unit, i.total])).toEqual(e.items);
  expect([n.store, n.date]).toEqual([e.store, e.date]);
  if (e.paid != null) expect(n.paid).toBe(e.paid);
});

test('página curta (RJ) e bloqueio: sem itens inventados', () => {
  expect(proximoEndereco('<frameset><frame src="https://consultadfe.fazenda.rj.gov.br/x?p=1&amp;b=2"></frameset>')).toBe('https://consultadfe.fazenda.rj.gov.br/x?p=1&b=2');
  expect(proximoEndereco('<p>nada</p>')).toBeNull();
  expect(lerPaginaDaNota('<body>SECRETARIA DE ESTADO DE FAZENDA DO RIO DE JANEIRO ... bloqueia acessos provenientes desses endereços IP</body>').items).toEqual([]);
});

const resp = (html: string, ok = true) => Promise.resolve({ ok, text: () => Promise.resolve(html) } as Response);
test('no celular: segue a página curta só no gov.br e devolve os itens', async () => {
  const sp = NOTAS[0].html;
  const pedidos: string[] = [];
  const pedir = ((u: string) => { pedidos.push(u); return resp(pedidos.length === 1 ? '<meta http-equiv="refresh" content="0; url=/nota?p=1">' : sp); }) as unknown as typeof fetch;
  const n = await notaPeloCelular('http://www4.fazenda.rj.gov.br/consultaNFCe/QRCode?p=1', pedir);
  expect(n?.items.length).toBe(3);
  // o QR do RJ vem em http e fica em http (o https dele usa o certificado ICP-Brasil, que o celular não aceita)
  expect(pedidos).toEqual(['http://www4.fazenda.rj.gov.br/consultaNFCe/QRCode?p=1', 'http://www4.fazenda.rj.gov.br/nota?p=1']);
  const sph: string[] = [];
  await notaPeloCelular('http://www.nfce.fazenda.sp.gov.br/q?p=1', ((u: string) => (sph.push(u), Promise.reject(new Error('x')))) as unknown as typeof fetch);
  expect(sph).toEqual(['https://www.nfce.fazenda.sp.gov.br/q?p=1']); // os outros estados sobem para https
  // a página seguinte do RJ em https, que o celular recusa: tenta em http
  const rj: string[] = [];
  const rjPedir = ((u: string) => (rj.push(u), u.startsWith('https:') ? Promise.reject(new Error('certificado')) : resp(u.includes('QRCode') ? '<frame src="https://consultadfe.fazenda.rj.gov.br/r?p=1">' : sp))) as unknown as typeof fetch;
  expect((await notaPeloCelular('http://www4.fazenda.rj.gov.br/consultaNFCe/QRCode?p=1', rjPedir))?.items.length).toBeGreaterThan(0);
  expect(rj).toEqual(['http://www4.fazenda.rj.gov.br/consultaNFCe/QRCode?p=1', 'https://consultadfe.fazenda.rj.gov.br/r?p=1', 'http://consultadfe.fazenda.rj.gov.br/r?p=1']);
  const fora = ((u: string) => resp(u.includes('gov.br') ? '<frame src="https://exemplo.com/x">' : sp)) as unknown as typeof fetch;
  expect(await notaPeloCelular('https://www.nfce.fazenda.sp.gov.br/q?p=1', fora)).toBeNull();
  expect(await notaPeloCelular('https://www.nfce.fazenda.sp.gov.br/q?p=1', (() => Promise.reject(new Error('rede'))) as unknown as typeof fetch)).toBeNull();
  expect(await notaPeloCelular('https://exemplo.com/q?p=1', pedir)).toBeNull();
});

test('página aberta no app: bloqueio, página curta e itens', () => {
  const rj = '<meta charset="UTF-8"/><br><body>SECRETARIA DE ESTADO DE FAZENDA DO RIO DE JANEIRO<br/> As operadoras ... estão listados em catálogos internacionais ... nosso serviço de segurança da informação bloqueia acessos provenientes desses endereços IP</body>';
  const sp = "<html><head><title>Request Rejected</title></head><body>The requested URL was rejected. Please consult with your administrator.</body></html>";
  expect([paginaBloqueada(rj), paginaBloqueada(sp), paginaBloqueada(NOTAS[0].html)]).toEqual([true, true, false]);
  expect(passoDaPagina(rj, 'http://www4.fazenda.rj.gov.br/q')).toEqual({ motivo: 'bloqueado' });
  expect(passoDaPagina(sp, 'https://www.nfce.fazenda.sp.gov.br/q')).toEqual({ motivo: 'bloqueado' });
  const n = passoDaPagina(NOTAS[0].html, 'https://www.nfce.fazenda.sp.gov.br/q');
  expect(n && 'nota' in n ? n.nota.items.length : 0).toBe(3);
  expect(passoDaPagina('<frame src="/r?p=1">', 'http://www4.fazenda.rj.gov.br/q')).toEqual({ prox: 'http://www4.fazenda.rj.gov.br/r?p=1' });
  expect(passoDaPagina('<frame src="https://exemplo.com/x">', 'http://www4.fazenda.rj.gov.br/q')).toBeNull(); // fora do gov.br, não segue
  expect(passoDaPagina('<p>carregando</p>', 'http://www4.fazenda.rj.gov.br/q')).toBeNull();
});
