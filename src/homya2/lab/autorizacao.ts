import type { AutorizacaoLab } from '../core/acesso';

export const VALIDADE_LAB_MS = 30_000;
export const PRAZO_VERIFICACAO_LAB_MS = 8_000;
export type ConsultaUsuarioLab = (token: string) => Promise<{ data: { user: { id: string; app_metadata?: Record<string, unknown> } | null }; error: unknown }>;
export type CredencialLab = { conta: string; token: string; expiraEm: number };

/** Consulta autenticada injetável; não usar dados locais, email ou user_metadata como autorização. */
export async function consultarAutorizacaoLab(credencial: CredencialLab | null, consultarUsuario: ConsultaUsuarioLab, agora = Date.now): Promise<AutorizacaoLab | null> {
  const inicio = agora();
  if (!credencial?.conta || !credencial.token || !Number.isFinite(inicio) || !Number.isFinite(credencial.expiraEm) || credencial.expiraEm <= inicio) return null;
  const { conta, token, expiraEm } = credencial;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const prazo = new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), PRAZO_VERIFICACAO_LAB_MS); });
    const resposta = await Promise.race([consultarUsuario(token), prazo]);
    const fim = agora();
    const usuario = resposta?.data?.user;
    if (!resposta || resposta.error || !usuario || usuario.id !== conta ||
        usuario.app_metadata?.homya_lab !== true || !Number.isFinite(fim) ||
        fim < inicio || fim - inicio >= PRAZO_VERIFICACAO_LAB_MS || fim >= expiraEm) return null;
    return { conta, permitido: true, expiraEm: Math.min(expiraEm, fim + VALIDADE_LAB_MS) };
  } catch {
    return null;
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
