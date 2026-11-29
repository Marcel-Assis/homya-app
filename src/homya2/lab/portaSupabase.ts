import type { Session } from '@supabase/supabase-js';
import { configurado, supabase } from '../../dados/supabase';
import { consultarAutorizacaoLab } from './autorizacao';

/** Único adaptador para a consulta de Auth. O core não importa o cliente legado. */
export function verificarSessaoLab(sessao: Session | null) {
  const credencial = configurado && sessao ? {
    conta: sessao.user.id, token: sessao.access_token,
    expiraEm: (sessao.expires_at ?? 0) * 1000,
  } : null;
  return consultarAutorizacaoLab(credencial, token => supabase.auth.getUser(token));
}
