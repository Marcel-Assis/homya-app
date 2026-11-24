// Homya — itens da nota fiscal (NFC-e) pelo QR. O app manda o link do QR; aqui a página da Sefaz é lida no servidor
// (o navegador não deixa o app ler o site de outro domínio) e volta só o que a compra usa: mercado, data, itens e totais.
// Corpo: { url: "https://www.nfce.fazenda.sp.gov.br/...?p=3526...|2|1|1|...", v: versão do app, compartilhar?: true (o "sim" da pergunta para esta nota, v182) }
//     → { nota: { store, date, items: [{ name, qty, unit, total, unit_price }], total, discount, paid } }
//     ou { error, motivo }: "barrado" (o site recusou o servidor), "formato" (a página veio sem os itens no formato conhecido),
//        "fora" (o site não respondeu) ou o aviso da própria Sefaz ("QR Code inválido", "nota não encontrada")
// Só quem está logado usa, e só endereços .gov.br com a chave de uma NFC-e (modelo 65): não vira um leitor de qualquer site.
// O app chama na região de São Paulo (x-region: sa-east-1): alguns sites da Sefaz recusam acesso de fora do Brasil.
// v119: depois de ler, grava o preço de cada item na base comum (precos_nota), sem casa e sem pessoa. Só aqui se grava:
// o preço só existe se a Sefaz mostrou. Só com o "sim" da pessoa (user_state.share_prices = true, v182; Ajustes › Compras).
import { createClient } from "npm:@supabase/supabase-js@2";
import { barrado, cidadeDe, erroSefaz, lerNota, proximoEndereco, semDados } from "./ler.mjs";
import { precosDaNota, ufDaChave } from "./precos.mjs";
import { junta, lerResposta, pedidoHttp } from "./resposta.mjs";

const URL_ = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!, SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const NOTAS_POR_SEMANA = 40; // por casa: uma família não lê mais que isso; acima, a nota não entra na base comum
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info, x-region", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json", ...CORS } });

const okUrl = (s: string) => {
  try { const u = new URL(s); return /^https?:$/.test(u.protocol) && /(^|\.)gov\.br$/i.test(u.hostname) && !u.port ? u : null; } catch { return null; }
};
// Como o servidor pede a página. A Sefaz de SP (F5) devolve "Request Rejected" (com 200) a quem diz ser um navegador sem ser
// (20/10/2026): o pedido vai sem User-Agent e sem fingir ser outra coisa. Até 27/10 isso usava o node:https, que passou a derrubar
// a função no servidor novo do Supabase ("Bad file descriptor", 503): agora é um TLS simples (Deno.connectTls), com o HTTP montado
// em resposta.mjs. Se ele falhar, o fetch do Deno tenta (com o User-Agent dele, "Deno/x"). Cada jeito tem o seu tempo, e um erro
// solto de um deles não derruba mais a função (unhandledrejection abaixo): a pessoa sempre recebe uma resposta.
type Resp = { status: number; location: string | null; type: string; body: Uint8Array };
const MAX = 3_000_000;
globalThis.addEventListener("unhandledrejection", (e: PromiseRejectionEvent) => { e.preventDefault(); console.error("nfce: erro solto", String(e.reason)); });

