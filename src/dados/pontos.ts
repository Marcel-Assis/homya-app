/* Pontos e prêmios, Mural e Quem fez o quê: as leituras e as gravações, como no PWA. A liga (house_ranking) e a loja de prêmios
   (reward_shop, save_reward, claim_reward, decide_claim) são contas do banco: precisam de internet e a resposta muda a tela; a última
   liga lida fica no aparelho. A missão em dupla vai pela fila (duo_propose, duo_answer, duo_cancel, duo_claim) e o mural também
   (house_posts; as regras em households.rules): a tela muda na hora. */
import { useCallback, useEffect, useMemo, useState } from 'react';

import { ler, gravar } from '@/lib/guardado';
import { useCtxCasa } from './casa';
import { useDados } from './dados';
import { chamarFuncao, gravarLinha, novoId } from './fila';
import { usePerfil } from './perfil';
import { useSessao } from './sessao';
import { PADRAO } from './regras/acesso';
import { inicioDaSemana, type Recado } from './regras/casa';
import { comMinhaCasa, ligaLigada, type Ranking } from './regras/ligas';
import {
  DUO_BONUS,
  DUO_TITULO,
  harmonia,
  minhaMissao,
  placarNaTela,
  pontosPorSemana,
  progressoDaMissao,
  semanasBatidas,
  semanasDasContas,
  sequencia,
  type Missao,
} from './regras/pontos';
import { solto, supabase, type Funcao } from './supabase';

const erroDe = (e: unknown) => (e && typeof e === 'object' && 'message' in e ? String((e as { message: string }).message) : '');
const SEM_REDE = 'Sem internet: tente de novo quando a internet voltar.';

/* o que um dependente pode (permOf do PWA): o padrão de cada chave (regras/acesso.ts) vale até um responsável mudar */
export function usePode() {
  const { dados, eu } = useDados();
  const m = dados.membros.find(x => x.user_id === eu) as ({ role?: string | null; perms?: Record<string, boolean> | null } & object) | undefined;
  const dep = m?.role === 'dependent';
  return { dep, pode: (k: string) => !dep || (m?.perms?.[k] ?? PADRAO[k] ?? false) };
}

/* o que a Casa mostra: o placar ligado (Pontos e ranking em Ajustes), quem mora junto e as chaves do admin */
export function useJogo() {
  const { dados } = useDados();
  const { jogo } = usePerfil();
  const flags = dados.perfil.flags;
  const flag = (k: string) => !flags || flags[k] !== false;
  const solo = dados.membros.length < 2;
  /* jogo: o placar (pontos, desafio, prêmios), fora de vista pela DEC-M-035; a liga segue a chave da pessoa */
  return {
    jogo: placarNaTela(jogo),
    solo,
    mural: !solo && flag('mural'),
    liga: ligaLigada({ jogo, flagRanking: flag('ranking') }),
  };
}

/* as semanas da casa: os pontos de cada uma e as que bateram a meta (a sequência e a Harmonia leem daqui) */
export function useSemanas() {
  const { dados } = useDados();
  const ctx = useCtxCasa();
  return useMemo(() => {
    if (!ctx) return null;
    /* weeks vem do banco; uma cópia antiga no aparelho trazia só o número de semanas: sem a lista, conta pelas conclusões */
    const w0 = dados.perfil.stats?.weeks;
    const ws = (Array.isArray(w0) ? w0 : null) as { ws: string; pts?: number | null }[] | null;
    const banco = ws?.some(w => w.pts != null) ? ws : null;
    const map = pontosPorSemana(ctx, banco);
    return { ctx, map, batidas: semanasBatidas(ctx, map) };
  }, [ctx, dados.perfil.stats]);
}
export function useSequencia(uid?: string) {
  const { dados } = useDados();
  const S = useSemanas();
  return useMemo(() => {
    if (!S) return null;
    const u = uid ?? S.ctx.eu;
    return sequencia(S.ctx, u, S.batidas, u === S.ctx.eu ? (dados.perfil.pausas ?? []) : []);
  }, [S, uid, dados.perfil.pausas]);
}
export function useHarmonia() {
  const { dados } = useDados();
  const S = useSemanas();
  return useMemo(() => {
    if (!S) return null;
    const criada = (dados.perfil.stats as { created_at?: string } | null)?.created_at || S.ctx.hoje + 'T12:00:00';
    return harmonia(S.ctx, S.map, criada, semanasDasContas(dados.contas, dados.pagamentosHarmonia, S.ctx.hoje));
  }, [S, dados.perfil.stats, dados.contas, dados.pagamentosHarmonia]);
}

