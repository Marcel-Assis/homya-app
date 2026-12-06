/* Homya 2 — a área fechada dentro do app (ADR 0005): só abre para quem tem app_metadata.homya_2 (o admin liga; a pessoa não
   consegue mudar). Aqui a pessoa conecta a própria IA ao Homya (o conector MCP, supabase/functions/homya-mcp), vê quais IAs têm
   acesso e desconecta, e vê o que cada IA fez (public.h2_registro, v191). Os acessos são do próprio OAuth do Supabase Auth.
   Tudo aqui é online, como a memória do assistente: a tela mostra na hora se não deu. */
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';

import { useDados } from './dados';
import { planoDe } from './regras/planos';
import { useSessao } from './sessao';
import { solto, supabase } from './supabase';

const URL_SUPABASE = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
/** O endereço que a pessoa cola na IA dela (Claude, ChatGPT...). */
export const ENDERECO_CONECTOR = `${URL_SUPABASE}/functions/v1/homya-mcp`;

export type Acesso = { clienteId: string; nome: string; desde: string };
export type Registro = { id: string; cliente: string; bloco: string; resumo: string; created_at: string };

/** Só quem tem a flag no app_metadata. O conector e o banco conferem de novo. */
export function useHomya2Liberado() {
  const { sessao } = useSessao();
  return sessao?.user.app_metadata?.homya_2 === true;
}

/** A IA do Homya no app (o chat e o campo das abas que leva a ele): só no Plus (Gus 06/12/2026, v200), o da pessoa ou o de alguém
 *  da casa, ou com a flag de testes. Na web vale o plano de verdade (o "Plus para todos" da web não paga a IA). O servidor confere a cota. */
export function useIALiberada() {
  const flag = useHomya2Liberado();
  const { dados } = useDados();
  return flag || planoDe('', dados.perfil.planos) === 'plus';
}

/** As IAs que a pessoa autorizou (o Supabase Auth guarda; aqui só lemos). null = não deu para ler. */
export async function lerAcessos(): Promise<Acesso[] | null> {
  try {
    const { data, error } = await supabase.auth.oauth.listGrants();
    if (error || !Array.isArray(data)) return null;
    return data
      .map(g => ({ clienteId: g.client.id, nome: g.client.name || 'IA sem nome', desde: g.granted_at }))
      .sort((a, b) => b.desde.localeCompare(a.desde));
  } catch {
    return null;
  }
}

/** Desconecta a IA: o Supabase apaga as sessões e os tokens dela na hora. */
export async function desconectar(clienteId: string): Promise<boolean> {
  try {
    const { error } = await supabase.auth.oauth.revokeGrant({ clientId: clienteId });
    return !error;
  } catch {
    return false;
  }
}

export async function lerRegistro(): Promise<Registro[] | null> {
  const { data, error } = await supabase.from('h2_registro').select('id,cliente,bloco,resumo,created_at').order('created_at', { ascending: false }).limit(50);
  return error ? null : data;
}

export async function apagarRegistro(): Promise<boolean> {
  const { data: s } = await supabase.auth.getSession();
  const eu = s.session?.user.id;
  if (!eu) return false;
  const { error } = await supabase.from('h2_registro').delete().eq('owner_id', eu);
  return !error;
}

/* ---- o que a IA lembra (memória de preferências, v190 liberada pela v193; Gus 04/12, DEC-M-026) ----
   Só da pessoa (RLS). Esquecer usa a função do banco, que vale mesmo sem a flag (direito do titular); o Desfazer guarda de novo. */
export type Lembranca = { id: string; categoria: string; chave: string; valor: string };

export async function lerMemoria(): Promise<Lembranca[] | null> {
  const { data, error } = await supabase.from('memory_facts').select('id,categoria,chave,valor').order('updated_at', { ascending: false }).limit(300);
  return error ? null : data;
}
export async function esquecerMemoria(id: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('assistente_memoria_apagar', { p_id: id });
  return !error && data === true;
}
export async function voltarMemoria(m: Lembranca): Promise<boolean> {
  // p_id e p_valido_ate nulos de propósito (guardar de novo, sem validade): o cliente sem tipos aceita o null
  const { error } = await solto.rpc('assistente_memoria_salvar', { p_id: null, p_categoria: m.categoria, p_chave: m.chave, p_valor: m.valor, p_valido_ate: null, p_versao: 1, p_fonte: 'usuario' });
  return !error;
}

/* ---- a tela de consentimento (homya.app/oauth/consent?authorization_id=...) ----
   Sem login, o Portão manda para Entrar e o endereço se perde; por isso o pedido fica guardado nesta aba do navegador até a
   pessoa entrar, e o Portão volta para cá (useRetomarConsentimento). */
const CHAVE = 'homya.oauth.pendente';
const ehId = (s: string | null): s is string => !!s && /^[A-Za-z0-9_-]{8,128}$/.test(s);

function guardarDoEndereco() {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.location) return;
  try {
    if (window.location.pathname.replace(/\/$/, '') !== '/oauth/consent') return;
    const id = new URLSearchParams(window.location.search).get('authorization_id');
    if (ehId(id)) window.sessionStorage.setItem(CHAVE, id);
  } catch { /* sem sessionStorage: a pessoa abre o link de novo depois de entrar */ }
}
guardarDoEndereco(); // antes do roteador trocar o endereço

export function consentimentoPendente(): string | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    const id = window.sessionStorage.getItem(CHAVE);
    return ehId(id) ? id : null;
  } catch {
    return null;
  }
}
export function esquecerConsentimento() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try { window.sessionStorage.removeItem(CHAVE); } catch { /* nada */ }
}

/** No Portão: assim que houver sessão e a tela estiver montada, volta para o pedido de acesso que ficou guardado. */
export function useRetomarConsentimento(comSessao: boolean, pronto: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!comSessao || !pronto) return;
    const id = consentimentoPendente();
    if (!id) return;
    if (typeof window !== 'undefined' && window.location?.pathname.replace(/\/$/, '') === '/oauth/consent') return; // já está lá
    router.replace({ pathname: '/oauth/consent', params: { authorization_id: id } });
  }, [comSessao, pronto, router]);
}
