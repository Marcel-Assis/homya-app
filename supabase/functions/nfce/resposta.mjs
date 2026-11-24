// Homya — monta o pedido HTTP/1.1 e lê a resposta crua (status, cabeçalhos e corpo, com "chunked"), para a função nfce pedir a
// página da Sefaz por um TLS simples (Deno.connectTls), sem o node:https: desde a troca do servidor do Supabase em 27/10/2026 ele
// derrubava a função ("Bad file descriptor", 503) e nenhuma nota lia. JavaScript puro para o teste rodar no Node: tests/nfce.js.

// o pedido: GET simples, sem compressão (o corpo vem como está) e fechando a conexão no fim
export function pedidoHttp(u) {
  const alvo = (u.pathname || "/") + (u.search || "");
  return `GET ${alvo} HTTP/1.1\r\nHost: ${u.host}\r\nAccept: text/html\r\nAccept-Language: pt-BR\r\nAccept-Encoding: identity\r\nConnection: close\r\n\r\n`;
}

const junta = partes => { let n = 0; for (const p of partes) n += p.length; const out = new Uint8Array(n); let at = 0; for (const p of partes) { out.set(p, at); at += p.length; } return out; };
const fimDoCabecalho = b => { for (let i = 0; i + 3 < b.length; i++) if (b[i] === 13 && b[i + 1] === 10 && b[i + 2] === 13 && b[i + 3] === 10) return i; return -1; };

// corpo em pedaços: "tamanho em hexa\r\n" + pedaço + "\r\n", até o pedaço de tamanho 0
function semPedacos(b) {
  const partes = []; let at = 0;
  while (at < b.length) {
    let fim = at; while (fim + 1 < b.length && !(b[fim] === 13 && b[fim + 1] === 10)) fim++;
    const n = parseInt(new TextDecoder().decode(b.subarray(at, fim)).split(";")[0].trim(), 16);
    if (!Number.isFinite(n) || n <= 0) break;
    partes.push(b.subarray(fim + 2, fim + 2 + n)); at = fim + 2 + n + 2;
  }
  return junta(partes);
}

// bytes da resposta inteira -> { status, location, type, body }
export function lerResposta(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), fim = fimDoCabecalho(b);
  if (fim < 0) throw new Error("resposta sem cabeçalho");
  const linhas = new TextDecoder("latin1").decode(b.subarray(0, fim)).split("\r\n");
  const status = +((linhas[0].match(/^HTTP\/\d(?:\.\d)?\s+(\d{3})/) || [])[1] || 0);
  if (!status) throw new Error("resposta sem status");
  const h = {};
  for (const l of linhas.slice(1)) { const i = l.indexOf(":"); if (i > 0) { const k = l.slice(0, i).trim().toLowerCase(); if (!(k in h)) h[k] = l.slice(i + 1).trim(); } }
  let body = b.subarray(fim + 4);
  if (/chunked/i.test(h["transfer-encoding"] || "")) body = semPedacos(body);
  else if (h["content-length"] && +h["content-length"] < body.length) body = body.subarray(0, +h["content-length"]);
  return { status, location: h.location || null, type: h["content-type"] || "", body };
}
export { junta };