/* ---------- a liga (house_ranking) ---------- */
let ultima: { casa: string; D: Ranking | null; em: number } | null = null;
const ouvintes = new Set<() => void>();
async function lerRanking(casa: string, forca = false) {
  if (!forca && ultima?.casa === casa && Date.now() - ultima.em < 60e3) return;
  if (!ultima || ultima.casa !== casa) ultima = { casa, D: await ler<Ranking | null>(`homya-liga-${casa}`, null), em: 0 };
  const { data, error } = await supabase.rpc('house_ranking').then(
    r => r,
    () => ({ data: null, error: true }),
  );
  if (!error && data) {
    ultima = { casa, D: data as Ranking, em: Date.now() };
    gravar(`homya-liga-${casa}`, data);
  } else ultima = { ...ultima, em: Date.now() - 50e3 }; // sem resposta: tenta de novo daqui a 10 s
  ouvintes.forEach(f => f());
}
export function useRanking(ligada = true) {
  const { casaId, dados } = useDados();
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN(n => n + 1);
    ouvintes.add(f);
    if (casaId && ligada) lerRanking(casaId);
    return () => void ouvintes.delete(f);
  }, [casaId, ligada]);
  const lido = ultima?.casa === casaId ? ultima.D : null;
  const { nome, avatar, moldura, titulo } = dados.casa;
  const D = useMemo(() => comMinhaCasa(lido, { nome, avatar, moldura, titulo }), [lido, nome, avatar, moldura, titulo]);
  return { D, recarregar: () => casaId && lerRanking(casaId, true) };
}
/* para a capa da Casa: o lugar da casa na liga do mês (null sem ranking, sem outra casa na liga ou antes de pontuar) */
export function lugarNaLiga(D: Ranking | null) {
  const me = D?.public ? D.rows.find(r => r.me) : null;
  return me && me.pts > 0 && (D?.rows.length ?? 0) >= 2 ? me.pos : null;
}
/* entrar ou sair das ligas (Editar casa › Participar das ligas): só um responsável */
export function usePublicarNaLiga() {
  const { casaId, mudar } = useDados();
  return useCallback(
    (pub: boolean) => {
      if (!casaId) return;
      mudar(d => ({ ...d, casa: { ...d.casa, ligaPublica: pub } }));
      gravarLinha('households', { id: casaId }, { patch: { rank_public: pub } }, casaId);
      ultima = null;
    },
    [casaId, mudar],
  );
}

