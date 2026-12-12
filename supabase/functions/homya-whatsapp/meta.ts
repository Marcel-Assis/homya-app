// Mya no WhatsApp (piloto, 12/12/2026) — o lado da Meta: conferir a assinatura, ler o webhook e montar as mensagens de saída.
// Puro (sem Deno, sem rede): roda no Jest com a Meta simulada. Documentação conferida em 12/12/2026:
//  - verificação GET com hub.mode=subscribe, hub.verify_token e hub.challenge (ecoar o challenge com 200);
//  - POST assinado em X-Hub-Signature-256 = "sha256=" + HMAC-SHA256(app secret, bytes ORIGINAIS do corpo);
//  - lotes de até 1000 mudanças, reenvio por até 7 dias (por isso a deduplicação pelo id da mensagem);
//  - BSUID (id do usuário por empresa, desde abr/2026): contacts[].user_id e messages[].from_user_id; o telefone (from, wa_id)
//    pode faltar quando a pessoa usa nome de usuário; envio para BSUID pelo campo "recipient" (desde jul/2026), telefone por "to".
// Regra: nada daqui escreve texto, telefone ou BSUID em log.

export type Json = Record<string, unknown>;

/** Comparação em tempo constante (não para no primeiro byte diferente). */
export function iguaisEmTempoConstante(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false; // o tamanho não é segredo (o HMAC tem sempre 32 bytes)
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a[i] ^ b[i];
  return dif === 0;
}

