/* O perfil de outro morador (SHEETS.member do PWA): mudar o nível de acesso, que só um responsável faz. A tela muda na hora e a
   gravação vai pela fila (set_member_access); se o banco recusar, a próxima leitura traz o que vale. */
import { useCallback } from 'react';

import { useDados } from './dados';
import { chamarFuncao } from './fila';

export function useMudarAcesso() {
  const { casaId, mudar } = useDados();
  return useCallback(
    (uid: string, papel: 'admin' | 'dependent', perms: Record<string, boolean>) => {
      const p = papel === 'admin' ? {} : perms;
      mudar(d => ({ ...d, membros: d.membros.map(m => (m.user_id === uid ? { ...m, role: papel, perms: p } : m)) }));
      chamarFuncao('set_member_access', { p_user_id: uid, p_role: papel, p_perms: p }, casaId);
    },
    [casaId, mudar],
  );
}
