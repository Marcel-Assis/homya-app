/* As chaves do admin (só ehAdminDeTeste, em regras/anuncios.ts), guardadas no aparelho e lidas por todas as telas ao mesmo tempo. */
import { useEffect, useSyncExternalStore } from 'react';

import { ehAdminDeTeste } from './regras/anuncios';
import { useSessao } from './sessao';
import { gravar, ler } from '@/lib/guardado';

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

/* ver os anúncios neste aparelho: com o teste ligado, os blocos são os de teste do Google (admob.ts): a conta nova do AdMob e o
   app fora da loja ainda não recebem anúncio de verdade, e o admin não pode tocar no próprio anúncio */
const TESTE = chaveDoAdmin('homya-anuncio-teste');
export const testeDoAdminLigado = TESTE.agora;
export const useTesteDeAnuncios = TESTE.useChave;
/* liberar tudo (Gus, 01/11): o admin usa todas as bordas, títulos e enfeites da casa, para testar e mostrar; o banco deixa
   (private.libera_enfeites, v167) */
export const useLiberarTudo = chaveDoAdmin('homya-liberar-tudo').useChave;

