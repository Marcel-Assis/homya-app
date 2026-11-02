/* As gravações da Casa, como no PWA (saveGoal, applyGoalLocal e syncWeekGoal em js/house.js; startVote, castVote e cancelVote em
   js/votos.js; saveRooms e faxsave em js/agenda.js). A meta, o prêmio e os cômodos vão pela fila (households); com 2 ou mais
   responsáveis, mudar a meta vira proposta: abrir e votar precisam do banco (a casa vota junto), então esperam a resposta. */
import { useCallback, useMemo } from 'react';

import { hojeStr } from '@/lib/datas';
import { useDados, type TudoDaCasa } from './dados';
import { chamarFuncao, gravarLinha, novoId } from './fila';
import {
  ehDependente,
  esperando,
  metaPedeVoto,
  metaViva,
  inicioDaSemana,
  tarefaDaFaxina,
  type Comodo,
  type CtxCasa,
  type InfoCasa,
  type PassoFaxina,
  type Voto,
} from './regras/casa';
import type { Tarefa } from './regras/hoje';
import { solto, supabase } from './supabase';

export function ctxCasaDe(d: TudoDaCasa, eu: string, hoje = hojeStr(), agora = new Date()): CtxCasa {
  return {
    eu,
    hoje,
    agora,
    info: d.casa,
    membros: d.membros,
    tarefas: d.tarefas,
    conclusoes: d.conclusoes,
    metas: d.metasSemana,
    metasStats: Array.isArray(d.perfil.stats?.weeks) ? d.perfil.stats.weeks : null,
    votos: d.votos,
  };
}
export function useCtxCasa() {
  const { dados, eu } = useDados();
  return useMemo(() => (eu ? ctxCasaDe(dados, eu) : null), [dados, eu]);
}

export type MetaNova = { modoMeta: 'auto' | 'fixed'; meta: number | null; premio: string; modoPremio: 'goal' | 'winner' };
const erroDe = (e: unknown) => (e && typeof e === 'object' && 'message' in e ? String((e as { message: string }).message) : '');

