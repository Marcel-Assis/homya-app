/* As dicas de uma vez e as prévias "Como funciona": se a pessoa ainda não viu (perfil.guias) e marcar como vista, na tela na hora,
   no aparelho e na conta pela fila. As regras ficam em src/dados/regras/dicas.ts.
   A cópia no aparelho (Gus, 01/11: o Como funciona voltava toda vez): o banco guarda no máximo 100 chaves por pessoa e, cheio,
   não grava a nova sem dar erro; a releitura do perfil trazia a lista sem ela e a prévia abria de novo. O que a pessoa fechou
   neste aparelho fica fechado mesmo que a conta não guarde (e sem casa ou sem internet também). */
import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';

import { useDados } from './dados';
import { chamarFuncao } from './fila';
import { CHAVE_DICA, juntarVistas, mostraDica, type ParaQuem } from './regras/dicas';
import { gravar, ler } from '@/lib/guardado';

/* as vistas neste aparelho, por pessoa, lidas uma vez e vistas por todas as telas ao mesmo tempo */
const NOME = (eu: string) => `homya-vistas-${eu}`;
let doAparelho: { eu: string | null; lidas: boolean; chaves: string[] } = { eu: null, lidas: false, chaves: [] };
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());
function lerDoAparelho(eu: string | null) {
  if (doAparelho.eu === eu && (doAparelho.lidas || !eu)) return;
  doAparelho = { eu, lidas: !eu, chaves: [] };
  if (!eu) return avisar();
  ler<string[]>(NOME(eu), []).then(v => {
    if (doAparelho.eu !== eu) return;
    doAparelho = { eu, lidas: true, chaves: juntarVistas(doAparelho.chaves, Array.isArray(v) ? v : []) };
    avisar();
  });
}
function guardarNoAparelho(eu: string | null, chave: string) {
  if (!eu || doAparelho.eu !== eu || doAparelho.chaves.includes(chave)) return;
  doAparelho = { ...doAparelho, chaves: [...doAparelho.chaves, chave] };
  avisar();
  gravar(NOME(eu), doAparelho.chaves);
}

export function useDicas() {
  const { dados, doBanco, casaId, eu, mudar } = useDados();
  useEffect(() => lerDoAparelho(eu), [eu]);
  const local = useSyncExternalStore(
    f => (ouvintes.add(f), () => ouvintes.delete(f)),
    () => doAparelho,
  );
  const daConta = dados.perfil.guias;
  const lidas = local.eu === eu && local.lidas;
  const guias = useMemo(() => juntarVistas(daConta || [], local.eu === eu ? local.chaves : []), [daConta, local, eu]);
  const mostra = useCallback((chave: string, so?: ParaQuem) => mostraDica(chave, guias, doBanco && lidas, so), [guias, doBanco, lidas]);
  const marcar = useCallback(
    (chave: string) => {
      if (!CHAVE_DICA.test(chave)) return;
      guardarNoAparelho(eu, chave);
      if (!casaId) return;
      mudar(d => (d.perfil.guias?.includes(chave) ? d : { ...d, perfil: { ...d.perfil, guias: [...(d.perfil.guias || []), chave] } }));
      chamarFuncao('mark_guide_done', { p_id: chave }, casaId);
    },
    [casaId, eu, mudar],
  );
  return { mostra, marcar, guias };
}
