/* Homya 2 — o chat dentro do app (Gus, 03/12). O servidor (homya-mcp, rota /chat) conversa com a IA usando os mesmos blocos do
   conector; o que muda o Homya volta como proposta e só é aplicado quando a pessoa toca em "Aplicar". Cada mudança aplicada traz o
   caminho de volta ("Desfazer"). A conversa mora só neste aparelho (AsyncStorage, por pessoa): não vai para o banco.
   As mudanças do servidor passam pelo RLS da pessoa, como as da IA conectada; o criar_habito é aplicado aqui, pela fila (useHabitos). */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from './supabase';

export type Proposta = { bloco: string; args: Record<string, unknown>; resumo: string };
/* 'incerta': o app fechou enquanto Aplicar esperava o servidor; não dá para saber se gravou, então o cartão não deixa tentar de novo
   (evita gravar duas vezes) e pede para conferir na tela */
export type EstadoProposta = 'aberta' | 'aplicando' | 'aplicada' | 'dispensada' | 'desfeita' | 'falhou' | 'incerta';
export type Desfazer = { bloco: string; args: Record<string, unknown> } | null;
export type PropostaNaConversa = Proposta & { id: string; estado: EstadoProposta; nota?: string; desfazer?: Desfazer };
/* casa: a casa em que a resposta foi gerada; as propostas dela só se aplicam e se desfazem nessa casa */
/* acoes: os próximos pedidos que viram botões; falha: a resposta que não veio (não fica guardada nem vai para a IA, e tem "Tentar de novo") */
/* fontes: os links da pesquisa na web que a resposta usou (só https) */
export type Fonte = { url: string; titulo: string };
export type MensagemChat = { id: string; papel: 'pessoa' | 'homya'; texto: string; em: string; casa?: string | null; propostas?: PropostaNaConversa[]; acoes?: string[]; fontes?: Fonte[]; falha?: boolean };

export const MAX_LETRAS = 600; // o mesmo limite do servidor (chat.ts)
const GUARDAR = 60; // mensagens que ficam no aparelho
const chave = (eu: string) => `homya.h2.chat.${eu}`;
const novoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export async function lerConversaLocal(eu: string): Promise<MensagemChat[]> {
  try {
    return restaurarConversa(JSON.parse((await AsyncStorage.getItem(chave(eu))) ?? '[]'));
  } catch {
    return [];
  }
}
/** A conversa guardada, sem estado pela metade: o que estava "aplicando" quando o app fechou vira "incerta". */
export function restaurarConversa(v: unknown): MensagemChat[] {
  if (!Array.isArray(v)) return [];
  return (v as MensagemChat[]).filter(m => !m.falha).map(m =>
    m.propostas?.some(p => p.estado === 'aplicando')
      ? {
          ...m,
          propostas: m.propostas.map(p =>
            p.estado === 'aplicando' ? { ...p, estado: 'incerta' as const, nota: 'O app fechou antes da resposta. Confira se já mudou antes de pedir de novo.' } : p,
          ),
        }
      : m,
  );
}

/** A proposta só vale na casa em que foi feita (a resposta antiga, sem casa guardada, vale na atual). */
export const casaDaProposta = (m: Pick<MensagemChat, 'casa'>, atual: string | null) =>
  m.casa === undefined ? { casa: atual, outra: false } : { casa: m.casa, outra: m.casa !== atual };

export async function guardarConversaLocal(eu: string, ms: MensagemChat[]) {
  try { await AsyncStorage.setItem(chave(eu), JSON.stringify(ms.filter(m => !m.falha).slice(-GUARDAR))); } catch { /* sem espaço: a conversa só não fica guardada */ }
}
export async function apagarConversaLocal(eu: string) {
  try { await AsyncStorage.removeItem(chave(eu)); } catch { /* nada */ }
}

export const mensagemDaPessoa = (texto: string): MensagemChat => ({ id: novoId(), papel: 'pessoa', texto: texto.trim(), em: new Date().toISOString() });

