/* Homya 2 — o chat dentro do app (Gus, 03/12). O servidor (homya-mcp, rota /chat) conversa com a IA usando os mesmos blocos do
   conector; o que muda o Homya volta como proposta e só é aplicado quando a pessoa toca em "Aplicar". Cada mudança aplicada traz o
   caminho de volta ("Desfazer"). A conversa mora só neste aparelho (AsyncStorage, por pessoa): não vai para o banco.
   As mudanças do servidor passam pelo RLS da pessoa, como as da IA conectada; o criar_habito é aplicado aqui, pela fila (useHabitos). */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from './supabase';

export type Proposta = { bloco: string; args: Record<string, unknown>; resumo: string };
export type EstadoProposta = 'aberta' | 'aplicando' | 'aplicada' | 'dispensada' | 'desfeita' | 'falhou';
export type Desfazer = { bloco: string; args: Record<string, unknown> } | null;
export type PropostaNaConversa = Proposta & { id: string; estado: EstadoProposta; nota?: string; desfazer?: Desfazer };
export type MensagemChat = { id: string; papel: 'pessoa' | 'homya'; texto: string; em: string; propostas?: PropostaNaConversa[] };

export const MAX_LETRAS = 600; // o mesmo limite do servidor (chat.ts)
const GUARDAR = 60; // mensagens que ficam no aparelho
const chave = (eu: string) => `homya.h2.chat.${eu}`;
const novoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export async function lerConversaLocal(eu: string): Promise<MensagemChat[]> {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(chave(eu))) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
export async function guardarConversaLocal(eu: string, ms: MensagemChat[]) {
  try { await AsyncStorage.setItem(chave(eu), JSON.stringify(ms.slice(-GUARDAR))); } catch { /* sem espaço: a conversa só não fica guardada */ }
}
export async function apagarConversaLocal(eu: string) {
  try { await AsyncStorage.removeItem(chave(eu)); } catch { /* nada */ }
}

export const mensagemDaPessoa = (texto: string): MensagemChat => ({ id: novoId(), papel: 'pessoa', texto: texto.trim(), em: new Date().toISOString() });

/** O que vai para o servidor: só papel e texto (a proposta não volta para a IA; o resumo dela, sim, como texto da resposta). */
export function historicoParaEnviar(ms: MensagemChat[]) {
  return ms.slice(-12).map(m => ({
    papel: m.papel,
    texto: m.propostas?.length ? `${m.texto}\n(Propostas: ${m.propostas.map(p => `${p.resumo} [${p.estado}]`).join('; ')})` : m.texto,
  }));
}

const hhmm = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Manda a conversa e devolve a resposta do Homya (com as propostas), ou uma mensagem de erro legível. */
export async function perguntar(ms: MensagemChat[], casa: string | null): Promise<MensagemChat> {
  const resposta = (texto: string, propostas: Proposta[] = []): MensagemChat => ({
    id: novoId(), papel: 'homya', texto, em: new Date().toISOString(),
    propostas: propostas.map(p => ({ ...p, id: novoId(), estado: 'aberta' as const })),
  });
  try {
    const { data, error } = await supabase.functions.invoke('homya-mcp/chat', { body: { mensagens: historicoParaEnviar(ms), agora: hhmm(), ...(casa ? { casa } : {}) } });
    if (error || !data || typeof data.texto !== 'string') return resposta('Não consegui falar com o Homya agora. Confira a internet e tente de novo.');
    return resposta(data.texto, Array.isArray(data.propostas) ? data.propostas : []);
  } catch {
    return resposta('Não consegui falar com o Homya agora. Confira a internet e tente de novo.');
  }
}

/** Aplica no servidor uma proposta (ou o caminho de volta dela). */
export async function aplicarNoServidor(bloco: string, args: Record<string, unknown>, casa: string | null): Promise<{ ok: boolean; texto: string; desfazer: Desfazer }> {
  try {
    const { data, error } = await supabase.functions.invoke('homya-mcp/chat', { body: { aplicar: { bloco, args }, ...(casa ? { casa } : {}) } });
    if (error || !data) return { ok: false, texto: 'Não deu para aplicar agora. Tente de novo.', desfazer: null };
    return { ok: !!data.ok, texto: String(data.texto ?? ''), desfazer: data.desfazer ?? null };
  } catch {
    return { ok: false, texto: 'Não deu para aplicar agora. Tente de novo.', desfazer: null };
  }
}
