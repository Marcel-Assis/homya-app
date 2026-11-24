// Homya — lê a página da NFC-e (consulta pública da Sefaz) e devolve os itens da nota.
// JavaScript puro (sem Deno nem DOM) para o teste rodar no Node: tests/nfce.js.
// A maioria dos estados usa o mesmo leiaute (SP, RJ, PR, RS, BA, GO, PE…): tabela #tabResult, uma linha por item, com
// .txtTit (nome), .Rqtd (quantidade), .RUN (unidade), .RvlUnit (valor unitário) e .valor (valor do item).
// Minas usa outro (portalsped): linhas com "Qtde total de ítens", "UN:" e "Valor total R$". Os dois estão aqui.

const ENT = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", ccedil: "ç", Ccedil: "Ç", atilde: "ã", otilde: "õ", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", acirc: "â", ecirc: "ê", ocirc: "ô", agrave: "à", Atilde: "Ã", Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Acirc: "Â", Ecirc: "Ê", Ocirc: "Ô" };
const txt = h => String(h || "").replace(/<[^>]*>/g, " ")
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n] ?? m).replace(/\s+/g, " ").trim();
// "1.234,56" ou "1234.5600" (Minas) -> número
const num = s => { const t = (String(s || "").match(/\d[\d.,]*/) || [""])[0].replace(/[.,]$/, ""); if (!t) return NaN;
  return t.includes(",") ? parseFloat(t.replace(/\./g, "").replace(",", ".")) : parseFloat(t); };
const cls = (h, c) => { const m = h.match(new RegExp(`class="[^"]*\\b${c}\\b[^"]*"[^>]*>([\\s\\S]*?)</(?:span|td|div)>`, "i")); return m ? txt(m[1]) : ""; };
const after = (t, label) => { const m = t.match(new RegExp(label + "[^\\d]{0,12}(\\d[\\d.,]*)", "i")); return m ? num(m[1]) : NaN; };
const unitOf = u => String(u || "").trim().toLowerCase().replace(/[^a-z]/g, "").slice(0, 6);
const r2 = v => Math.round(v * 100) / 100;
// código de barras (GTIN/EAN, igual em todo mercado): 8, 12, 13 ou 14 números com o dígito verificador certo
const gtin = c => { if (!/^(\d{8}|\d{12,14})$/.test(c || "")) return null; const d = [...c].map(Number), ck = d.pop();
  const sum = d.reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0); return (10 - sum % 10) % 10 === ck ? c : null; };