/** O que vai para o servidor: só papel e texto (a proposta não volta para a IA; o resumo dela, sim, como texto da resposta). */
export function historicoParaEnviar(ms: MensagemChat[]) {
  return ms.filter(m => !m.falha).slice(-12).map(m => ({
    papel: m.papel,
    texto: m.propostas?.length ? `${m.texto}\n(Propostas: ${m.propostas.map(p => `${p.resumo} [${p.estado}]`).join('; ')})` : m.texto,
  }));
}

const hhmm = (d = new Date()) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** As fontes que vieram do servidor: só https, com título curto, até 4. */
export function lerFontes(v: unknown): Fonte[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((f): f is Fonte => !!f && typeof f.url === 'string' && /^https:\/\/\S+$/.test(f.url) && typeof f.titulo === 'string')
    .slice(0, 4)
    .map(f => ({ url: f.url, titulo: f.titulo.slice(0, 80) }));
}

/** Manda a conversa e devolve a resposta do Homya (com as propostas), ou uma mensagem de erro legível. */
export async function perguntar(ms: MensagemChat[], casa: string | null): Promise<MensagemChat> {
  const resposta = (texto: string, propostas: Proposta[] = [], acoes: string[] = [], falha = false, fontes: Fonte[] = []): MensagemChat => ({
    id: novoId(), papel: 'homya', texto, em: new Date().toISOString(), casa,
    propostas: propostas.map(p => ({ ...p, id: novoId(), estado: 'aberta' as const })),
    ...(acoes.length ? { acoes } : {}),
    ...(fontes.length ? { fontes } : {}),
    ...(falha ? { falha } : {}),
  });
  const semRede = () => resposta('Não consegui falar com o Homya agora. Confira a internet e tente de novo.', [], [], true);
  try {
    const { data, error } = await supabase.functions.invoke('homya-mcp/chat', { body: { mensagens: historicoParaEnviar(ms), agora: hhmm(), ...(casa ? { casa } : {}) } });
    if (error || !data || typeof data.texto !== 'string') return semRede();
    const acoes = Array.isArray(data.acoes) ? data.acoes.filter((a: unknown): a is string => typeof a === 'string').slice(0, 3) : [];
    return resposta(data.texto, Array.isArray(data.propostas) ? data.propostas : [], acoes, data.fonte === 'falha', lerFontes(data.fontes));
  } catch {
    return semRede();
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

export type ResultadoAplicar = { ok: boolean; texto: string; desfazer: Desfazer };

/** O pacote (Gus 04/12): a lista inteira vai numa ida só e volta o resultado de cada uma, na mesma ordem. */
export async function aplicarLoteNoServidor(itens: { bloco: string; args: Record<string, unknown> }[], casa: string | null): Promise<ResultadoAplicar[]> {
  const falhou = (): ResultadoAplicar[] => itens.map(() => ({ ok: false, texto: 'Não deu para aplicar agora. Tente de novo.', desfazer: null }));
  if (!itens.length) return [];
  try {
    const { data, error } = await supabase.functions.invoke('homya-mcp/chat', { body: { aplicar: itens, ...(casa ? { casa } : {}) } });
    if (error || !data || !Array.isArray(data.resultados) || data.resultados.length !== itens.length) return falhou();
    return (data.resultados as Partial<ResultadoAplicar>[]).map(r => ({ ok: !!r?.ok, texto: String(r?.texto ?? ''), desfazer: r?.desfazer ?? null }));
  } catch {
    return falhou();
  }
}

/** As propostas de uma resposta com duas ou mais viram um pacote: um cartão, um Aplicar e um Desfazer para tudo. */
export const ehPacote = (m: Pick<MensagemChat, 'propostas'>) => (m.propostas?.length ?? 0) > 1;

/** O que o Aplicar do pacote ainda aplica (as abertas e as que falharam) e o que o Desfazer desfaz (as aplicadas, da última para a primeira). */
export function partesDoPacote(ps: PropostaNaConversa[]) {
  const aplicar = ps.filter(p => p.estado === 'aberta' || p.estado === 'falhou');
  const desfazer = ps.filter(p => p.estado === 'aplicada' && p.desfazer).reverse();
  const feitas = ps.filter(p => p.estado === 'aplicada').length;
  return { aplicar, desfazer, feitas, total: ps.length };
}
