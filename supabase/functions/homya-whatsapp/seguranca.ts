// Mya no WhatsApp (piloto) — código de conexão, impressões (hash) e o cofre do token delegado. Puro: roda no Jest.
// - O código de conexão é aleatório (8 letras sem as que confundem, ~40 bits), vale 10 minutos, uma vez só, e o banco guarda só o HMAC.
// - Quem manda a mensagem vira uma chave HMAC: "b:" + BSUID quando a Meta manda, "t:" + telefone quando não. Nunca se junta uma
//   chave com outra por suposição: o BSUID só entra num vínculo de telefone quando os dois chegam JUNTOS na mesma mensagem da Meta.
// - O cofre cifra (AES-GCM 256) o token de renovação delegado e o endereço de resposta; a chave vem do segredo HOMYA_WA_COFRE.
// @ts-ignore o Deno exige a extensão .ts; o Jest aceita
import { hex, hmacSha256 } from './meta.ts';

const ALFABETO = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // sem 0/O, 1/I/L
export const VALIDADE_DESAFIO_MS = 10 * 60_000;

export function gerarCodigo(aleatorio: (n: number) => Uint8Array = n => crypto.getRandomValues(new Uint8Array(n))): string {
  const out: string[] = [];
  while (out.length < 8) {
    for (const b of aleatorio(16)) {
      if (b >= 248) continue; // 248 = 31 * 8: sem viés de módulo
      out.push(ALFABETO[b % ALFABETO.length]);
      if (out.length === 8) break;
    }
  }
  return `${out.slice(0, 4).join('')}-${out.slice(4).join('')}`;
}

/** O código dentro do texto que a pessoa mandou (o wa.me já preenche "Conectar ao Homya: XXXX-XXXX"). */
export function acharCodigo(texto: string | null): string | null {
  if (!texto) return null;
  const m = texto.toUpperCase().match(/(?:^|[^A-Z0-9])([2-9A-HJKMNP-Z]{4})-?([2-9A-HJKMNP-Z]{4})(?![A-Z0-9])/);
  return m ? `${m[1]}-${m[2]}` : null;
}

export const textoDoConvite = (codigo: string) => `Conectar ao Homya: ${codigo}`;
export function linkWaMe(numeroDoHomya: string, codigo: string): string {
  const n = numeroDoHomya.replace(/\D/g, '');
  return `https://wa.me/${n}?text=${encodeURIComponent(textoDoConvite(codigo))}`;
}

/** Impressão com pimenta (segredo HOMYA_WA_PIMENTA): o banco nunca vê o código, o BSUID, o telefone nem o id da mensagem. */
export async function impressao(pimenta: string, tipo: 'cod' | 'b' | 't' | 'msg', valor: string): Promise<string> {
  if (!pimenta) throw new Error('sem pimenta');
  return hex(await hmacSha256(pimenta, `${tipo}:${valor}`));
}

export type Chaves = { b: string | null; t: string | null };
export async function chavesDe(pimenta: string, de: { bsuid: string | null; telefone: string | null }): Promise<Chaves> {
  return {
    b: de.bsuid ? await impressao(pimenta, 'b', de.bsuid) : null,
    t: de.telefone ? await impressao(pimenta, 't', de.telefone) : null,
  };
}
/** A chave da fila (uma conversa por vez por remetente): o BSUID quando tem, senão o telefone. */
export const chaveDaFila = (k: Chaves) => k.b ?? k.t ?? '';

/** O rótulo que o app mostra para a pessoa conferir antes de confirmar: o nome do perfil e o final do telefone, quando houver. */
export function rotuloDoRemetente(de: { telefone: string | null; nome: string | null }): string {
  const nome = (de.nome ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40);
  const fim = de.telefone ? `final ${de.telefone.slice(-2)}` : 'sem número visível';
  return nome ? `${nome} · ${fim}` : `WhatsApp ${fim}`;
}

/* ---------- PKCE (o código do OAuth da autorização delegada) ---------- */
const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function gerarVerificador(): string { return b64url(crypto.getRandomValues(new Uint8Array(32))); }
export async function desafioPkce(verificador: string): Promise<string> {
  return b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verificador))));
}

/* ---------- cofre ---------- */
const deB64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const paraB64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));

export type Cofre = { cifrar(t: string): Promise<string>; decifrar(t: string): Promise<string | null> };
/** chaveB64: 32 bytes em base64 (HOMYA_WA_COFRE). O texto cifrado leva a versão para trocar a chave sem perder os vínculos. */
export async function abrirCofre(chaveB64: string): Promise<Cofre> {
  const bruta = deB64(chaveB64);
  if (bruta.length !== 32) throw new Error('cofre: a chave precisa de 32 bytes');
  const k = await crypto.subtle.importKey('raw', bruta, 'AES-GCM', false, ['encrypt', 'decrypt']);
  return {
    async cifrar(t) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(t)));
      return `v1.${paraB64(iv)}.${paraB64(ct)}`;
    },
    async decifrar(t) {
      const [v, iv, ct] = t.split('.');
      if (v !== 'v1' || !iv || !ct) return null;
      try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(iv) }, k, deB64(ct))); } catch { return null; }
    },
  };
}
