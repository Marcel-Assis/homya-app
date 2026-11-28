/* Sessão: quem entrou, as casas da pessoa e a casa aberta neste aparelho.
   Abre sem internet com a última cópia guardada (como o PWA), e relê do banco quando a internet volta. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';

import { ler, gravar } from '@/lib/guardado';
import { supabase, configurado, definirCasaDoAparelho } from './supabase';
import { carregarFila, gravarLinha, liberarFila, prepararSaida } from './fila';
import { esquecerAparelho } from './avisos';
import { sairDoGoogle } from './entrar';
import { lojaEntrar } from './loja';
import { JA_ENTROU } from './entrar';
import { limparTempoPrograma } from './tempoPrograma';
import { apagarCopias } from './copiaLocal';

/* uma linha de my_households() no banco (migração v99) */
export type Casa = {
  id: string;
  name: string;
  invite_code: string | null;
  display_name: string;
  avatar: string | null;
  member_count: number;
  active: boolean;
};

type Sessao = {
  configurado: boolean;
  carregando: boolean;
  sessao: Session | null;
  casas: Casa[];
  casa: Casa | null;
  /* a lista veio da cópia do aparelho, sem resposta do banco */
  copia: boolean;
  escolherCasa: (id: string) => void;
  mudarApelido: (nome: string) => void;
  recarregar: () => Promise<void>;
  sair: (confirmarPendencias?: boolean) => Promise<'saiu' | 'pendencias' | 'indisponivel'>;
};

const Ctx = createContext<Sessao | null>(null);
const kCasas = (uid: string) => `homya-casas-${uid}`;
const kCasa = (uid: string) => `homya-casa-${uid}`;

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [casas, setCasas] = useState<Casa[]>([]);
  const [casaId, setCasaId] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(configurado);
  const [copia, setCopia] = useState(false);
  const uid = sessao?.user.id ?? null;
  const donoTempo=useRef<string|null>(null);
  useEffect(()=>{const anterior=donoTempo.current;donoTempo.current=uid??null;if(anterior&&anterior!==uid){void limparTempoPrograma(anterior);}},[uid]);

  useEffect(() => {
    if (!configurado) return;
    let eventoRecebido = false;
    supabase.auth.getSession().then(({ data }) => {
      if (eventoRecebido) return;
      void carregarFila(data.session?.user.id ?? null);
      setSessao(data.session);
      if (data.session) gravar(JA_ENTROU, 1);
      if (!data.session) setCarregando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      eventoRecebido = true;
      void carregarFila(s?.user.id ?? null);
      setSessao(s);
      if (s) gravar(JA_ENTROU, 1);
      if (evento === 'SIGNED_IN' || evento === 'TOKEN_REFRESHED') liberarFila();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const recarregar = useCallback(async () => {
    if (!uid) return;
    const r = await supabase.rpc('my_households');
    if (r.error) {
      setCopia(true); // sem internet: fica com a cópia do aparelho
      return;
    }
    const lista = (r.data ?? []) as Casa[];
    setCasas(lista);
    setCopia(false);
    gravar(kCasas(uid), lista);
  }, [uid]);

  /* a loja (RevenueCat) acompanha quem entrou, para a assinatura ficar no cadastro */
  useEffect(() => {
    lojaEntrar(uid);
  }, [uid]);

  /* ao entrar: a cópia do aparelho na hora, depois o banco */
  useEffect(() => {
    if (!uid) {
      setCasas([]);
      setCasaId(null);
      carregarFila(null);
      return;
    }
    let vivo = true;
    (async () => {
      setCarregando(true);
      await carregarFila(uid);
      const [guardadas, guardada] = await Promise.all([ler<Casa[]>(kCasas(uid), []), ler<string | null>(kCasa(uid), null)]);
      if (!vivo) return;
      if (guardadas.length) setCasas(guardadas);
      setCasaId(guardada);
      if (guardadas.length) setCarregando(false);
      await recarregar();
      if (vivo) setCarregando(false);
    })();
    return () => {
      vivo = false;
    };
  }, [uid, recarregar]);

  /* a casa aberta: a escolhida neste aparelho, senão a ativa, senão a primeira; com mais de uma e nenhuma escolhida, a pessoa escolhe */
  const casa = useMemo(() => {
    const c = casas.find(x => x.id === casaId);
    if (c) return c;
    if (casas.length === 1) return casas[0];
    return null;
  }, [casas, casaId]);
  useEffect(() => definirCasaDoAparelho(casa?.id ?? null), [casa]);

  const escolherCasa = useCallback(
    (id: string) => {
      setCasaId(id);
      if (uid) gravar(kCasa(uid), id);
    },
    [uid],
  );

  /* exemplo da fila: o apelido muda na tela na hora e vai ao banco quando houver internet (members, como no PWA) */
  const mudarApelido = useCallback(
    (nome: string) => {
      if (!uid || !casa) return;
      const lista = casas.map(c => (c.id === casa.id ? { ...c, display_name: nome } : c));
      setCasas(lista);
      gravar(kCasas(uid), lista);
      gravarLinha('members', { user_id: uid, household_id: casa.id }, { patch: { display_name: nome } }, casa.id);
    },
    [uid, casa, casas],
  );

  const sair = useCallback(async (confirmarPendencias = false) => {
    if (!uid) return 'indisponivel' as const;
    const pendencias = await prepararSaida(uid);
    if (pendencias === null) return 'indisponivel' as const;
    if (pendencias && !confirmarPendencias) return 'pendencias' as const;
    const antes = await supabase.auth.getSession();
    if (antes.data.session?.user.id !== uid) return 'indisponivel' as const;
    await esquecerAparelho();
    /* a cópia das casas guardada aqui é desta pessoa ("Só eu", perfil, saldo): não fica para quem usar o aparelho depois (R1) */
    if (uid) { await limparTempoPrograma(uid); await apagarCopias(uid); }
    /* só este aparelho: o padrão do Supabase ('global') apaga o login de todos os aparelhos da pessoa, e quem saía no
       computador para testar uma versão nova encontrava o celular pedindo para entrar de novo */
    const { data } = await supabase.auth.getSession();
    if (data.session?.user.id !== uid) return 'indisponivel' as const;
    sairDoGoogle();
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    return error ? 'indisponivel' as const : 'saiu' as const;
  }, [uid]);

  const valor = useMemo(
    () => ({ configurado, carregando, sessao, casas, casa, copia, escolherCasa, mudarApelido, recarregar, sair }),
    [carregando, sessao, casas, casa, copia, escolherCasa, mudarApelido, recarregar, sair],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useSessao() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSessao fora do SessaoProvider');
  return s;
}
