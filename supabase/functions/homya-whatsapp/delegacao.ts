// Mya no WhatsApp (piloto) — a autorização delegada: em vez da service_role, o webhook age com um token do OAuth 2.1 do próprio
// Supabase Auth, emitido para o cliente "Homya no WhatsApp" depois que a pessoa toca em Permitir na tela de permissão do app
// (/oauth/consent, a mesma do conector da IA). Por quê (decisão de segurança em docs/product/mya-whatsapp.md):
//  - o RLS de sempre vale (o token é da pessoa, com client_id no token);
//  - a pessoa revoga quando quiser: no app (Conectar a sua IA lista o acesso; Sua Mya › WhatsApp › Desconectar) ou mandando
//    "desconectar" no WhatsApp; o Auth apaga os tokens desse cliente na hora;
//  - a sessão pessoal do app nunca sai do aparelho; o servidor guarda só o token de renovação desse cliente, cifrado (cofre),
//    trocado a cada uso e apagado ao desconectar ou com 30 dias sem uso.
// Endpoints conferidos em 12/12/2026: /auth/v1/oauth/authorize e /auth/v1/oauth/token (refresh_token pode girar: guardar o novo).
// @ts-ignore o Deno exige a extensão .ts; o Jest aceita
import { desafioPkce } from './seguranca.ts';

export type Tokens = { acesso: string; refresh: string };
export type FalhaDelegacao = { erro: 'revogado' | 'falha' };

export interface Delegacao {
  /** O endereço da tela de permissão (PKCE S256; state = o id do desafio). */
  enderecoDePermissao(o: { state: string; verificador: string }): Promise<string>;
  trocarCodigo(code: string, verificador: string): Promise<Tokens | null>;
  renovar(refresh: string): Promise<Tokens | FalhaDelegacao>;
  /** Melhor esforço: pede ao Auth para apagar o acesso deste cliente (o servidor apaga o token de qualquer jeito). */
  revogar(acesso: string): Promise<void>;
}

export type CfgDelegacao = { url: string; anon: string; clienteId: string; clienteSegredo: string; retorno: string; buscar?: typeof fetch };

export function delegacaoOAuth(cfg: CfgDelegacao): Delegacao {
  const buscar = cfg.buscar ?? fetch;
  const token = async (campos: Record<string, string>): Promise<Response> =>
    buscar(`${cfg.url}/auth/v1/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', apikey: cfg.anon },
      body: new URLSearchParams({ ...campos, client_id: cfg.clienteId, client_secret: cfg.clienteSegredo }).toString(), // client_secret_post
    });
  const lerTokens = async (r: Response): Promise<Tokens | null> => {
    const j = await r.json().catch(() => null) as { access_token?: unknown; refresh_token?: unknown } | null;
    return j && typeof j.access_token === 'string' && typeof j.refresh_token === 'string' ? { acesso: j.access_token, refresh: j.refresh_token } : null;
  };
  return {
    async enderecoDePermissao(o) {
      const q = new URLSearchParams({
        response_type: 'code', client_id: cfg.clienteId, redirect_uri: cfg.retorno, state: o.state, scope: 'openid',
        code_challenge: await desafioPkce(o.verificador), code_challenge_method: 'S256',
      });
      return `${cfg.url}/auth/v1/oauth/authorize?${q}`;
    },
    async trocarCodigo(code, verificador) {
      try {
        const r = await token({ grant_type: 'authorization_code', code, redirect_uri: cfg.retorno, code_verifier: verificador });
        return r.ok ? await lerTokens(r) : null;
      } catch { return null; }
    },
    async renovar(refresh) {
      try {
        const r = await token({ grant_type: 'refresh_token', refresh_token: refresh });
        if (r.status === 400 || r.status === 401) return { erro: 'revogado' }; // invalid_grant: a pessoa revogou ou o token venceu
        if (!r.ok) return { erro: 'falha' };
        return (await lerTokens(r)) ?? { erro: 'falha' };
      } catch { return { erro: 'falha' }; }
    },
    async revogar(acesso) {
      try {
        await buscar(`${cfg.url}/auth/v1/user/oauth/grants?client_id=${encodeURIComponent(cfg.clienteId)}`, {
          method: 'DELETE', headers: { apikey: cfg.anon, Authorization: `Bearer ${acesso}` },
        });
      } catch { /* melhor esforço */ }
    },
  };
}
