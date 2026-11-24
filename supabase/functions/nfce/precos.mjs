// Homya — preços da nota para a base comum (v119): o que a função nfce grava em precos_nota depois de ler a Sefaz.
// JavaScript puro para o teste rodar no Node (tests/nfce.js). Sem casa e sem pessoa: os resumos (hash) são feitos no index.ts.
const UF_COD = { 11: "RO", 12: "AC", 13: "AM", 14: "RR", 15: "PA", 16: "AP", 17: "TO", 21: "MA", 22: "PI", 23: "CE", 24: "RN", 25: "PB", 26: "PE", 27: "AL", 28: "SE", 29: "BA", 31: "MG", 32: "ES", 33: "RJ", 35: "SP", 41: "PR", 42: "SC", 43: "RS", 50: "MS", 51: "MT", 52: "GO", 53: "DF" };
export const ufDaChave = key => UF_COD[String(key).slice(0, 2)] || null;
// o nome do mercado sem "LTDA", "S/A"… (como nfceStore no app)
const mercadoDe = n => String(n || "").replace(/\b(ltda|s\/?\.?a\.?|eireli|epp|me)\b\.?/gi, "").replace(/[\s,.\-]+$/, "").replace(/\s+/g, " ").trim().toLowerCase()
  .replace(/(^|\s)\S/g, c => c.toUpperCase()).slice(0, 40) || null;
// segunda-feira da semana do dia "AAAA-MM-DD"
const segunda = d => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() - (t.getUTCDay() + 6) % 7); return t.toISOString().slice(0, 10); };

/* p: o parâmetro p do QR ("chave|2|1|1|hash", ou "chave|2|1|dia|valor|..." em contingência); o 3º campo é o ambiente (1 = produção).
   hoje: "AAAA-MM-DD". Devolve null quando a nota não serve: homologação, sem data, futura ou com mais de 30 dias. */
export function precosDaNota(nota, p, cidade, hoje) {
  const partes = String(p || "").split("|"), key = (partes[0].match(/\d{44}/) || [])[0];
  if (!key || key.slice(20, 22) !== "65" || partes[2] !== "1") return null;
  const uf = ufDaChave(key), d = nota?.date;
  if (!uf || !/^\d{4}-\d{2}-\d{2}$/.test(d || "") || d > hoje || (Date.parse(hoje) - Date.parse(d)) / 864e5 > 30) return null;
  const base = { cnpj: key.slice(6, 20), uf, cidade: cidade || null, mercado: mercadoDe(nota.store), semana: segunda(d) };
  const rows = (nota.items || []).map((i, item) => {
    const q = Number(i.qty) > 0 ? Number(i.qty) : 1, u = Number(i.unit_price) > 0 ? Number(i.unit_price) : Number(i.total) / q;
    return { ...base, item, ean: i.ean || null, code: i.code ? String(i.code).slice(0, 20) : null, nome: String(i.name || "").slice(0, 80),
      unidade: String(i.unit || "un").slice(0, 6), preco: Math.round(u * 1000) / 1000 };
  }).filter(r => r.nome && r.preco > 0 && r.preco < 100000).slice(0, 300);
  return rows.length ? { key, rows } : null;
}
