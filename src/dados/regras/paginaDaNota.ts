/* A página da NFC-e (consulta pública da Sefaz) lida no próprio celular. Desde 30/10/2026 a Sefaz de SP corta a conexão do servidor do
   Homya e a do RJ bloqueia o endereço dele ("endereços IP listados em catálogos"); do celular da pessoa, como no navegador, a página abre.
   Então o app pede a página direto (no aparelho não há a trava de outro domínio do navegador) e só usa a função nfce do servidor se não der.
   É o mesmo leitor da função (casa-em-dia: supabase/functions/nfce/ler.mjs): mudou um, muda o outro. Os testes: __tests__/paginaDaNota.test.ts. */
import type { ItemNota, Nota } from './compras';

const ENT: Record<string, string> = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", ccedil: 'ç', Ccedil: 'Ç', atilde: 'ã', otilde: 'õ', aacute: 'á', eacute: 'é', iacute: 'í',
  oacute: 'ó', uacute: 'ú', acirc: 'â', ecirc: 'ê', ocirc: 'ô', agrave: 'à', Atilde: 'Ã', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú',
  Acirc: 'Â', Ecirc: 'Ê', Ocirc: 'Ô',
};
const txt = (h: string | undefined | null) =>
  String(h || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
// "1.234,56" ou "1234.5600" (Minas) -> número
const num = (s: string) => {
  const t = (String(s || '').match(/\d[\d.,]*/) || [''])[0].replace(/[.,]$/, '');
  if (!t) return NaN;
  return t.includes(',') ? parseFloat(t.replace(/\./g, '').replace(',', '.')) : parseFloat(t);
};
const cls = (h: string, c: string) => {
  const m = h.match(new RegExp(`class="[^"]*\\b${c}\\b[^"]*"[^>]*>([\\s\\S]*?)</(?:span|td|div)>`, 'i'));
  return m ? txt(m[1]) : '';
};
const after = (t: string, label: string) => {
  const m = t.match(new RegExp(label + '[^\\d]{0,12}(\\d[\\d.,]*)', 'i'));
  return m ? num(m[1]) : NaN;
};
const unitOf = (u: string | undefined | null) => String(u || '').trim().toLowerCase().replace(/[^a-z]/g, '').slice(0, 6);
const r2 = (v: number) => Math.round(v * 100) / 100;
// código de barras (GTIN/EAN): 8, 12, 13 ou 14 números com o dígito verificador certo
const gtin = (c: string) => {
  if (!/^(\d{8}|\d{12,14})$/.test(c || '')) return null;
  const d = [...c].map(Number), ck = d.pop();
  const sum = [...d].reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === ck ? c : null;
};
const dataDe = (t: string) => {
  const m = t.match(/Emiss[ãa]o[^0-9]{0,40}(\d{2})\/(\d{2})\/(\d{4})/i) || t.match(/(\d{2})\/(\d{2})\/(\d{4})\s+\d{2}:\d{2}/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
};

type Bruto = { name: string; qty: number; unit: string; unitPrice: number; total: number; code: string };
// leiaute da maioria dos estados (SP, RJ, PR, RS…): tabela #tabResult
function itensPadrao(html: string): Bruto[] {
  const tab = html.match(/id="tabResult"[\s\S]*?<\/table>/i);
  if (!tab) return [];
  return tab[0].split(/<tr\b/i).slice(1).map(row => ({
    name: cls(row, 'txtTit'), qty: num(cls(row, 'Rqtd')), unit: unitOf(cls(row, 'RUN').replace(/^UN\s*:?/i, '')),
    unitPrice: num(cls(row, 'RvlUnit')), total: num(cls(row, 'valor')), code: (cls(row, 'RCod').match(/\d+/) || [''])[0],
  }));
}
// Minas (portalsped): "Qtde total de ítens", "UN:" e "Valor total R$"
function itensMinas(html: string): Bruto[] {
  return html.split(/<tr\b/i).slice(1).filter(r => /Qtde\s+total/i.test(r)).map(row => {
    const t = txt(row), name = txt((row.match(/<h7[^>]*>([\s\S]*?)<\/h7>/i) || [])[1] || t.split(/\(C[óo]digo/i)[0]);
    const u = t.match(/UN\s*:\s*([A-Za-z]+)/i);
    return { name, code: (t.match(/C[óo]digo\s*:?\s*(\d+)/i) || [])[1] || '', qty: after(t, 'Qtde\\s+total\\s+de\\s+[íi]tens'), unit: unitOf(u && u[1]), unitPrice: NaN, total: after(t, 'Valor\\s+total') };
  });
}

/* a página da nota -> itens e totais (sem itens: items vazio) */
export function lerPaginaDaNota(pagina: string): Nota & { items: ItemNota[] } {
  const html = String(pagina || '');
  let brutos = itensPadrao(html);
  if (!brutos.length) brutos = itensMinas(html);
  const porChave = new Map<string, ItemNota>(), items: ItemNota[] = []; // o mesmo produto passado duas vezes vira uma linha só: "2 un"
  for (const i of brutos.filter(i => i.name && Number.isFinite(i.total) && i.total >= 0)) {
    const it = { name: i.name.replace(/\s*\(C[óo]digo[^)]*\)\s*/i, '').slice(0, 80), code: i.code || null, ean: gtin(i.code),
      qty: Number.isFinite(i.qty) && i.qty > 0 ? i.qty : 1, unit: i.unit || 'un', total: r2(i.total), unit_price: Number.isFinite(i.unitPrice) ? i.unitPrice : null };
    const k = it.code && it.unit === 'un' ? `${it.code}|${it.unit_price}|${it.name}` : null, era = k ? porChave.get(k) : undefined;
    if (era) {
      era.qty = Math.round((Number(era.qty) + it.qty) * 1000) / 1000;
      era.total = r2(Number(era.total) + it.total);
    } else {
      if (k) porChave.set(k, it);
      items.push(it);
    }
  }
  const t = txt(html), fora = txt(html.replace(/<table[\s\S]*?<\/table>/gi, ' ')); // os totais ficam fora da tabela dos itens
  const store = cls(html, 'txtTopo') || txt((html.match(/<th[^>]*>\s*<h4>\s*<b>([\s\S]*?)<\/b>/i) || [])[1]) || '';
  const discount = after(fora, 'Descontos\\s+R\\$'), paid = after(fora, 'Valor\\s+a\\s+pagar\\s+R\\$');
  return {
    store: store.slice(0, 80) || null, date: dataDe(t), items: items.slice(0, 300),
    discount: Number.isFinite(discount) && discount > 0 ? r2(discount) : 0, paid: Number.isFinite(paid) ? paid : null,
  };
}

/* a página que só leva a outra (o QR do RJ abre uma página curta): quadro, meta refresh ou location num script */
export function proximoEndereco(pagina: string): string | null {
  const html = String(pagina || '');
  const m = html.match(/<i?frame\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i)
    || html.match(/<meta[^>]+http-equiv\s*=\s*["']?refresh["']?[^>]*content\s*=\s*["'][^"']*?url\s*=\s*['"]?([^"'>\s]+)/i)
    || html.match(/(?:window\.|document\.|top\.|self\.)?location(?:\.href)?\s*=\s*["']([^"']+)["']/i)
    || html.match(/location\.(?:replace|assign)\(\s*["']([^"']+)["']/i);
  const u = m && m[1].replace(/&amp;/g, '&').trim();
  return u && !/^(?:javascript|about|data):/i.test(u) ? u : null;
}

/* os sites da Sefaz que o app pede em http (o mesmo domínio do NSExceptionDomains do app.json) */
export const HTTP_LIBERADO = /(^|\.)fazenda\.rj\.gov\.br$/i;
export const doGoverno = (u: string, base?: string) => {
  try {
    const x = new URL(u, base);
    // o QR do RJ vem em http:, e o site dele em https usa o certificado do governo (ICP-Brasil), que o iPhone e o Android não aceitam
    // (Gus 02/11: no TestFlight a nota lia e os itens não vinham). Então a Sefaz do RJ vai em http, liberado só para ela no app.json
    // (NSAppTransportSecurity) e no Android (plugins/http-da-sefaz.js); os outros estados sobem para https.
    if (x.protocol === 'http:' && !HTTP_LIBERADO.test(x.hostname)) x.protocol = 'https:';
    return /^https?:$/.test(x.protocol) && /(^|\.)gov\.br$/i.test(x.hostname) && !x.port ? x.href : null;
  } catch {
    return null;
  }
};

/* pede a página no próprio celular e lê; null quando não deu (sem internet, a Sefaz recusou, a página não trouxe itens).
   Até 2 páginas curtas no caminho, só no gov.br; 10 s no total. */
export async function notaPeloCelular(url: string, pedir: typeof fetch = fetch): Promise<(Nota & { items: ItemNota[] }) | null> {
  let at = doGoverno(url);
  const fim = Date.now() + 10000;
  for (let passo = 0; at && passo < 3; passo++) {
    const ctl = new AbortController(), relogio = setTimeout(() => ctl.abort(), Math.max(1000, fim - Date.now()));
    let html = '';
    try {
      const r = await pedir(at, { signal: ctl.signal, headers: { Accept: 'text/html', 'Accept-Language': 'pt-BR' } });
      if (!r.ok) return null;
      html = await r.text();
    } catch {
      // a página seguinte do RJ pode vir em https (o certificado ICP-Brasil que o celular recusa): tenta o mesmo endereço em http
      const emHttp = at.startsWith('https:') && HTTP_LIBERADO.test(new URL(at).hostname) ? 'http:' + at.slice(6) : null;
      if (!emHttp) return null;
      at = emHttp;
      passo--;
      continue;
    } finally {
      clearTimeout(relogio);
    }
    const nota = lerPaginaDaNota(html);
    if (nota.items.length) return nota;
    const prox = proximoEndereco(html), next = prox ? doGoverno(prox, at) : null;
    if (!next || next === at) return null;
    at = next;
  }
  return null;
}

/* a página de bloqueio da Sefaz (vem com 200, como uma página normal): a do RJ ("IP listado em catálogos", às vezes até o da
   internet de casa) e o filtro de robôs de SP ("Request Rejected"). Com ela, o aviso diz o que houve em vez de "não deu". */
export function paginaBloqueada(pagina: string): boolean {
  const t = txt(String(pagina || '').slice(0, 20000));
  return /bloqueia acessos provenientes|listados em cat[áa]logos/i.test(t) || /^Request Rejected\b|requested URL was rejected/i.test(t);
}

/* um passo da leitura pela página aberta no app (NotaNaPagina): a nota, o bloqueio, a página seguinte (só no gov.br) ou nada ainda */
export type ResultadoDaPagina = { nota: Nota & { items: ItemNota[] } } | { motivo: 'bloqueado' } | null;
export type PassoDaPagina = ResultadoDaPagina | { prox: string };
export function passoDaPagina(pagina: string, endereco: string): PassoDaPagina {
  const nota = lerPaginaDaNota(pagina);
  if (nota.items.length) return { nota };
  if (paginaBloqueada(pagina)) return { motivo: 'bloqueado' };
  const prox = proximoEndereco(pagina), next = prox ? doGoverno(prox, endereco) : null;
  return next && next !== endereco ? { prox: next } : null;
}
