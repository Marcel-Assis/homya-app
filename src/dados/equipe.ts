/* Ajustes › Ajuda: os avisos da equipe (announcements) e as respostas às sugestões (feedback), o que é novo desde a última visita,
   Fale com a gente, Alterar senha e Compartilhar os preços das notas. As mesmas tabelas e funções do PWA
   (js/settings.js). Mandar a sugestão e as chaves vão pela fila; a senha precisa da
   resposta do servidor, então espera (como no PWA). */
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import app from '../../app.json';

import { ler, gravar } from '@/lib/guardado';
import { chamarFuncao, gravarLinha, novoId } from './fila';
import { supabase } from './supabase';
import { useSessao } from './sessao';
import { avisosParaMim, naoVistas, temNovidade, versaoMenor, type Aviso, type Resposta, type Tipo } from './regras/ajuda';
import { traduzirErro } from './entrar';
import { estadoDosPrecos } from './regras/compras';

/* na web o expoConfig pode não vir: a versão do app.json (antes caía em 0.1.0, varredura 04/12) */
export const versaoDoApp = () => Constants.expoConfig?.version ?? app.expo.version;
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

  /* abriu Novidades, onde as respostas aparecem desde que a página Mensagens da equipe saiu (DEC-M-258): as respostas contam como vistas */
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
    novidade: (!!vista && vista.v != null && temNovidade(vista, versaoDoApp(), avisos)) || naoVistas(respostas).length > 0,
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

/* Compartilhar os preços das notas (user_state.share_prices, lido em get_prefs). v182 (F-022, DEC-M-002): null = ainda não respondeu, e o
   app pergunta na confirmação da próxima nota; só o "sim" (true) compartilha. on: null enquanto lê; perguntar: ainda sem resposta. */
export function useCompartilharPrecos() {
  const [valor, setValor] = useState<boolean | null | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    supabase.rpc('get_prefs').then(
      r => vivo && setValor(r.error ? undefined : estadoDosPrecos(r.data)),
      () => {},
    );
    return () => {
      vivo = false;
    };
  }, []);
  const mudar = (v: boolean) => {
    setValor(v);
    chamarFuncao('set_share_prices', { p_on: v }, null);
  };
  return { on: valor === undefined ? null : valor === true, perguntar: valor === null, mudar };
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

/* tirar alguém da casa (v209, Gus 10/12/2026): não tem volta, então espera o servidor, como o sair */
export async function tirarDaCasa(casa: string, pessoa: string): Promise<string | null> {
  const r = await supabase.rpc('remover_morador', { p_casa: casa, p_pessoa: pessoa }).then(
    x => x,
    () => ({ error: { message: 'network' } }),
  );
  if (!r.error) return null;
  return /fetch|network/i.test(r.error.message) ? 'Sem internet. Conecte e tente de novo.' : 'Não deu para tirar da casa agora. Tente de novo.';
}

/* Ajustes › O que avisar (pushCatsHtml, morningHtml e "Avisar quando eu concluir" do PWA): as mesmas escolhas do site, no
   user_state (get_prefs), então valem em todos os aparelhos. Cada mudança vai pela fila e a tela muda na hora */
export const CATEGORIAS_AVISO: [string, string, string][] = [
  ['tarefas', 'Tarefas', 'tarefas do dia, compromissos e o que a casa concluiu'],
  ['compras', 'Compras', 'itens novos na lista, compra concluída e dia de mercado'],
  ['contas', 'Contas', 'conta vencendo e conta paga'],
  ['lembretes', 'Lembretes', 'prazo acabando e documento vencendo'],
  /* as ideias da Mya do dia no celular (Gus 12/12/2026, DEC-M-108): no máximo 1 por dia; no Grátis, 1 por semana com o que se perde */
  ['mya', 'Ideias da Mya', 'no máximo 1 por dia, quando a Mya vê algo que dá para resolver'],
  /* o resumo da semana da casa (Gus 27/12/2026, DEC-M-247; push_off "semana", v243): domingo 19h, abre o Resumo */
  ['semana', 'Resumo da semana', 'domingo às 19h, como foi a semana da casa'],
];
export const SILENCIOS: [number, number][] = [
  [22, 7],
  [21, 8],
  [20, 9],
];
/* v225 (DEC-M-125 a 128): o resumo da manhã e o fechar o dia vêm ligados, cada um na hora escolhida (minutos do dia; null no
   resumo = meia hora depois do silêncio), e "o que a casa faz": 'meu' (padrão), 'tudo' ou 'nada' */