async function tls(u: URL, signal: AbortSignal): Promise<Resp> {
  if (u.protocol === "http:") u = new URL("https:" + u.href.slice(5)); // o QR do RJ vem em http: pede o mesmo endereço em https
  if (u.protocol !== "https:") throw new Error("só https");
  const con = await Deno.connectTls({ hostname: u.hostname, port: 443 });
  const fecha = () => { try { con.close(); } catch { /* já fechou */ } };
  signal.addEventListener("abort", fecha, { once: true });
  try {
    await con.write(new TextEncoder().encode(pedidoHttp(u)));
    const partes: Uint8Array[] = []; let n = 0; const buf = new Uint8Array(32 * 1024);
    for (;;) {
      const r = await con.read(buf); if (r === null) break;
      n += r; if (n > MAX) throw new Error("página grande demais"); partes.push(buf.slice(0, r));
    }
    if (signal.aborted) throw new Error("Sefaz demorou");
    return lerResposta(junta(partes));
  } finally { signal.removeEventListener("abort", fecha); fecha(); }
}
async function viaFetch(u: URL, signal: AbortSignal): Promise<Resp> {
  const r = await fetch(u, { redirect: "manual", signal, headers: { Accept: "text/html", "Accept-Language": "pt-BR" } });
  const loc = r.headers.get("location"), type = r.headers.get("content-type") || "";
  if (r.status >= 300 && r.status < 400) { await r.body?.cancel(); return { status: r.status, location: loc, type, body: new Uint8Array() }; }
  const body = new Uint8Array(await r.arrayBuffer()); if (body.length > MAX) throw new Error("página grande demais");
  return { status: r.status, location: loc, type, body };
}
const JEITOS: [string, (u: URL, s: AbortSignal) => Promise<Resp>][] = [["tls", tls], ["fetch", viaFetch]];
// cada redirecionamento é conferido ANTES de seguir: um site gov.br que mandasse para fora não leva o servidor junto
async function pagina(u: URL, pedir: (u: URL, s: AbortSignal) => Promise<Resp>, signal: AbortSignal) {
  let at: URL | null = u, r: Resp | null = null;
  for (let hop = 0; hop <= 5; hop++) {
    r = await pedir(at, signal);
    if (r.status < 300 || r.status >= 400) break;
    if (!r.location || hop === 5) throw new Error("Sefaz: redirecionamentos demais");
    at = okUrl(new URL(r.location, at).href);
    if (!at) throw new Error("redirecionou para fora do gov.br");
  }
  if (!r || r.status < 200 || r.status >= 300) throw new Error("Sefaz " + r?.status);
  const cs = r.type.match(/charset=([\w-]+)/i)?.[1] || "utf-8";
  try { return new TextDecoder(cs).decode(r.body); } catch { return new TextDecoder().decode(r.body); }
}
// a página: tenta cada jeito de pedir (8 s cada) até um que traga a página e não seja o bloqueio
async function page(u: URL) {
  let html = "", erro: unknown = null;
  for (const [nome, pedir] of JEITOS) {
    // a corrida com o relógio garante a volta mesmo se o jeito travar sem respeitar o sinal
    const signal = AbortSignal.timeout(8000);
    const tempo = new Promise<never>((_, fail) => signal.addEventListener("abort", () => fail(new Error("Sefaz demorou")), { once: true }));
    tempo.catch(() => {}); // depois de uma resposta a tempo, o relógio vencido não vira erro solto
    try { html = await Promise.race([pagina(u, pedir, signal), tempo]); erro = null; }
    catch (e) { erro = e; console.warn("nfce: falhou", nome, u.hostname, String(e)); continue; }
    if (!barrado(html)) return html;
    console.warn("nfce: a Sefaz barrou", u.hostname, nome);
  }
  if (erro && !html) throw erro;
  return html;
}

// alerta para a equipe quando a leitura quebra pelo lado da Sefaz (bloqueio, página que mudou de formato, site fora do ar ou a
// própria função caindo): vira um "Problema" no painel (admin.html › Sugestões), que já avisa os administradores pelo sino.
// No máximo um a cada 6 horas, para um dia ruim da Sefaz não virar enxurrada. Nota não encontrada ou QR inválido não alertam.
const ALERTA = "Alerta automático: a leitura da nota fiscal falhou";
async function alertar(motivo: string, host: string, versao: string | null) {
  try {
    const adm = createClient(URL_, SERVICE, { auth: { persistSession: false } });
    const desde = new Date(Date.now() - 6 * 36e5).toISOString();
    const { count } = await adm.from("feedback").select("id", { count: "exact", head: true }).like("message", ALERTA + "%").gte("created_at", desde);
    if ((count ?? 0) > 0) return;
    const quais: Record<string, string> = { barrado: "o site bloqueou o servidor (Request Rejected)", formato: "a página veio, mas sem os itens no formato conhecido (o portal mudou?)", fora: "o site não respondeu ou a função falhou ao pedir a página" };
    await adm.from("feedback").insert({ kind: "problema", user_id: null, app_version: versao?.slice(0, 20) || null,
      message: `${ALERTA} (${host}): ${quais[motivo] || motivo}. A página que não leu fica na tabela nfce_falhas (30 dias); veja também os registros da função nfce e o teste tests/nfce.js com as notas salvas em tests/notas/.` });
  } catch (e) { console.error("nfce: alerta", e); }
}

// a página que não leu fica guardada para a equipe ensinar o leitor (tabela nfce_falhas, v161; só o servidor vê). Antes de gravar
// saem CPF, CNPJ, chave e qualquer número longo (semDados, em ler.mjs), e o que tem mais de 30 dias é apagado.
async function guardarFalha(host: string, motivo: string, html: string, versao: string | null) {
  try {
    const adm = createClient(URL_, SERVICE, { auth: { persistSession: false } });
    await adm.from("nfce_falhas").delete().lt("created_at", new Date(Date.now() - 30 * 864e5).toISOString());
    const { error } = await adm.from("nfce_falhas").insert({ host, motivo, app_version: versao?.slice(0, 20) || null, html: semDados(html) });
    if (error) console.error("nfce: guardar a página", error.message);
  } catch (e) { console.error("nfce: guardar a página", e); }
}