/* ---------- a loja de prêmios ---------- */
export type Premio = { id: string; title: string; cost: number };
export type Pedido = { id: string; reward_id: string; title: string; cost: number; user_id: string; status: 'wait' | 'ok' | 'no'; created_at: string };
export type Loja = { rewards: Premio[]; claims: Pedido[]; balance: number };
let loja: { casa: string; L: Loja | null; erro: boolean; em: number } | null = null;
const ouvLoja = new Set<() => void>();
async function lerLoja(casa: string, forca = false) {
  if (!forca && loja?.casa === casa && Date.now() - loja.em < 10e3) return;
  const r = await supabase.rpc('reward_shop').then(
    x => x,
    () => ({ data: null, error: true }),
  );
  loja = r.error || !r.data ? { casa, L: loja?.casa === casa ? loja.L : null, erro: true, em: Date.now() } : { casa, L: r.data as Loja, erro: false, em: Date.now() };
  ouvLoja.forEach(f => f());
}
export function useLoja(ligada = true) {
  const { casaId: casa } = useDados();
  const eu = useSessao().sessao?.user.id ?? null;
  /* o saldo e os pedidos são da pessoa: a cópia em memória é por pessoa e casa (R1, IA-069), e quem entra depois não vê a de antes */
  const casaId = casa && eu ? `${eu}:${casa}` : null;
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN(n => n + 1);
    ouvLoja.add(f);
    if (casaId && ligada) lerLoja(casaId);
    return () => void ouvLoja.delete(f);
  }, [casaId, ligada]);
  const L = loja?.casa === casaId ? loja : null;
  /* cada ação espera o banco (o saldo é conferido lá) e lê a loja de novo; devolve o erro em uma frase, ou null */
  const rpc = useCallback(
    async (fn: Funcao, args: Record<string, unknown>): Promise<{ erro: string | null; data?: unknown }> => {
      const r = await solto.rpc(fn, args).then(
        x => x,
        () => ({ data: null, error: { message: SEM_REDE } }),
      );
      if (r.error) return { erro: erroDe(r.error) || SEM_REDE };
      if (casaId) await lerLoja(casaId, true);
      return { erro: null, data: r.data };
    },
    [casaId],
  );
  return {
    L: L?.L ?? null,
    erro: !!L?.erro && !L?.L,
    carregando: !L,
    recarregar: () => casaId && lerLoja(casaId, true),
    salvar: (p: { id?: string | null; title: string; cost: number }) => rpc('save_reward', { p_id: p.id || null, p_title: p.title, p_cost: p.cost, p_del: false }),
    tirar: (p: Premio) => rpc('save_reward', { p_id: p.id, p_title: p.title, p_cost: p.cost, p_del: true }),
    pedir: (p: Premio) => rpc('claim_reward', { p_reward_id: p.id }) as Promise<{ erro: string | null; data?: Pedido }>,
    decidir: (id: string, ok: boolean) => rpc('decide_claim', { p_claim_id: id, p_ok: ok }),
  };
}
/* o valor da linha (rewardsVal do PWA): os pedidos que esperam o seu ok, senão o saldo */
export function valorDaLoja(L: Loja | null, eu: string, dep: boolean) {
  if (!L) return '';
  const espera = L.claims.filter(c => c.status === 'wait' && (!dep || c.user_id === eu)).length;
  return espera && !dep ? `${espera} pedido${espera === 1 ? '' : 's'}` : `Saldo ${L.balance}`;
}

/* ---------- a missão em dupla ---------- */
/* topar ou não o convite para a missão em dupla (o sino e o Hoje também respondem) */
export function useResponderMissao() {
  const { casaId, mudar } = useDados();
  return useCallback(
    (x: Missao, sim: boolean) => {
      mudar(d => ({ ...d, missoes: [...d.missoes.filter(y => y.id !== x.id), { ...x, status: sim ? 'active' : 'no', accepted_at: sim ? new Date().toISOString() : null }] }));
      chamarFuncao('duo_answer', { p_id: x.id, p_yes: sim }, casaId);
    },
    [casaId, mudar],
  );
}

export function useDupla() {
  const { dados, eu, casaId, mudar } = useDados();
  const ctx = useCtxCasa();
  const m = ctx ? minhaMissao(ctx, dados.missoes) : null;
  const trocar = useCallback((x: Missao) => mudar(d => ({ ...d, missoes: [...d.missoes.filter(y => y.id !== x.id), x] })), [mudar]);
  const propor = useCallback(
    (o: { kind: 'each' | 'sum'; target: number; partner: string }) => {
      if (!eu || !casaId || !ctx) return () => {};
      const x: Missao = {
        id: novoId(),
        ws: inicioDaSemana(ctx.hoje),
        created_by: eu,
        partner: o.partner,
        kind: o.kind,
        target: o.target,
        status: 'open',
        created_at: new Date().toISOString(),
        accepted_at: null,
        done_at: null,
      };
      trocar(x);
      chamarFuncao('duo_propose', { p_partner: x.partner, p_kind: x.kind, p_target: x.target, p_id: x.id }, casaId);
      return () => {
        trocar({ ...x, status: 'cancel' });
        chamarFuncao('duo_cancel', { p_id: x.id }, casaId);
      };
    },
    [eu, casaId, ctx, trocar],
  );
  const cancelar = useCallback(
    (x: Missao) => {
      trocar({ ...x, status: 'cancel' });
      chamarFuncao('duo_cancel', { p_id: x.id }, casaId);
    },
    [casaId, trocar],
  );
  const responder = useResponderMissao();
  /* cumprida: o bônus aparece na hora para as duas (o banco confere e grava uma vez só) */
  useEffect(() => {
    if (!m || m.status !== 'active' || !casaId || !progressoDaMissao(m, dados.conclusoes).ok) return;
    const em = new Date().toISOString();
    const bonus = [m.created_by, m.partner]
      .filter(u => dados.membros.some(x => x.user_id === u))
      .map(u => ({ id: novoId(), task_id: null, title: DUO_TITULO, user_id: u, completed_at: em, points: DUO_BONUS, on_time: true, private: false }));
    mudar(d => ({ ...d, missoes: d.missoes.map(y => (y.id === m.id ? { ...y, status: 'done', done_at: em } : y)), conclusoes: [...bonus, ...d.conclusoes] as typeof d.conclusoes }));
    chamarFuncao('duo_claim', { p_id: m.id }, casaId);
  }, [m, casaId, dados.conclusoes, dados.membros, mudar]);
  return { m, propor, cancelar, responder };
}

