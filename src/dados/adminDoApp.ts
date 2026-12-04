/* É admin do app? (app_admins no banco, is_app_admin): mostra o Painel do admin no Seu perfil. Saiu de dados/beneficios.ts quando os
   benefícios das moedas saíram na limpeza do layout novo (Gus 04/12/2026). */
import { useEffect, useState } from 'react';

import { useSessao } from './sessao';
import { solto } from './supabase';

export function useAdminDoApp(): boolean {
  const { sessao } = useSessao();
  const [admin, setAdmin] = useState(false);
  const uid = sessao?.user?.id;
  useEffect(() => {
    let vivo = true;
    if (!uid) return setAdmin(false);
    Promise.resolve(solto.rpc('is_app_admin')).then(
      r => vivo && setAdmin(r.data === true),
      () => null,
    );
    return () => {
      vivo = false;
    };
  }, [uid]);
  return admin;
}
