/* As chaves do admin de teste, guardadas no aparelho e lidas por todas as telas ao mesmo tempo. */
import { useEffect, useSyncExternalStore } from 'react';

import { useAdminDoApp } from './adminDoApp';
import { gravar, ler } from '@/lib/guardado';

/* quem vê as chaves: o admin do app (app_admins no banco, is_app_admin). Antes ia por um e-mail escrito aqui, e o repositório é
   público: nenhum e-mail de pessoa fica no código (pente fino de segurança, 13/12/2026). O banco decide o que a chave libera
   (private.libera_enfeites). */

function chaveDoAdmin(nome: string) {
  let valor = false,
    lido = false;
  const ouvintes = new Set<() => void>();
  const avisar = () => ouvintes.forEach(f => f());
  const lerUmaVez = () => {
    if (lido) return;
    lido = true;
    ler<boolean>(nome, false).then(v => ((valor = v), avisar()));
  };
  const agora = () => valor;
  function useChave(): { admin: boolean; ligado: boolean; mudar: (v: boolean) => void } {
    const admin = useAdminDoApp();
    useEffect(lerUmaVez, []);
    const ligado = useSyncExternalStore(
      f => (ouvintes.add(f), () => ouvintes.delete(f)),
      () => valor,
    );
    return { admin, ligado: admin && ligado, mudar: v => (gravar(nome, (valor = v)), avisar()) };
  }
  return { agora, useChave };
}

/* liberar tudo (Gus, 01/11): o admin usa todas as bordas, títulos e enfeites da casa, para testar e mostrar; o banco deixa
   (private.libera_enfeites, v167) */
export const useLiberarTudo = chaveDoAdmin('homya-liberar-tudo').useChave;