/* ---------- o mural e as regras ---------- */
export const regrasDe = (texto: string | null) =>
  String(texto || '')
    .split('\n')
    .map(x => x.replace(/^\s*[-•*\d.)]+\s*/, '').trim())
    .filter(Boolean);
const vistoKey = (casa: string) => `homya-mural-${casa}`;
export function useMural() {
  const { dados, eu, casaId, mudar } = useDados();
  const [visto, setVisto] = useState<string | null>(null);
  useEffect(() => {
    if (casaId) ler<string>(vistoKey(casaId), '').then(setVisto);
  }, [casaId]);
  /* recados novos: de outra pessoa, depois da última vez que você abriu o mural */
  const ehNovo = (p: { user_id: string; created_at: string }) => visto != null && p.user_id !== eu && String(p.created_at) > visto;
  const novos = dados.recados.filter(ehNovo).length;
  const marcarVisto = useCallback(() => {
    if (!casaId) return;
    const agora = new Date().toISOString();
    setVisto(agora);
    gravar(vistoKey(casaId), agora);
  }, [casaId]);
  const escrever = useCallback(
    (texto: string) => {
      if (!eu || !casaId) return;
      const row = { id: novoId(), household_id: casaId, user_id: eu, body: texto.trim().slice(0, 500) };
      const r: Recado = { id: row.id, user_id: eu, body: row.body, created_at: new Date().toISOString() };
      mudar(d => ({ ...d, recados: [r, ...d.recados] }));
      gravarLinha('house_posts', { id: row.id }, { ins: row }, casaId);
    },
    [eu, casaId, mudar],
  );
  /* apagar na hora, com Desfazer (o aviso devolve o recado e grava de novo) */
  const apagar = useCallback(
    (p: Recado) => {
      if (!casaId) return () => {};
      mudar(d => ({ ...d, recados: d.recados.filter(x => x.id !== p.id) }));
      gravarLinha('house_posts', { id: p.id }, { del: true }, casaId);
      return () => {
        mudar(d => ({ ...d, recados: [p, ...d.recados].sort((a, b) => b.created_at.localeCompare(a.created_at)) }));
        gravarLinha('house_posts', { id: p.id }, { ins: { id: p.id, household_id: casaId, user_id: p.user_id, body: p.body } }, casaId);
      };
    },
    [casaId, mudar],
  );
  /* as regras: uma por linha; quem e quando o banco carimba. avisar: um recado para a casa com as novas */
  const salvarRegras = useCallback(
    (texto: string, avisar: boolean) => {
      if (!casaId) return;
      const antes = regrasDe(dados.casa.regras);
      const limpo = texto.split('\n').map(x => x.trim()).filter(Boolean).join('\n').slice(0, 3000) || null;
      mudar(d => ({ ...d, casa: { ...d.casa, regras: limpo } }));
      gravarLinha('households', { id: casaId }, { patch: { rules: limpo } }, casaId);
      const novas = regrasDe(limpo).filter(r => !antes.includes(r));
      if (avisar && limpo)
        escrever(novas.length ? `Atualizei as regras da casa. Novas: ${novas.slice(0, 3).join('; ')}${novas.length > 3 ? '…' : ''}` : 'Atualizei as regras da casa. Dá uma olhada na Casa.');
    },
    [casaId, dados.casa.regras, mudar, escrever],
  );
  return { recados: dados.recados, regras: regrasDe(dados.casa.regras), novos, ehNovo, marcarVisto, escrever, apagar, salvarRegras };
}