const cod = new TextEncoder();
export const hex = (b: ArrayBuffer | Uint8Array) => Array.from(b instanceof Uint8Array ? b : new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
function deHex(h: string): Uint8Array | null {
  if (!/^[0-9a-f]*$/i.test(h) || h.length % 2) return null;
  const out = new Uint8Array(h.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export async function hmacSha256(chave: string, dados: Uint8Array | string): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey('raw', cod.encode(chave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, (typeof dados === 'string' ? cod.encode(dados) : dados) as BufferSource));
}

/** X-Hub-Signature-256 sobre os bytes como chegaram (nunca sobre o JSON reescrito). */
export async function assinaturaValida(bytes: Uint8Array, cabecalho: string | null, segredoDoApp: string): Promise<boolean> {
  if (!segredoDoApp || !cabecalho || !cabecalho.startsWith('sha256=')) return false;
  const recebida = deHex(cabecalho.slice(7).trim());
  if (!recebida || recebida.length !== 32) return false;
  return iguaisEmTempoConstante(await hmacSha256(segredoDoApp, bytes), recebida);
}

/** A verificação do webhook (GET). Devolve o status e o corpo; o challenge só volta com o token certo. */
export function verificacao(params: URLSearchParams, tokenEsperado: string): { status: number; corpo: string } {
  const modo = params.get('hub.mode'), token = params.get('hub.verify_token') ?? '', desafio = params.get('hub.challenge') ?? '';
  if (!tokenEsperado || modo !== 'subscribe' || !desafio || desafio.length > 200) return { status: 403, corpo: 'recusado' };
  return iguaisEmTempoConstante(cod.encode(token), cod.encode(tokenEsperado)) ? { status: 200, corpo: desafio } : { status: 403, corpo: 'recusado' };
}

/* ---------- entrada ---------- */

export type Remetente = { bsuid: string | null; telefone: string | null; nome: string | null };
export type Mensagem = {
  tipo: 'mensagem';
  wamid: string;
  quando: number; // segundos (timestamp da Meta)
  de: Remetente;
  grupo: boolean;
  texto: string | null;
  botao: string | null; // o id do botão tocado (interactive.button_reply.id ou button.payload)
  outro: string | null; // tipo que o piloto não trata (imagem, áudio, local...)
};
export type Status = { tipo: 'status'; wamid: string; estado: string; erro: number | null };
export type Lido = { mensagens: Mensagem[]; status: Status[]; ignorados: number };

const str = (v: unknown, max = 4096): string | null => (typeof v === 'string' && v.length > 0 ? v.slice(0, max) : null);
const BSUID = /^[A-Z]{2}(\.ENT)?\.\d{6,40}$/;
const TELEFONE = /^\d{8,15}$/;

/**
 * Lê o lote da Meta. Só aceita o que vem da conta (WABA) e do número do Homya configurados: o resto conta como ignorado.
 * Mensagens e status saem separados; status nunca vira conversa.
 */
export function lerWebhook(corpo: unknown, cfg: { waba: string; numeroId: string }): Lido {
  const out: Lido = { mensagens: [], status: [], ignorados: 0 };
  const c = corpo as Json | null;
  if (!c || c.object !== 'whatsapp_business_account' || !Array.isArray(c.entry)) return out;
  for (const e of c.entry as Json[]) {
    if (!e || String(e.id ?? '') !== cfg.waba || !Array.isArray(e.changes)) { out.ignorados++; continue; }
    for (const ch of e.changes as Json[]) {
      const v = (ch?.value ?? null) as Json | null;
      if (!v || ch.field !== 'messages') { out.ignorados++; continue; }
      const meta = (v.metadata ?? {}) as Json;
      if (String(meta.phone_number_id ?? '') !== cfg.numeroId) { out.ignorados++; continue; }
      const contatos = Array.isArray(v.contacts) ? (v.contacts as Json[]) : [];
      for (const s of Array.isArray(v.statuses) ? (v.statuses as Json[]) : []) {
        const id = str(s?.id, 200);
        if (!id) { out.ignorados++; continue; }
        const erros = Array.isArray(s.errors) ? (s.errors as Json[]) : [];
        out.status.push({ tipo: 'status', wamid: id, estado: str(s.status, 20) ?? '?', erro: typeof erros[0]?.code === 'number' ? (erros[0].code as number) : null });
      }
      for (const m of Array.isArray(v.messages) ? (v.messages as Json[]) : []) {
        const id = str(m?.id, 200);
        if (!id) { out.ignorados++; continue; }
        const tel = str(m.from, 20);
        const bsuidMsg = str(m.from_user_id, 60);
        // o contato do mesmo remetente (pelo BSUID ou pelo telefone), para o nome e o BSUID quando a mensagem não traz
        const ct = contatos.find(x => (bsuidMsg && x.user_id === bsuidMsg) || (tel && x.wa_id === tel)) ?? (contatos.length === 1 ? contatos[0] : undefined);
        const bsuid = bsuidMsg ?? str(ct?.user_id, 60);
        const telefone = tel ?? str(ct?.wa_id, 20);
        const de: Remetente = {
          bsuid: bsuid && BSUID.test(bsuid) ? bsuid : null,
          telefone: telefone && TELEFONE.test(telefone) ? telefone : null,
          nome: str((ct?.profile as Json | undefined)?.name, 60),
        };
        if (!de.bsuid && !de.telefone) { out.ignorados++; continue; }
        const tipo = str(m.type, 30) ?? '';
        const inter = (m.interactive ?? {}) as Json;
        const botao = tipo === 'interactive'
          ? str((inter.button_reply as Json | undefined)?.id, 256) ?? str((inter.list_reply as Json | undefined)?.id, 256)
          : tipo === 'button' ? str((m.button as Json | undefined)?.payload, 256) : null;
        const texto = tipo === 'text' ? str((m.text as Json | undefined)?.body, 4096) : null;
        out.mensagens.push({
          tipo: 'mensagem', wamid: id, quando: Number(m.timestamp) || 0, de, grupo: !!m.group_id,
          texto, botao, outro: texto || botao ? null : tipo || 'desconhecido',
        });
      }
    }
  }
  return out;
}

/* ---------- saída ---------- */

/** Para quem responder: o telefone quando a Meta mandou (vale sempre), senão o BSUID (campo recipient). */
export type Destino = { bsuid: string | null; telefone: string | null };
export const LIMITE_TEXTO = 4096, LIMITE_CORPO_BOTOES = 1024, LIMITE_TITULO_BOTAO = 20, MAX_BOTOES = 3;
export type Botao = { id: string; titulo: string };

const para = (d: Destino) => (d.telefone ? { to: d.telefone } : d.bsuid ? { recipient: d.bsuid } : null);

/** O WhatsApp só tem *negrito* e _itálico_: tira o ** do Markdown, títulos e tabelas. */
export function paraWhatsApp(t: string): string {
  return t
    .replace(/\*\*(.+?)\*\*/g, '*$1*')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*\|.*\|\s*$/gm, l => l.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim())
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function mensagemDeTexto(d: Destino, texto: string): Json | null {
  const p = para(d);
  if (!p) return null;
  return { messaging_product: 'whatsapp', recipient_type: 'individual', ...p, type: 'text', text: { preview_url: false, body: paraWhatsApp(texto).slice(0, LIMITE_TEXTO) } };
}

export function mensagemComBotoes(d: Destino, texto: string, botoes: Botao[]): Json | null {
  const p = para(d);
  if (!p || !botoes.length) return null;
  return {
    messaging_product: 'whatsapp', recipient_type: 'individual', ...p, type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: paraWhatsApp(texto).slice(0, LIMITE_CORPO_BOTOES) },
      action: { buttons: botoes.slice(0, MAX_BOTOES).map(b => ({ type: 'reply', reply: { id: b.id.slice(0, 256), title: b.titulo.slice(0, LIMITE_TITULO_BOTAO) } })) },
    },
  };
}

/** A lista da Meta (até 10 linhas, título até 24 letras): para escolher entre mais de 3 casas. */
export function mensagemComLista(d: Destino, texto: string, botao: string, linhas: Botao[]): Json | null {
  const p = para(d);
  if (!p || !linhas.length) return null;
  return {
    messaging_product: 'whatsapp', recipient_type: 'individual', ...p, type: 'interactive',
    interactive: { type: 'list', body: { text: paraWhatsApp(texto).slice(0, LIMITE_CORPO_BOTOES) }, action: { button: botao.slice(0, 20), sections: [{ title: 'Escolha', rows: linhas.slice(0, 10).map(l => ({ id: l.id.slice(0, 200), title: l.titulo.slice(0, 24) })) }] } },
  };
}

/** A janela de atendimento: só se responde até 24 h depois da última mensagem da pessoa (o piloto não manda modelo nem mensagem proativa). */
export const JANELA_SEGUNDOS = 24 * 3600;
export const dentroDaJanela = (ultimaDaPessoa: number, agoraSeg: number) => ultimaDaPessoa > 0 && agoraSeg - ultimaDaPessoa < JANELA_SEGUNDOS - 60;
