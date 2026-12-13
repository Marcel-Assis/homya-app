// A carteirinha de vacina do pet por foto (Plus, Gus 13/12/2026, DEC-M-137). O app manda a foto já diminuída (1.280 px, JPEG em base64)
// e a espécie; a Mya só lê as vacinas e devolve em JSON (nome, a última dose e a próxima, quando a carteirinha diz). Sem ferramentas e sem
// gravar nada: o app mostra para a pessoa conferir e só ela cria os lembretes. A foto não fica guardada. 1 pedido da cota (rota /chat com
// { carteirinha }, em index.ts).
type Json = Record<string, unknown>;

export const MAX_FOTO = 2_000_000; // caracteres do base64 (~1,5 MB): a de 1.280 px em JPEG 0,75 fica em ~300 KB
export const MAX_SAIDA_CARTEIRINHA = 1500;
const ESPECIES = new Set(["cao", "gato", "passaro", "peixe", "roedor", "outro"]);
const NOME_ESPECIE: Record<string, string> = { cao: "cão", gato: "gato", passaro: "pássaro", peixe: "peixe", roedor: "roedor", outro: "pet" };

export const sistemaDaCarteirinha = (especie: string, hoje: string) => `Você lê a foto da carteirinha de vacinação de um ${NOME_ESPECIE[especie] ?? "pet"} no Brasil.
Hoje é ${hoje}. Devolva SÓ um JSON {"vacinas": [{"nome": "...", "ultima": "AAAA-MM-DD", "proxima": "AAAA-MM-DD"}]}.
Regras:
- Uma linha por vacina diferente (V8, V10, antirrábica, gripe, giárdia, leishmaniose, V3, V4, V5, FeLV…), com a dose MAIS RECENTE em "ultima".
- "proxima" só se a carteirinha escreve a data da próxima dose (o "revacinar em"); se não escreve, null. Nunca invente data.
- Datas da carteirinha costumam vir como DD/MM/AA ou DD/MM/AAAA: converta para AAAA-MM-DD. Data ilegível = null.
- Vermífugo e antipulgas também valem, se estiverem na foto (nome "Vermífugo" ou "Antipulgas").
- Nome curto como as pessoas falam ("V10", "Antirrábica"), sem marca de laboratório nem lote.
- Se a foto não é uma carteirinha de vacina, devolva {"vacinas": []}. Sem texto fora do JSON.`;

/** o pedido do app: a foto em base64 (JPEG, PNG ou WEBP) e a espécie; outra coisa = null */
export function lerPedidoDaCarteirinha(v: unknown): { foto: string; tipo: "image/jpeg" | "image/png" | "image/webp"; especie: string } | null {
  const o = v as Json | null;
  if (!o || typeof o !== "object" || typeof o.foto !== "string") return null;
  const foto = o.foto.replace(/^data:image\/\w+;base64,/, "");
  if (foto.length < 100 || foto.length > MAX_FOTO || !/^[A-Za-z0-9+/]+={0,2}$/.test(foto)) return null;
  const tipo = foto.startsWith("/9j/") ? "image/jpeg" : foto.startsWith("iVBOR") ? "image/png" : foto.startsWith("UklGR") ? "image/webp" : null;
  if (!tipo) return null;
  return { foto, tipo, especie: typeof o.especie === "string" && ESPECIES.has(o.especie) ? o.especie : "outro" };
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const dataBoa = (v: unknown, ate?: string) => (typeof v === "string" && DATA.test(v) && !Number.isNaN(Date.parse(`${v}T12:00:00Z`)) && v >= "2000-01-01" && (!ate || v <= ate) ? v : null);

/** as vacinas da resposta da IA: o primeiro objeto JSON do texto; a última dose não pode ser depois de hoje; até 12; nada útil = [] */
export function lerVacinasDaResposta(texto: string, hoje: string): { nome: string; ultima: string | null; proxima: string | null }[] {
  const ini = texto.indexOf("{"), fim = texto.lastIndexOf("}");
  if (ini < 0 || fim <= ini) return [];
  let o: Json;
  try { o = JSON.parse(texto.slice(ini, fim + 1)); } catch { return []; }
  const lista = Array.isArray(o.vacinas) ? o.vacinas : [];
  const vistos = new Set<string>();
  const saida: { nome: string; ultima: string | null; proxima: string | null }[] = [];
  for (const x of lista as Json[]) {
    if (!x || typeof x.nome !== "string") continue;
    const nome = x.nome.replace(/\s+/g, " ").trim().slice(0, 50);
    const k = nome.toLowerCase();
    if (!nome || vistos.has(k)) continue;
    vistos.add(k);
    saida.push({ nome, ultima: dataBoa(x.ultima, hoje), proxima: dataBoa(x.proxima) });
    if (saida.length >= 12) break;
  }
  return saida;
}
