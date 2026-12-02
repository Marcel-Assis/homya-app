/* Sessão: quem entrou, as casas da pessoa e a casa aberta neste aparelho.
   Abre sem internet com a última cópia guardada (como o PWA), e relê do banco quando a internet volta. */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';

import { ler, gravar } from '@/lib/guardado';
import { supabase, configurado, definirCasaDoAparelho, pegarRecuperacaoCedo } from './supabase';
import { carregarFila, gravarLinha, liberarFila } from './fila';
import { esquecerAparelho } from './avisos';
import { sairDoGoogle } from './entrar';
import { lojaEntrar } from './loja';
import { JA_ENTROU, linkDeRecuperacao } from './entrar';
import { limparTempoPrograma } from './tempoPrograma';
import { apagarCopias } from './copiaLocal';
import { manutencaoH1Ativa,definirTokenH1,verificarAcessoH1,type AcessoTemporarioH1 } from './acessoTemporarioH1';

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

type Recuperacao = { tipo: 'verificando' | 'invalida' } | { tipo: 'senha'; uid: string };
type Sessao = {
  acessoH1: AcessoTemporarioH1;
  trocarContaH1: () => Promise<void>;
  recuperacao: Recuperacao | null;
  encerrarRecuperacao: () => Promise<boolean>;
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
  sair: () => Promise<void>;
};

const Ctx = createContext<Sessao | null>(null);
const kCasas = (uid: string) => `homya-casas-${uid}`;
const kCasa = (uid: string) => `homya-casa-${uid}`;

