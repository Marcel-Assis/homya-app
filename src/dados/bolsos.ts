/* Os bolsos que a pessoa criou (pockets, v174, Gus 02/11): o nome, a renda do mês do bolso e o plano dele. Só a própria pessoa
   vê. O bolso continua morando nos itens pelo nome (pocket, v172); esta tabela guarda o bolso mesmo vazio e a configuração.
   Toda gravação vai pela fila, com a tela mudando na hora e o Desfazer devolvendo o de antes. */
import { useCallback, useMemo } from 'react';

import { useDados } from './dados';
import { gravarLinha, novoId } from './fila';
import type { BolsoCfg } from './regras/dinheiro';
import type { PlanoDinheiro } from './regras/plano';

export function useBolsos() {
  const { dados, eu, casaId, mudar } = useDados();
  const meus = useMemo(() => dados.bolsos.filter(b => b.user_id === eu), [dados.bolsos, eu]);
  const lista = useMemo(() => meus.map(b => b.name), [meus]);
  const cfg = useCallback((nome: string | null | undefined) => (nome ? (meus.find(b => b.name === nome) ?? null) : null), [meus]);

  const inserir = useCallback(
    (b: BolsoCfg) => {
      if (!casaId) return;
      mudar(d => ({ ...d, bolsos: [...d.bolsos.filter(x => x.id !== b.id && !(x.user_id === b.user_id && x.name === b.name)), b] }));
      const { id, ...row } = b;
      gravarLinha('pockets', { id }, { ins: { household_id: casaId, ...row } }, casaId);
    },
    [casaId, mudar],
  );
  const tirar = useCallback(
    (b: BolsoCfg) => {
      if (!casaId) return;
      mudar(d => ({ ...d, bolsos: d.bolsos.filter(x => x.id !== b.id) }));
      gravarLinha('pockets', { id: b.id }, { del: true }, casaId);
    },
    [casaId, mudar],
  );
  const mudarLinha = useCallback(
    (b: BolsoCfg, patch: Partial<Omit<BolsoCfg, 'id' | 'user_id'>>) => {
      if (!casaId) return;
      mudar(d => ({ ...d, bolsos: d.bolsos.map(x => (x.id === b.id ? { ...x, ...patch } : x)) }));
      gravarLinha('pockets', { id: b.id }, { patch }, casaId);
    },
    [casaId, mudar],
  );
  const vazio = useCallback((nome: string): BolsoCfg => ({ id: novoId(), user_id: eu ?? '', name: nome, income: null, currency: null, plan: null }), [eu]);

  /* o + das fichas: o bolso nasce vazio. Devolve o Desfazer */
  const criar = useCallback(
    (nome: string) => {
      if (!eu || cfg(nome)) return () => {};
      const b = vazio(nome);
      inserir(b);
      return () => tirar(b);
    },
    [eu, cfg, inserir, tirar, vazio],
  );

  /* renomear (novo = o nome) ou excluir (novo = ''): a linha do bolso acompanha os itens (mudarBolso). Renomear para um bolso que
     já existe junta os dois: fica a configuração do que já existia. Devolve o Desfazer */
  const renomear = useCallback(
    (velho: string, novo: string) => {
      if (!eu) return () => {};
      const a = cfg(velho),
        destino = novo ? cfg(novo) : null;
      if (!novo || destino) {
        if (!a) return () => {};
        tirar(a);
        return () => inserir(a);
      }
      if (a) {
        mudarLinha(a, { name: novo });
        return () => mudarLinha({ ...a, name: novo }, { name: velho });
      }
      // o bolso só existia nos itens: passa a ter a linha com o nome novo
      const b = vazio(novo);
      inserir(b);
      return () => tirar(b);
    },
    [eu, cfg, inserir, tirar, mudarLinha, vazio],
  );

  /* a renda do mês do bolso e o plano: cria a linha quando o bolso só existia nos itens. Devolve o Desfazer */
  const configurar = useCallback(
    (nome: string, patch: { income?: number | null; currency?: string | null; plan?: PlanoDinheiro | null }) => {
      if (!eu) return () => {};
      const a = cfg(nome);
      if (a) {
        const volta = Object.fromEntries(Object.keys(patch).map(k => [k, (a as Record<string, unknown>)[k] ?? null])) as typeof patch;
        mudarLinha(a, patch);
        return () => mudarLinha({ ...a, ...patch }, volta);
      }
      const b = { ...vazio(nome), ...patch };
      inserir(b);
      return () => tirar(b);
    },
    [eu, cfg, inserir, tirar, mudarLinha, vazio],
  );

  return { lista, cfg, criar, renomear, configurar };
}
