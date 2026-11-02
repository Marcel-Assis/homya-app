/* TESTE (não vai para a main assim): a Sefaz aceita a Cloudflare? /api/teste-sefaz pede a página de consulta de cada estado
   e devolve o status e o começo da página, com o lugar da Cloudflare que atendeu. */
const P = '251112345678000199650010000123451000123456|2|1|1|ABCDEF0123456789ABCDEF0123456789ABCDEF01';
const ALVOS = {
  rj: 'https://www4.fazenda.rj.gov.br/consultaNFCe/QRCode?p=33' + P,
  rjhttp: 'http://www4.fazenda.rj.gov.br/consultaNFCe/QRCode?p=33' + P,
  sp: 'https://www.nfce.fazenda.sp.gov.br/NFCeConsultaPublica/Paginas/ConsultaQRCode.aspx?p=35' + P,
  mg: 'https://portalsped.fazenda.mg.gov.br/portalnfce/sistema/qrcode.xhtml?p=31' + P,
  pr: 'http://www.fazenda.pr.gov.br/nfce/qrcode?p=41' + P,
};
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (u.pathname === '/api/teste-sefaz') {
      const out = { colo: req.cf && req.cf.colo, pais: req.cf && req.cf.country };
      await Promise.all(Object.entries(ALVOS).map(async ([k, alvo]) => {
        const t = Date.now();
        try {
          const r = await fetch(alvo, { headers: { Accept: 'text/html', 'Accept-Language': 'pt-BR' }, signal: AbortSignal.timeout(12000) });
          const h = await r.text();
          out[k] = { status: r.status, ms: Date.now() - t, url: r.url, tam: h.length, inicio: h.replace(/\s+/g, ' ').replace(/\d/g, '#').slice(0, 500) };
        } catch (e) { out[k] = { erro: String(e), ms: Date.now() - t }; }
      }));
      return new Response(JSON.stringify(out, null, 1), { headers: { 'content-type': 'application/json; charset=utf-8' } });
    }
    return env.ASSETS.fetch(req);
  },
};