export function useCasa() {
  const { dados, eu, casaId, mudar } = useDados();
  const ctx = useCtxCasa();
  /* quem mexe na meta e nos cômodos: o responsável; o dependente com a chave "house" (perms) propõe */
  const euMembro = dados.membros.find(m => m.user_id === eu);
  const podeCasa = !ehDependente(euMembro) || !!(euMembro as { perms?: Record<string, boolean> } | undefined)?.perms?.house;

  const patchCasa = useCallback(
    (patch: Record<string, unknown>, local: Partial<InfoCasa>) => {
      if (!casaId) return;
      mudar(d => ({ ...d, casa: { ...d.casa, ...local } }));
      gravarLinha('households', { id: casaId }, { patch }, casaId);
    },
    [casaId, mudar],
  );
  /* a meta desta semana na tela e em house_weeks (o histórico) */
  const guardarMetaDaSemana = useCallback(
    (g: number) => {
      if (!casaId) return;
      const ws = inicioDaSemana(hojeStr());
      mudar(d => ({ ...d, metasSemana: { ...d.metasSemana, [ws]: g } }));
      gravarLinha('house_weeks', { household_id: casaId, ws }, { ins: { household_id: casaId, ws, goal: g, updated_at: new Date().toISOString() }, up: 'household_id,ws' }, casaId);
    },
    [casaId, mudar],
  );

  const cancelarVoto = useCallback(
    (id: string) => {
      mudar(d => ({ ...d, votos: d.votos.filter(x => x.id !== id) }));
      chamarFuncao('cancel_vote', { p_vote_id: id }, casaId);
    },
    [casaId, mudar],
  );

  /* salvar a meta e o prêmio: um responsável só, vale na hora; senão, vira proposta. Devolve a frase do aviso (ou o erro) */
  const salvarMeta = useCallback(
    async (n: MetaNova): Promise<{ ok: boolean; msg: string; desfazer?: () => void }> => {
      if (!ctx || !casaId || !eu) return { ok: false, msg: '' };
      const patch: Record<string, unknown> = { goal_mode: n.modoMeta, week_prize: n.premio.trim() || null, prize_mode: n.modoPremio };
      if (n.modoMeta === 'fixed') patch.week_goal = n.meta;
      if (metaPedeVoto(ctx)) {
        const cur: Record<string, unknown> = { goal_mode: ctx.info.modoMeta, week_prize: ctx.info.premio, prize_mode: ctx.info.modoPremio, week_goal: ctx.info.metaFixa };
        const change = Object.fromEntries(Object.entries(patch).filter(([k, v]) => (v ?? null) !== (cur[k] ?? null)));
        if (!Object.keys(change).length) return { ok: true, msg: '' };
        const r = await solto.rpc('start_vote', { p_kind: 'goal', p_task_id: null, p_change: change }); // null de propósito (solto: os tipos gerados não aceitam)
        if (r.error) return { ok: false, msg: erroDe(r.error) || 'Precisa de internet para abrir uma votação: a casa vota junto.' };
        const v = r.data as Voto | null;
        if (v && v.status !== 'ok') {
          mudar(d => ({ ...d, votos: [...d.votos.filter(x => x.id !== v.id), v] }));
          return { ok: true, msg: `Proposta enviada: ${esperando({ ...ctx, votos: [v] }, v)}`, desfazer: () => cancelarVoto(v.id) };
        }
      } else gravarLinha('households', { id: casaId }, { patch }, casaId);
      /* valeu: a meta nova já vale nesta semana, mesmo se a anterior tinha sido batida */
      const info: InfoCasa = {
        ...ctx.info,
        modoMeta: n.modoMeta,
        metaFixa: n.modoMeta === 'fixed' ? n.meta : ctx.info.metaFixa,
        premio: n.premio.trim() || null,
        modoPremio: n.modoPremio,
      };
      mudar(d => ({ ...d, casa: info }));
      const g = Math.min(5000, Math.max(10, metaViva({ ...ctx, info }, inicioDaSemana(ctx.hoje))));
      guardarMetaDaSemana(g);
      return { ok: true, msg: `Meta salva: ${g} pts nesta semana` };
    },
    [ctx, casaId, eu, mudar, guardarMetaDaSemana, cancelarVoto],
  );

  /* votar: o banco conta e fecha; a resposta diz se já valeu */
  const votar = useCallback(
    async (v: Voto, sim: boolean): Promise<string> => {
      if (!eu) return '';
      const r = await supabase.rpc('cast_vote', { p_vote_id: v.id, p_yes: sim });
      if (r.error) return erroDe(r.error) || 'Precisa de internet para votar: o resultado vale para a casa toda.';
      const n = r.data as Voto | null;
      if (n?.status === 'ok') {
        mudar(d => {
          const votos = d.votos.filter(x => x.id !== v.id);
          if (n.kind === 'task') return { ...d, votos, tarefas: d.tarefas.filter(t => t.id !== n.task_id) };
          const ch = n.change || {};
          return {
            ...d,
            votos,
            casa: {
              ...d.casa,
              ...(ch.goal_mode ? { modoMeta: ch.goal_mode === 'fixed' ? 'fixed' : 'auto' } : {}),
              ...(ch.week_goal ? { metaFixa: Number(ch.week_goal) } : {}),
              ...('week_prize' in ch ? { premio: ch.week_prize || null } : {}),
              ...(ch.prize_mode ? { modoPremio: ch.prize_mode === 'winner' ? 'winner' : 'goal' } : {}),
            },
          };
        });
        return n.kind === 'task' ? 'A casa concordou: a tarefa saiu da lista' : 'A casa concordou: meta atualizada';
      }
      if (n?.status === 'no') {
        mudar(d => ({ ...d, votos: d.votos.filter(x => x.id !== v.id) }));
        return n.kind === 'task' ? 'A tarefa continua na lista' : 'A meta continua como estava';
      }
      const lado = sim ? 'yes_ids' : 'no_ids';
      mudar(d => ({ ...d, votos: d.votos.map(x => (x.id !== v.id ? x : (n ?? { ...x, [lado]: [...x[lado], eu] }))) }));
      return 'Voto registrado';
    },
    [eu, mudar],
  );
  /* cômodos: a lista inteira em households.rooms, com Desfazer */
  const salvarComodos = useCallback(
    (lista: Comodo[]) => {
      const antes = dados.casa.comodos;
      /* só os campos que o banco aceita (house_rooms_ok, v116): id, nome, o emoji do PWA e o ícone escolhido */
      const limpa = lista.map(x => ({ id: x.id, n: x.n, ...(x.e ? { e: x.e } : {}), ...(x.i ? { i: x.i } : {}) }));
      patchCasa({ rooms: limpa }, { comodos: limpa });
      return () => patchCasa({ rooms: antes }, { comodos: antes });
    },
    [dados.casa.comodos, patchCasa],
  );

  /* marcar o dia da faxina: uma tarefa da casa com os passos dentro */
  const marcarFaxina = useCallback(
    (o: { dia: string; inicio: string; semanal: boolean; passos: PassoFaxina[] }) => {
      if (!eu || !casaId) return () => {};
      const id = novoId(),
        row = { ...tarefaDaFaxina(o), household_id: casaId, created_by: eu };
      mudar(d => ({
        ...d,
        tarefas: [...d.tarefas, { ...row, id, status: 'open', assigned_to: null, completed_by: null, completed_at: null, created_at: new Date().toISOString() }],
      }));
      gravarLinha('tasks', { id }, { ins: row }, casaId);
      return () => {
        mudar(d => ({ ...d, tarefas: d.tarefas.filter(t => t.id !== id) }));
        gravarLinha('tasks', { id }, { del: true }, casaId);
      };
    },
    [eu, casaId, mudar],
  );

  /* desmarcar o dia da faxina (a tarefa sai, com Desfazer) */
  const desmarcarFaxina = useCallback(
    (t: TudoDaCasa['tarefas'][number]) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, tarefas: d.tarefas.filter(x => x.id !== t.id) }));
      gravarLinha('tasks', { id: t.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, tarefas: [...d.tarefas, t] }));
        const { id, status: _s, completed_by: _b, completed_at: _a, ...row } = t;
        gravarLinha('tasks', { id }, { ins: row }, casaId);
      };
    },
    [casaId, mudar],
  );

  /* propor tirar a tarefa de outra pessoa (taskdisagree do PWA): vira votação dos responsáveis; com um responsável só, sai na hora */
  const proporTirar = useCallback(
    async (t: Tarefa): Promise<{ ok: boolean; msg: string; saiu?: boolean; desfazer?: () => void }> => {
      if (!ctx || !eu) return { ok: false, msg: '' };
      const r = await supabase.rpc('start_vote', { p_kind: 'task', p_task_id: t.id, p_change: null });
      if (r.error) return { ok: false, msg: erroDe(r.error) || 'Precisa de internet para abrir uma votação: a casa vota junto.' };
      const v = r.data as Voto | null;
      if (!v) return { ok: false, msg: 'Não deu para abrir a votação agora. Tente de novo.' };
      if (v.status === 'ok') {
        mudar(d => ({ ...d, tarefas: d.tarefas.filter(x => x.id !== t.id) }));
        return { ok: true, saiu: true, msg: `${t.title} saiu da lista` };
      }
      mudar(d => ({ ...d, votos: [...d.votos.filter(x => x.id !== v.id), v] }));
      return { ok: true, msg: `Pedido enviado: ${esperando({ ...ctx, votos: [v] }, v, dados.perfil.parados ?? [])}`, desfazer: () => cancelarVoto(v.id) };
    },
    [ctx, eu, mudar, cancelarVoto, dados.perfil.parados],
  );

  return { ctx, podeCasa, desmarcarFaxina, salvarMeta, votar, cancelarVoto, salvarComodos, marcarFaxina, guardarMetaDaSemana, proporTirar };
}