export type CasaFaz = 'meu' | 'tudo' | 'nada';
export type PrefsAvisos = {
  nudges: boolean; notifyDone: boolean; pushOff: string[]; cap: number; de: number; ate: number; manha: boolean;
  manhaAs: number | null; noite: boolean; noiteAs: number; casaFaz: CasaFaz;
};
export const HORAS_DA_MANHA = [360, 420, 450, 480, 540, 600];
export const HORAS_DA_NOITE = [1200, 1230, 1260, 1290];
const PADRAO_AVISOS: PrefsAvisos = { nudges: true, notifyDone: true, pushOff: [], cap: 4, de: 22, ate: 7, manha: true, manhaAs: null, noite: true, noiteAs: 1260, casaFaz: 'meu' };

export function usePrefsAvisos() {
  const [p, setP] = useState<PrefsAvisos | null>(null);
  useEffect(() => {
    let vivo = true;
    supabase.rpc('get_prefs').then(
      r => {
        const d = (r.data ?? {}) as {
          nudges?: boolean; notify_done?: boolean; push_off?: string[]; push_cap?: number; quiet_from?: number; quiet_to?: number; morning?: boolean;
          morning_at?: number | null; evening?: boolean; evening_at?: number | null; house_feed?: string;
        };
        const casaFaz: CasaFaz = d.house_feed === 'tudo' || d.house_feed === 'nada' ? d.house_feed : 'meu';
        if (vivo)
          setP({
            nudges: d.nudges !== false, notifyDone: d.notify_done !== false, pushOff: d.push_off ?? [], cap: d.push_cap ?? 4, de: d.quiet_from ?? 22, ate: d.quiet_to ?? 7,
            manha: d.morning !== false, manhaAs: d.morning_at ?? null, noite: d.evening !== false, noiteAs: d.evening_at ?? 1260, casaFaz,
          });
      },
      () => vivo && setP(PADRAO_AVISOS),
    );
    return () => {
      vivo = false;
    };
  }, []);
  const ligada = (k: string) => !!p && (k === 'lembretes' ? p.nudges : !p.pushOff.includes(k));
  const categoria = (k: string, on: boolean) => {
    if (!p) return;
    if (k === 'lembretes') {
      setP({ ...p, nudges: on });
      return chamarFuncao('set_nudges', { p_on: on }, null);
    }
    setP({ ...p, pushOff: on ? p.pushOff.filter(x => x !== k) : [...p.pushOff.filter(x => x !== k), k] });
    chamarFuncao('set_push_cat', { p_cat: k, p_on: on }, null);
  };
  /* avisos por dia e silêncio: uma chamada com os três valores, como no site */
  const limites = (cap: number, de: number, ate: number) => {
    if (!p) return;
    setP({ ...p, cap, de, ate });
    chamarFuncao('set_push_prefs', { p_cap: cap, p_from: de, p_to: ate }, null);
  };
  const manha = (on: boolean) => {
    if (!p) return;
    setP({ ...p, manha: on });
    chamarFuncao('set_morning', { p_on: on }, null);
  };
  const manhaAs = (min: number) => {
    if (!p) return;
    setP({ ...p, manhaAs: min });
    chamarFuncao('set_morning_at', { p_min: min }, null);
  };
  const noite = (on: boolean, min = p?.noiteAs ?? 1260) => {
    if (!p) return;
    setP({ ...p, noite: on, noiteAs: min });
    chamarFuncao('set_evening', { p_on: on, p_min: min }, null);
  };
  const casaFaz = (modo: CasaFaz) => {
    if (!p) return;
    setP({ ...p, casaFaz: modo });
    chamarFuncao('set_house_feed', { p_mode: modo }, null);
  };
  const concluir = (on: boolean) => {
    if (!p) return;
    setP({ ...p, notifyDone: on });
    chamarFuncao('set_notify_done', { p_on: on }, null);
  };
  return { p, ligada, categoria, limites, manha, manhaAs, noite, casaFaz, concluir };
}