function dateOf(t) { // "Emissão: 15/10/2026 10:22:33" -> 2026-10-15
  const m = t.match(/Emiss[ãa]o[^0-9]{0,40}(\d{2})\/(\d{2})\/(\d{4})/i) || t.match(/(\d{2})\/(\d{2})\/(\d{4})\s+\d{2}:\d{2}/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

function itemsPadrao(html) {
  const tab = html.match(/id="tabResult"[\s\S]*?<\/table>/i); if (!tab) return [];
  return tab[0].split(/<tr\b/i).slice(1).map(row => {
    const name = cls(row, "txtTit"), qty = num(cls(row, "Rqtd")), unit = unitOf(cls(row, "RUN").replace(/^UN\s*:?/i, ""));
    const unitPrice = num(cls(row, "RvlUnit")), total = num(cls(row, "valor")), code = (cls(row, "RCod").match(/\d+/) || [""])[0];
    return { name, qty, unit, unitPrice, total, code };
  });
}
function itemsMinas(html) {
  return html.split(/<tr\b/i).slice(1).filter(r => /Qtde\s+total/i.test(r)).map(row => {
    const t = txt(row), name = txt((row.match(/<h7[^>]*>([\s\S]*?)<\/h7>/i) || [])[1] || t.split(/\(C[óo]digo/i)[0]);
    const u = t.match(/UN\s*:\s*([A-Za-z]+)/i);
    return { name, code: (t.match(/C[óo]digo\s*:?\s*(\d+)/i) || [])[1] || "", qty: after(t, "Qtde\\s+total\\s+de\\s+[íi]tens"), unit: unitOf(u && u[1]), unitPrice: NaN, total: after(t, "Valor\\s+total") };
  });
}

// cidade do mercado: o endereço no alto da página ("AV. X, 100, , CENTRO, SAO PAULO, SP"), em maiúsculas e sem acento.
// uf (da chave) escolhe o trecho certo; sem ela, vale o primeiro ", CIDADE, UF".
const UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ");
export function cidadeDe(html, uf) {
  const topo = txt(String(html || "").split(/id="tabResult"|Qtde\s+total/i)[0]);
  for (const m of topo.matchAll(/,\s*([A-Za-zÀ-ÿ' .\-]{2,40}?)\s*[,\-]\s*([A-Z]{2})\b/g)) {
    if (!UFS.includes(m[2]) || (uf && m[2] !== uf)) continue;
    const c = m[1].normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
    if (c.length >= 2 && !/^\d/.test(c)) return c.slice(0, 60);
  }
  return null;
}

export function lerNota(html) {
  html = String(html || "");
  let items = itemsPadrao(html); if (!items.length) items = itemsMinas(html);
  const byKey = new Map(), out = []; // o mesmo produto passado duas vezes no caixa (mesmo código e preço) vira uma linha só: "2 un"
  for (const i of items.filter(i => i.name && Number.isFinite(i.total) && i.total >= 0)) {
    const it = { name: i.name.replace(/\s*\(C[óo]digo[^)]*\)\s*/i, "").slice(0, 80), code: i.code || null, ean: gtin(i.code),
      qty: Number.isFinite(i.qty) && i.qty > 0 ? i.qty : 1, unit: i.unit || "un", total: r2(i.total),
      unit_price: Number.isFinite(i.unitPrice) ? i.unitPrice : null };
    const k = it.code && it.unit === "un" ? `${it.code}|${it.unit_price}|${it.name}` : null, was = k && byKey.get(k);
    if (was) { was.qty = Math.round((was.qty + it.qty) * 1000) / 1000; was.total = r2(was.total + it.total); }
    else { if (k) byKey.set(k, it); out.push(it); }
  }
  items = out.slice(0, 300);
  const t = txt(html), fora = txt(html.replace(/<table[\s\S]*?<\/table>/gi, " ")); // os totais ficam fora da tabela dos itens
  const store = cls(html, "txtTopo") || txt((html.match(/<th[^>]*>\s*<h4>\s*<b>([\s\S]*?)<\/b>/i) || [])[1]) || "";
  const total = after(fora, "Valor\\s+total\\s+R\\$"), discount = after(fora, "Descontos\\s+R\\$"), paid = after(fora, "Valor\\s+a\\s+pagar\\s+R\\$");
  const sum = r2(items.reduce((s, i) => s + i.total, 0));
  return {
    store: store.slice(0, 80) || null, date: dateOf(t), items,
    total: Number.isFinite(total) ? total : sum, discount: Number.isFinite(discount) && discount > 0 ? r2(discount) : 0,
    paid: Number.isFinite(paid) ? paid : null,
  };
}

// a página que só manda para outro endereço (RJ: o QR aponta para http://www4.fazenda.rj.gov.br, que devolve uma página curta
// que leva à nota): quadro (iframe/frame), meta refresh ou location num script. Devolve o endereço como está; quem chama confere o gov.br.
export function proximoEndereco(html) {
  html = String(html || "");
  const m = html.match(/<i?frame\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/i)
    || html.match(/<meta[^>]+http-equiv\s*=\s*["']?refresh["']?[^>]*content\s*=\s*["'][^"']*?url\s*=\s*['"]?([^"'>\s]+)/i)
    || html.match(/(?:window\.|document\.|top\.|self\.)?location(?:\.href)?\s*=\s*["']([^"']+)["']/i)
    || html.match(/location\.(?:replace|assign)\(\s*["']([^"']+)["']/i);
  const u = m && m[1].replace(/&amp;/g, "&").trim();
  return u && !/^(?:javascript|about|data):/i.test(u) ? u : null;
}

// a página sem o que pode ligar a nota a alguém (para guardar a que não leu): CPF, CNPJ, chave, número longo, nome do consumidor e e-mail saem
export const semDados = html => String(html || "").replace(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "###.###.###-##")
  .replace(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g, "##.###.###/####-##").replace(/\d[\d ]{9,}\d/g, m => m.replace(/\d/g, "#"))
  .replace(/(Nome\s*:\s*)[^<\n]{1,80}/gi, "$1(nome)").replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "(e-mail)").slice(0, 400_000);

// a página de bloqueio do firewall da Sefaz (F5: "Request Rejected", com status 200), não a nota
export const barrado = html => /<title>\s*Request Rejected\s*<\/title>|requested URL was rejected/i.test(String(html || ""));
// o aviso que a Sefaz mostra no lugar da nota ("QR Code inválido", "NFC-e não encontrada"), numa frase; SP põe num script
// ($('#spnErroProsseguirMaster').html('<ul><li>…</li></ul>')), outros estados num elemento de erro
export function erroSefaz(html) {
  html = String(html || "");
  const m = html.match(/\$\(\s*['"]#spn(?:Erro|Alerta)\w*['"]\s*\)\s*\.html\(\s*'([\s\S]*?)'\s*\)/i)
    || html.match(/<[^>]+(?:id|class)="[^"]*(?:erro|error|alerta)[^"]*"[^>]*>([^<]{8,300})</i);
  const t = m ? txt(m[1].replace(/<br\s*\/?>|<\/li>/gi, " ")).replace(/\s*Erro\(s\):\s*-?\s*/i, " ").replace(/\s+-\s+/g, "; ").trim() : "";
  return t.length >= 8 ? t.slice(0, 200) : null;
}
