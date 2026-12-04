/* As chaves do admin de teste, guardadas no aparelho e lidas por todas as telas ao mesmo tempo. */
import { useEffect, useSyncExternalStore } from 'react';

import { useSessao } from './sessao';
import { gravar, ler } from '@/lib/guardado';

/* o admin de teste vai pelo e-mail da conta (o app novo ainda não tem ninguém em app_admins para isso) */
export const ADMINS_DE_TESTE = ['marcel.hrzn@gmail.com'];
export const ehAdminDeTeste = (email: string | null | undefined) => !!email && ADMINS_DE_TESTE.includes(email.trim().toLowerCase());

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
    const { sessao } = useSessao();
    const admin = ehAdminDeTeste(sessao?.user?.email);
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