// resumo que não volta ao original: com o segredo do servidor, nem quem lê o banco liga a linha a uma casa
async function resumo(s: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(SERVICE), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
}
// a parte "p" do QR (chave|versão|ambiente|…); os QRs antigos trazem chNFe e tpAmb separados
const qrP = (u: URL) => u.searchParams.get("p") || (u.searchParams.get("chNFe") ? `${u.searchParams.get("chNFe")}|2|${u.searchParams.get("tpAmb") || ""}` : "");

// v182 (F-022, DEC-M-002): só compartilha com o "sim" da pessoa (share_prices = true). Ainda sem resposta (null), o app pergunta na
// confirmação da nota; o "Compartilhar e registrar" grava o sim pela fila e chama esta função de novo com compartilhar: true, para esta nota.
async function compartilhar(sb: ReturnType<typeof createClient>, uid: string, url: URL, nota: ReturnType<typeof lerNota>, html: string, sim: boolean) {
  const p = qrP(url), key = (p.match(/\d{44}/) || [])[0]; if (!key) return;
  const hoje = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10); // dia em Brasília
  const r = precosDaNota(nota, p, cidadeDe(html, ufDaChave(key)), hoje); if (!r) return;
  const adm = createClient(URL_, SERVICE, { auth: { persistSession: false } });
  // a preferência só se grava pela fila do app (set_share_prices); aqui só se lê. Com o "sim" desta nota, vale também enquanto o sim
  // ainda não chegou (nulo); um "não" gravado depois (Ajustes) sempre ganha, e uma leitura atrasada não religa nada.
  const { data: st } = await adm.from("user_state").select("share_prices").eq("user_id", uid).maybeSingle();
  if (!(st?.share_prices === true || (sim && st?.share_prices == null))) return;
  const { data: casa } = await sb.rpc("my_household"); if (!casa) return;
  const casa_hash = await resumo(`casa|${casa}`), nota_hash = await resumo(`nota|${r.key}`);
  const { count } = await adm.from("precos_nota").select("nota_hash", { count: "exact", head: true })
    .eq("casa_hash", casa_hash).eq("semana", r.rows[0].semana).eq("item", 0).neq("nota_hash", nota_hash);
  if ((count ?? 0) >= NOTAS_POR_SEMANA) return;
  const { error } = await adm.from("precos_nota").upsert(r.rows.map(x => ({ ...x, nota_hash, casa_hash })), { onConflict: "nota_hash,item", ignoreDuplicates: true });
  if (error) console.error("precos_nota", error.message);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "método inválido" }, 405);
  try {
    const sb = createClient(URL_, ANON, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false } });
    const { data: u } = await sb.auth.getUser();
    if (!u?.user) return json({ error: "não autenticado" }, 401);
    const body = await req.json().catch(() => ({}));
    const url = okUrl(String(body.url ?? "").slice(0, 600));
    const key = url && (decodeURIComponent(url.search).match(/\d{44}/) || [])[0];
    if (!url || !key || key.slice(20, 22) !== "65") return json({ error: "esse link não é de uma nota fiscal do consumidor" }, 400);
    let html: string;
    try { html = await page(url); }
    catch (e) { console.error("nfce: sem página", url.hostname, String(e)); await alertar("fora", url.hostname, body.v); return json({ error: "o site da Sefaz não respondeu", motivo: "fora" }, 502); }
    let nota = lerNota(html);
    // alguns estados mostram a nota num quadro de outro endereço do gov.br, ou numa página curta que só leva até ela (RJ): segue até 2 vezes
    for (let at = url, passo = 0; !nota.items.length && passo < 2; passo++) {
      const src = proximoEndereco(html); let next: URL | null = null;
      try { next = src ? okUrl(new URL(src, at).href) : null; } catch { next = null; }
      if (!next || next.href === at.href) break;
      try { html = await page(next); nota = lerNota(html); at = next; } catch (e) { console.warn("nfce: próximo endereço", next.hostname, String(e)); break; }
    }
    if (!nota.items.length) { // o motivo vai para o app: o aviso da própria Sefaz (QR inválido, nota não encontrada) ou o bloqueio
      const motivo = barrado(html) ? "barrado" : erroSefaz(html) || "formato";
      // o começo da página (sem números, que podem ser da nota) para entender um portal novo pelos registros
      console.warn("nfce: sem itens", url.hostname, motivo, html.length, html.replace(/\d/g, "#").replace(/\s+/g, " ").slice(0, 700));
      if (motivo === "formato") await guardarFalha(url.hostname, motivo, html, body.v);
      if (motivo === "barrado" || motivo === "formato") await alertar(motivo, url.hostname, body.v);
      return json({ error: "não deu para ler os itens desta nota", motivo }, 422);
    }
    try { await compartilhar(sb, u.user.id, url, nota, html, body.compartilhar === true); } catch (e) { console.error("precos_nota", e); } // a compra não espera nem falha por isso
    return json({ nota });
  } catch (e) {
    console.error(e);
    return json({ error: "o site da Sefaz não respondeu", motivo: "fora" }, 502);
  }
});
