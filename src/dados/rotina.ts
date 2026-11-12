/* Rotina: a rotina desta pessoa (uma linha de goals, kind 'rotina', v178), o tipo de dia de hoje e as gravações. Tudo pela fila,
   com Desfazer: mudar o cfg (escala, tipos, trocas do dia) e marcar uma coisa do dia (um registro em goal_entries). */
import { useCallback, useMemo } from 'react';

import { hojeStr } from '@/lib/datas';
import { useDados } from './dados';
import { useHabitos } from './habitos';
import type { Habito } from './regras/habitos/base';
import { cfgDe, limparPassado, marcadas, type CfgRotina } from './regras/rotina';

export const ehRotina = (g: { kind: string }) => g.kind === 'rotina';

export function useRotina() {
  const { dados, eu } = useDados();
  const g = useMemo(() => dados.habitos.find(x => ehRotina(x) && x.created_by === eu && x.status === 'active') ?? null, [dados.habitos, eu]);
  const cfg = useMemo(() => (g ? cfgDe(g) : null), [g]);
  return { g, cfg };
}

export function useGravarRotina() {
  const { dados, eu } = useDados();
  const { criar, salvar, registrar, apagarRegistro, excluir } = useHabitos();
  const { g } = useRotina();

  /* grava o cfg inteiro (cria a rotina na primeira vez); devolve o Desfazer */
  const gravar = useCallback(
    (cfg: CfgRotina, alvo: Habito | null = g): (() => void) => {
      const limpo = limparPassado(cfg, hojeStr());
      if (alvo) return salvar(alvo, { cfg: limpo as unknown as Record<string, unknown> });
      const r = criar({ kind: 'rotina', title: 'Rotina', private: true, contrib: 'me', cfg: limpo as unknown as Record<string, unknown> });
      return r.desfazer;
    },
    [g, criar, salvar],
  );

  /* marca ou desmarca uma coisa do dia (o id da coisa vai em note; o bloco, em info.b) */
  const marcar = useCallback(
    (coisa: string, bloco: string, dia = hojeStr()): (() => void) => {
      if (!g || !eu) return () => {};
      const ja = dados.entradas.find(e => e.goal_id === g.id && e.user_id === eu && e.on_day === dia && e.note === coisa);
      if (ja) return apagarRegistro(ja);
      return registrar(g, 1, { dia, note: coisa.slice(0, 60), info: { b: bloco } }).desfazer;
    },
    [g, eu, dados.entradas, registrar, apagarRegistro],
  );

  const feitasNoDia = useCallback((dia = hojeStr()) => (g && eu ? marcadas(dados.entradas, g.id, dia, eu) : new Set<string>()), [g, eu, dados.entradas]);

  /* apagar a rotina toda (com Desfazer, que traz os registros de volta) */
  const apagar = useCallback(() => (g ? excluir(g, true).desfazer : () => {}), [g, excluir]);

  return { gravar, marcar, feitasNoDia, apagar };
}
