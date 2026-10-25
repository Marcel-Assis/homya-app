/* Eu › Ajuda: os avisos da equipe (announcements) e as respostas às sugestões (feedback), o que é novo desde a última visita,
   Fale com a gente, Alterar senha, Agenda no celular e Compartilhar os preços das notas. As mesmas tabelas e funções do PWA
   (js/settings.js e js/compromissos.js). Mandar a sugestão e as chaves vão pela fila; a senha e o link da agenda precisam da
   resposta do servidor, então esperam (como no PWA). */
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

import { ler, gravar } from '@/lib/guardado';
import { chamarFuncao, gravarLinha, novoId } from './fila';
import { supabase } from './supabase';
import { useSessao } from './sessao';
import { avisosParaMim, linkDaAgenda, naoVistas, temNovidade, versaoMenor, type Aviso, type Resposta, type Tipo } from './regras/ajuda';
import { traduzirErro } from './entrar';

export const versaoDoApp = () => Constants.expoConfig?.version ?? '0.1.0';
const plataforma = () => (Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'desktop');
const kVista = (uid: string) => `homya-novidades-${uid}`;

/* os avisos e as respostas: lidos ao abrir o Eu; sem internet, fica o que veio da última vez */
export type Equipe = ReturnType<typeof useEquipe>;

export function useEquipe() {
  const { sessao } = useSessao();
  const uid = sessao?.user.id ?? null;
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [respostas, setRespostas] = useState<Resposta[]>([]);
  const [vista, setVista] = useState<{ v: string | null; aviso: string | null } | null>(null);

  const reler = useCallback(async () => {
    if (!uid) return;
    const [a, r] = await Promise.all([
      supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(10),
      supabase.from('feedback').select('id, kind, message, created_at, reply, replied_at, reply_seen_at').not('reply', 'is', null).order('replied_at', { ascending: false }).limit(20),
    ]).catch(() => [null, null]);
    if (a && !a.error) setAvisos(avisosParaMim((a.data ?? []) as Aviso[], plataforma(), new Date()));
    if (r && !r.error) setRespostas((r.data ?? []) as Resposta[]);
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    ler<{ v: string | null; aviso: string | null }>(kVista(uid), { v: null, aviso: null }).then(setVista);
    reler();
  }, [uid, reler]);

  /* abriu Novidades: tudo o que estava lá conta como visto, e o banco conta quem viu cada aviso (ignora repetidos) */
  const verNovidades = useCallback(() => {
    if (!uid) return;
    const v = { v: versaoMenor(versaoDoApp()), aviso: avisos[0]?.created_at ?? vista?.aviso ?? null };
    setVista(v);
    gravar(kVista(uid), v);
    if (avisos.length) chamarFuncao('seen_announcements', { p_ids: avisos.map(a => a.id) }, null);
  }, [uid, avisos, vista]);

  /* abriu Mensagens da equipe: as respostas contam como vistas */
  const verRespostas = useCallback(() => {
    const ids = naoVistas(respostas).map(r => r.id);
    if (!ids.length) return;
    const agora = new Date().toISOString();
    setRespostas(xs => xs.map(r => (r.reply_seen_at ? r : { ...r, reply_seen_at: agora })));
    chamarFuncao('feedback_seen', { p_ids: ids }, null);
  }, [respostas]);

  return {
    avisos,
    respostas,
    /* a primeira vez neste aparelho não acende: quem abre o app pela primeira vez não tem "novo" para ver */
    novidade: !!vista && vista.v != null && temNovidade(vista, versaoDoApp(), avisos),
    primeira: !!vista && vista.v == null,
    verNovidades,
    verRespostas,
    reler,
  };
}

/* Fale com a gente: vai pela fila (sem internet, sai depois). Junto vão a versão e o aparelho, para a equipe poder ajudar */
export function mandarSugestao(kind: Tipo, msg: string, casa: string | null) {
  gravarLinha(
    'feedback',
    { id: novoId() }, // cada mensagem é uma linha: sem o id, duas seguidas virariam uma na fila
    {
      ins: {
        household_id: casa,
        kind,
        message: msg.slice(0, 2000),
        app_version: versaoDoApp().slice(0, 20),
        user_agent: `app ${Platform.OS} ${Platform.Version ?? ''}`.slice(0, 300),
      },
    },
    null,
  );
}

/* quem entrou com e-mail e senha (quem entra pelo Google não tem senha no Homya) */
export const temSenha = (u: { app_metadata?: { provider?: string; providers?: string[] } } | null | undefined) =>
  !!u && (u.app_metadata?.providers ?? [u.app_metadata?.provider]).includes('email');

export async function alterarSenha(senha: string): Promise<string | null> {
  const { error } = await supabase.auth.updateUser({ password: senha }).catch(() => ({ error: { message: 'network' } }));
  if (!error) return null;
  const m = error.message.toLowerCase();
  if (m.includes('different from the old')) return 'A senha nova precisa ser diferente da atual.';
  if (m.includes('weak') || m.includes('pwned')) return 'Essa senha é fácil de adivinhar. Misture letras, números e uma palavra só sua.';
  if (m.includes('reauthentication') || m.includes('recent')) return 'Por segurança, saia e entre de novo antes de trocar a senha.';
  return traduzirErro(error.message);
}

/* Agenda no celular: o link é da pessoa (agenda_link); trocar desliga o antigo */
export async function linkAgenda(novo: boolean): Promise<{ url: string } | { erro: string }> {
  const r = await supabase.rpc('agenda_link', { p_new: novo }).then(
    x => x,
    () => ({ data: null, error: { message: 'network' }, status: 0 }),
  );
  if (r.error || !r.data) {
    if (/fetch|network/i.test(r.error?.message ?? '') || ('status' in r && r.status === 0)) return { erro: 'Sem internet: o link aparece quando a conexão voltar.' };
    return { erro: `Não deu para ${novo ? 'trocar' : 'pegar'} o link. Tente de novo.` };
  }
  return { url: linkDaAgenda(process.env.EXPO_PUBLIC_SUPABASE_URL ?? '', String(r.data)) };
}

/* Compartilhar os preços das notas (user_state.share_prices, lido em get_prefs; ligado por padrão) */
export function useCompartilharPrecos() {
  const [on, setOn] = useState<boolean | null>(null);
  useEffect(() => {
    let vivo = true;
    supabase.rpc('get_prefs').then(
      r => vivo && setOn(!(r.data && (r.data as { share_prices?: boolean }).share_prices === false)),
      () => vivo && setOn(true),
    );
    return () => {
      vivo = false;
    };
  }, []);
  const mudar = (v: boolean) => {
    setOn(v);
    chamarFuncao('set_share_prices', { p_on: v }, null);
  };
  return { on, mudar };
}

/* sair da casa: não tem volta, então espera o servidor (leave_household, como no PWA) */
export async function sairDaCasa(id: string): Promise<string | null> {
  const r = await supabase.rpc('leave_household', { p_household_id: id }).then(
    x => x,
    () => ({ error: { message: 'network' } }),
  );
  if (!r.error) return null;
  return /fetch|network/i.test(r.error.message) ? 'Sem internet. Conecte e tente de novo.' : 'Não deu para sair da casa agora. Tente de novo.';
}
