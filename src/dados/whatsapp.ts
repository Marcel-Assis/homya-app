/* Mya no WhatsApp (piloto, 12/12/2026): o app conecta, confere e desconecta o WhatsApp da pessoa (Sua Mya › WhatsApp, só com a flag
   homya_2). Tudo online, como a área de Conectar a sua IA: conectar precisa do servidor (supabase/functions/homya-whatsapp, rota /app),
   por isso não passa pela fila. O servidor confere o login, a flag e de quem é cada vínculo; o app só mostra.
   Fluxo: criar (código + link wa.me) → a pessoa manda a mensagem pronta → o app vê "recebido" com o nome e o final do número →
   Confirmar abre a tela de permissão do Homya → o servidor cria o vínculo e avisa no WhatsApp. */
import { Linking } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

import { supabase } from './supabase';

export type Conexao = { id: string; casa_padrao: string | null; ultimo_uso: string };
export type Codigo = { id: string; codigo: string; link: string; expira: string };
export type EstadoDoCodigo = { estado: 'aberto' | 'recebido' | 'confirmado'; rotulo: string | null };
export type FalhaWhatsApp = 'piloto' | 'pausado' | 'limite' | 'rede';

/** O nome do acesso na lista do OAuth (Conectar a sua IA): o mesmo cadastrado no Supabase Auth. */
export const NOME_DO_ACESSO = 'Homya no WhatsApp';
/** Para onde a tela de permissão volta (HOMYA_WA_VOLTA no servidor). */
export const VOLTA_DA_PERMISSAO = 'https://homya.app/eu/mya';

async function pedir<T>(corpo: Record<string, unknown>): Promise<T | FalhaWhatsApp> {
  try {
    const { data, error } = await supabase.functions.invoke('homya-whatsapp/app', { body: corpo });
    if (error) {
      const st = (error as { context?: { status?: number } }).context?.status;
      return st === 403 ? 'piloto' : st === 503 ? 'pausado' : st === 429 ? 'limite' : 'rede';
    }
    return data as T;
  } catch {
    return 'rede';
  }
}
export const ehFalha = (x: unknown): x is FalhaWhatsApp => typeof x === 'string';

export const lerConexoes = async () => {
  const r = await pedir<{ conexoes: Conexao[] }>({ acao: 'listar' });
  return ehFalha(r) ? r : r.conexoes;
};
export const criarCodigo = () => pedir<Codigo>({ acao: 'criar' });
export const estadoDoCodigo = (id: string) => pedir<EstadoDoCodigo>({ acao: 'estado', id });

/** Abre o WhatsApp com a mensagem pronta. */
export const abrirWhatsApp = (link: string) => Linking.openURL(link);

/** Confirmar: abre a tela de permissão do Homya. true = voltou dizendo que deu certo (ou o navegador fechou e é preciso reler). */
export async function confirmar(id: string): Promise<'ok' | 'erro' | 'fechou' | FalhaWhatsApp> {
  const r = await pedir<{ endereco: string }>({ acao: 'confirmar', id });
  if (ehFalha(r)) return r;
  const res = await WebBrowser.openAuthSessionAsync(r.endereco, VOLTA_DA_PERMISSAO);
  if (res.type !== 'success') return 'fechou';
  return /[?&]whatsapp=ok\b/.test(res.url) ? 'ok' : 'erro';
}

/** Desconectar: o servidor apaga o vínculo e o token; o app também tira o acesso do OAuth com a sessão da própria pessoa. */
export async function desconectar(id: string): Promise<boolean> {
  const r = await pedir<{ ok: boolean }>({ acao: 'desconectar', id });
  try {
    const { data } = await supabase.auth.oauth.listGrants();
    for (const g of Array.isArray(data) ? data : []) if (g.client.name === NOME_DO_ACESSO) await supabase.auth.oauth.revokeGrant({ clientId: g.client.id });
  } catch { /* o servidor já apagou o token */ }
  return !ehFalha(r) && r.ok;
}

export const escolherCasaDeSempre = async (id: string, casa: string) => {
  const r = await pedir<{ ok: boolean }>({ acao: 'padrao', id, casa });
  return !ehFalha(r) && r.ok;
};

/** "agora há pouco", "há 3 dias": quando o WhatsApp foi usado pela última vez. */
export function usadoHa(iso: string, agora = Date.now()): string {
  const min = Math.max(0, Math.round((agora - new Date(iso).getTime()) / 60_000));
  if (min < 60) return 'usado agora há pouco';
  const h = Math.round(min / 60);
  if (h < 24) return `usado há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? 'usado ontem' : `usado há ${d} dias`;
}