export function SessaoProvider({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<Session | null>(null);
  const [acessoH1,setAcessoH1]=useState<AcessoTemporarioH1>('livre');
  const [casas, setCasas] = useState<Casa[]>([]);
  const [casaId, setCasaId] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(configurado);
  const [copia, setCopia] = useState(false);
  const urlNativa = Linking.useLinkingURL();
  const [recuperacao, setRecuperacao] = useState<Recuperacao | null>(() => Platform.OS === 'web' && linkDeRecuperacao(window.location.href) ? { tipo: 'verificando' } : null);
  const atualRec = useRef(recuperacao);
  const setRec = (r: Recuperacao | null) => { atualRec.current = r; setRecuperacao(r); };
  const uid = recuperacao ? null : sessao?.user.id ?? null;
  // o tempo do programa segue a conta logada, não o uid escondido durante a recuperação de senha
  const contaLogada = sessao?.user.id ?? null;
  const donoTempo=useRef<string|null>(null);
  useEffect(()=>{
    if(acessoH1==='verificando'||acessoH1==='negado'||acessoH1==='indisponivel'){return;}
    const anterior=donoTempo.current;
    donoTempo.current=contaLogada;
    if(anterior&&anterior!==contaLogada){void limparTempoPrograma(anterior);}
  },[contaLogada,acessoH1]);

  useEffect(() => {
    if (!configurado) return;
    let recebeuEvento = false;
    let vivo = true;
    // O fluxo normal do H1 fica idêntico quando o build temporário não está ativo.
    if(!manutencaoH1Ativa()){
      const { data } = supabase.auth.onAuthStateChange((evento, s) => {
        recebeuEvento = true;
        void carregarFila(s?.user.id ?? null); // fila por conta (#295)
        if (evento === 'PASSWORD_RECOVERY' && s) {
          setRec({ tipo: 'senha', uid: s.user.id });
          setCarregando(false);
        } else if (evento === 'SIGNED_OUT') {
          if (atualRec.current) setRec({ tipo: 'invalida' });
          setCarregando(false);
        } else if (atualRec.current?.tipo === 'senha' && s?.user.id !== atualRec.current.uid) {
          setRec({ tipo: 'invalida' });
        }
        setSessao(s);
        if (s) gravar(JA_ENTROU, 1);
        if (!atualRec.current && (evento === 'SIGNED_IN' || evento === 'TOKEN_REFRESHED')) liberarFila();
      });
      supabase.auth.getSession().then(({ data }) => {
        if (!vivo) return;
        if (!recebeuEvento) {
          void carregarFila(data.session?.user.id ?? null);
          setSessao(data.session);
          if (data.session) gravar(JA_ENTROU, 1);
        }
        const cedo = pegarRecuperacaoCedo(); // evento de recuperação que saiu antes desta inscrição
        if (cedo && data.session?.user.id === cedo && atualRec.current?.tipo === 'verificando') {
          setSessao(data.session); setRec({ tipo: 'senha', uid: cedo }); setCarregando(false); return;
        }
        // Uma URL de recuperação sem evento verificado (link vencido, reutilizado
        // ou PKCE de outro navegador) nunca abre o formulário com a sessão comum.
        if (Platform.OS === 'web' && atualRec.current?.tipo === 'verificando') setRec({ tipo: 'invalida' });
        if (!data.session || atualRec.current) setCarregando(false);
      }, () => { if (vivo) { if (atualRec.current) { setRec({ tipo: 'invalida' }); } setCarregando(false); } });
      return () => { vivo = false; data.subscription.unsubscribe(); };
    }
    let geracao=0;
    let timer:ReturnType<typeof setTimeout>|undefined;
    let ultima:Session|null=null;
    let ultimoEvento:string='INITIAL_SESSION';
    const confirmar=(evento:string,s:Session|null)=>{
      void carregarFila(s?.user.id ?? null);
      if (evento === 'PASSWORD_RECOVERY' && s) {
        setRec({ tipo: 'senha', uid: s.user.id });
        setCarregando(false);
      } else if (evento === 'SIGNED_OUT'||!s) {
        if (atualRec.current) setRec({ tipo: 'invalida' });
        setCarregando(false);
      } else if (atualRec.current?.tipo === 'senha' && s?.user.id !== atualRec.current.uid) {
        setRec({ tipo: 'invalida' });
      }
      setSessao(s);
      if(atualRec.current){setCarregando(false);}
      if(s){gravar(JA_ENTROU,1);}
      if(!atualRec.current&&(evento==='SIGNED_IN'||evento==='TOKEN_REFRESHED')){liberarFila();}
    };
    const receber=(evento:string,s:Session|null,revalidando=false)=>{
      const g=++geracao;
      if(timer){clearTimeout(timer);}
      ultima=s;ultimoEvento=evento;
      if(!s){
        definirTokenH1(null);setAcessoH1('livre');confirmar(evento,s);return;
      }
      definirTokenH1(null);
      if(!revalidando){
        setAcessoH1('verificando');setCarregando(true);setSessao(null);
        void carregarFila(null);
      }
      void verificarAcessoH1(s).then(resultado=>{
        if(!vivo||g!==geracao){return;}
        setAcessoH1(resultado);
        if(resultado!=='permitido'){
          definirTokenH1(null);setSessao(null);void carregarFila(null);setCarregando(false);
          return;
        }
        definirTokenH1(s.access_token);
        if(!revalidando){confirmar(evento,s);}
        // Revalidar a allowlist sem reiniciar a sessão ou abrir nova autenticação.
        timer=setTimeout(()=>{if(vivo&&ultima)receber(ultimoEvento,ultima,true);},240000);
      });
    };
    const { data }=supabase.auth.onAuthStateChange((evento,s)=>{
      recebeuEvento=true;
      receber(evento,s);
    });
    supabase.auth.getSession().then(({ data }) => {
      if(!vivo)return;
      const cedo=pegarRecuperacaoCedo();
      if(!recebeuEvento){
        const recuperada=cedo&&data.session?.user.id===cedo&&atualRec.current?.tipo==='verificando';
        if(!recuperada&&Platform.OS==='web'&&atualRec.current?.tipo==='verificando')setRec({tipo:'invalida'});
        receber(recuperada?'PASSWORD_RECOVERY':'INITIAL_SESSION',data.session);
      }else if(cedo&&data.session?.user.id===cedo&&atualRec.current?.tipo==='verificando'){
        receber('PASSWORD_RECOVERY',data.session);
      }else if(Platform.OS==='web'&&atualRec.current?.tipo==='verificando'){
        setRec({tipo:'invalida'});
        if(!data.session)setCarregando(false);
      }
    },()=>{
      if(vivo&&!recebeuEvento){
        if(atualRec.current){setRec({tipo:'invalida'});}
        receber('INITIAL_SESSION',null);
      }
    });
    return ()=>{
      vivo=false;
      ++geracao;
      if(timer){clearTimeout(timer);}
      definirTokenH1(null);
      data.subscription.unsubscribe();
    };
  }, []);

  // No app nativo, o PKCE precisa trocar o código explicitamente. O evento de
  // recuperação (ou redirectType retornado pelo SDK) é obrigatório.
  const ultimoLink = useRef<string | null>(null);
  useEffect(() => {
    if (Platform.OS === 'web' || !urlNativa || ultimoLink.current === urlNativa) return;
    const link = linkDeRecuperacao(urlNativa);
    if (!link) return;
    ultimoLink.current = urlNativa;
    setRec({ tipo: 'verificando' });
    setCarregando(false);
    if (link.erro || !link.codigo) { setRec({ tipo: 'invalida' }); return; }
    supabase.auth.exchangeCodeForSession(link.codigo).then(({ data, error }) => {
      if (ultimoLink.current !== urlNativa) return;
      if (error || !data.session) { setRec({ tipo: 'invalida' }); return; }
      const tipo = (data as { redirectType?: string | null }).redirectType;
      if (tipo === 'recovery') { setSessao(data.session); setRec({ tipo: 'senha', uid: data.session.user.id }); }
      else if (!(atualRec.current?.tipo === 'senha' && atualRec.current.uid === data.session.user.id)) setRec({ tipo: 'invalida' });
    }, () => { if (ultimoLink.current === urlNativa) setRec({ tipo: 'invalida' }); });
  }, [urlNativa]);

  const encerrarRecuperacao = useCallback(async () => {
    try {
      // como em sair: cancela o push deste aparelho enquanto ainda há sessão, senão ele seguiria recebendo os avisos da conta
      try { await esquecerAparelho(); } catch { /* não impede encerrar a recuperação */ }
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) return false;
      setSessao(null);
      if (Platform.OS === 'web') window.history.replaceState(null, '', '/');
      setRec(null);
      setCarregando(false);
      return true;
    } catch { return false; }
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

  const sair = useCallback(async () => {
    await esquecerAparelho();
    /* a cópia das casas guardada aqui é desta pessoa ("Só eu", perfil, saldo): não fica para quem usar o aparelho depois (R1) */
    if (uid) { await limparTempoPrograma(uid); await apagarCopias(uid); }
    sairDoGoogle();
    /* só este aparelho: o padrão do Supabase ('global') apaga o login de todos os aparelhos da pessoa, e quem saía no
       computador para testar uma versão nova encontrava o celular pedindo para entrar de novo */
    await supabase.auth.signOut({ scope: 'local' });
  }, [uid]);

  const trocarContaH1=useCallback(async()=>{
    // Não usar o logout que apaga cópias; uma conta recusada não foi admitida.
    try{await supabase.auth.signOut({scope:'local'});}catch{/* manter bloqueio se a sessão não puder ser encerrada */}
  },[]);
  const valor = useMemo(
    () => ({ acessoH1,trocarContaH1,configurado, carregando, sessao: recuperacao ? null : sessao, casas, casa, copia, escolherCasa, mudarApelido, recarregar, sair, recuperacao, encerrarRecuperacao }),
    [acessoH1,trocarContaH1,carregando, sessao, casas, casa, copia, escolherCasa, mudarApelido, recarregar, sair, recuperacao, encerrarRecuperacao],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useSessao() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSessao fora do SessaoProvider');
  return s;
}
