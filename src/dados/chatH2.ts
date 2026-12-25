/* Homya 2 — o chat dentro do app (Gus, 03/12). O servidor (homya-mcp, rota /chat) conversa com a IA usando os mesmos blocos do
   conector; o que muda o Homya volta como proposta e só é aplicado quando a pessoa toca em "Aplicar". Cada mudança aplicada traz o
   caminho de volta ("Desfazer"). A conversa mora só neste aparelho (AsyncStorage, por pessoa): não vai para o banco.
   As mudanças do servidor passam pelo RLS da pessoa, como as da IA conectada; o criar_habito é aplicado aqui, pela fila (useHabitos). */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

import { supabase } from './supabase';
import { semInternos } from './regras/escolhasDoCartao';
import { usoEmPorcento } from './regras/usoIA';
import { jeitoDeFalarDaMya } from '@/components/ui/mya/aparencia';
import { hora } from '@/lib/datas';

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
/* destaque: o cartão da resposta, como o da tela de boas-vindas (Gus 08/12/2026), montado pelo servidor (chat.ts, separarDestaque) */
export type Destaque = { rotulo: string; valor: string; pilula: string | null; tom: 'ok' | 'alerta' | 'erro'; detalhe: string | null };
export type MensagemChat = { id: string; papel: 'pessoa' | 'homya'; texto: string; em: string; casa?: string | null; propostas?: PropostaNaConversa[]; acoes?: string[]; destaque?: Destaque; fontes?: Fonte[]; falha?: boolean; parada?: boolean };

/** Confere o cartão que veio do servidor (nada de campo torto na tela). */
export function lerDestaque(v: unknown): Destaque | null {
  if (typeof v !== 'object' || v === null) return null;
  const d = v as Record<string, unknown>;
  const txt = (x: unknown, max: number) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, max) : null);
  const valor = txt(d.valor, 24);
  if (!valor) return null;
  return {
    rotulo: txt(d.rotulo, 32) ?? 'RESPOSTA',
    valor,
    pilula: txt(d.pilula, 18),
    tom: d.tom === 'alerta' || d.tom === 'erro' ? d.tom : 'ok',
    detalhe: txt(d.detalhe, 140),
  };
}

/* os ids que a proposta mexeu, para a IA saber de qual coisa a conversa fala no pedido seguinte ("muda essa para amanhã") */
const idsDa = (args: Record<string, unknown>) =>
  Object.entries(args).filter(([k, v]) => k.endsWith('_id') && typeof v === 'string').map(([k, v]) => `${k} ${v}`).join(', ');

export const MAX_LETRAS = 2000; // o mesmo limite do servidor (chat.ts): dá para colar a lista da planilha ou um extrato (Gus 10/12/2026)
const GUARDAR = 60; // mensagens que ficam no aparelho
const chave = (eu: string) => `homya.h2.chat.${eu}`;
const novoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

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

/* Várias conversas, como no ChatGPT (Gus 04/12): guardadas só neste aparelho. Um índice (id, título, quando) e cada conversa na
   própria chave; ficam as 30 mais recentes. A conversa única de antes (homya.h2.chat.<eu>) vira a primeira da lista. */
export type ConversaSalva = { id: string; titulo: string; em: string };
export const MAX_CONVERSAS = 30;
const chaveIndice = (eu: string) => `homya.h2.conversas.${eu}`;
const chaveConversa = (eu: string, id: string) => `homya.h2.chat.${eu}.${id}`;
export const novaConversaId = () => novoId();

/** O título é o primeiro pedido da pessoa, numa linha e curto. */
export function tituloDaConversa(ms: MensagemChat[]): string {
  const t = (ms.find(m => m.papel === 'pessoa')?.texto ?? '').replace(/\s+/g, ' ').trim();
  return !t ? 'Conversa nova' : t.length > 48 ? `${t.slice(0, 47).trimEnd()}…` : t;
}
/** Põe a conversa no topo do índice (a mais recente primeiro) e devolve também as que saíram por passar do máximo. */
export function juntarNoIndice(lista: ConversaSalva[], c: ConversaSalva, max = MAX_CONVERSAS): { lista: ConversaSalva[]; fora: string[] } {
  const todas = [c, ...lista.filter(x => x.id !== c.id)];
  return { lista: todas.slice(0, max), fora: todas.slice(max).map(x => x.id) };
}
/** Quando foi, para a lista: a hora se foi hoje, "ontem", ou o dia e o mês. */
export function quandoDaConversa(em: string, agora = new Date()): string {
  const d = new Date(em);
  if (Number.isNaN(d.getTime())) return '';
  const dia = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const dif = Math.round((dia(agora) - dia(d)) / 86_400_000);
  if (dif === 0) return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (dif === 1) return 'ontem';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export async function lerConversas(eu: string): Promise<ConversaSalva[]> {
  try {
    const lista = JSON.parse((await AsyncStorage.getItem(chaveIndice(eu))) ?? '[]') as ConversaSalva[];
    if (Array.isArray(lista) && lista.length) return lista.filter(c => c && typeof c.id === 'string');
    // a conversa única de antes vira a primeira da lista (uma vez)
    const antiga = restaurarConversa(JSON.parse((await AsyncStorage.getItem(chave(eu))) ?? '[]'));
    if (!antiga.length) return [];
    const c = { id: novoId(), titulo: tituloDaConversa(antiga), em: antiga[antiga.length - 1].em };
    await AsyncStorage.setItem(chaveConversa(eu, c.id), JSON.stringify(antiga));
    await AsyncStorage.setItem(chaveIndice(eu), JSON.stringify([c]));
    await AsyncStorage.removeItem(chave(eu));
    return [c];
  } catch {
    return [];
  }
}
export async function lerConversaLocal(eu: string, id: string): Promise<MensagemChat[]> {
  try {
    return restaurarConversa(JSON.parse((await AsyncStorage.getItem(chaveConversa(eu, id))) ?? '[]'));
  } catch {
    return [];
  }
}
/** Guarda a conversa e a põe no topo da lista; devolve a lista nova (ou null se não deu para guardar). */
export async function guardarConversaLocal(eu: string, id: string, ms: MensagemChat[]): Promise<ConversaSalva[] | null> {
  const guardar = ms.filter(m => !m.falha).slice(-GUARDAR);
  if (!guardar.length) return null;
  try {
    await AsyncStorage.setItem(chaveConversa(eu, id), JSON.stringify(guardar));
    const atual = JSON.parse((await AsyncStorage.getItem(chaveIndice(eu))) ?? '[]') as ConversaSalva[];
    const { lista, fora } = juntarNoIndice(Array.isArray(atual) ? atual : [], { id, titulo: tituloDaConversa(guardar), em: guardar[guardar.length - 1].em });
    await AsyncStorage.setItem(chaveIndice(eu), JSON.stringify(lista));
    await Promise.all(fora.map(f => AsyncStorage.removeItem(chaveConversa(eu, f))));
    return lista;
  } catch {
    return null; // sem espaço: a conversa só não fica guardada
  }
}
export async function apagarConversaLocal(eu: string, id: string): Promise<ConversaSalva[]> {
  try {
    await AsyncStorage.removeItem(chaveConversa(eu, id));
    const atual = (JSON.parse((await AsyncStorage.getItem(chaveIndice(eu))) ?? '[]') as ConversaSalva[]).filter(c => c.id !== id);
    await AsyncStorage.setItem(chaveIndice(eu), JSON.stringify(atual));
    return atual;
  } catch {
    return [];
  }
}

export const mensagemDaPessoa = (texto: string): MensagemChat => ({ id: novoId(), papel: 'pessoa', texto: texto.trim(), em: new Date().toISOString() });

/** O que vai para o servidor: só papel e texto (a proposta não volta para a IA; o resumo dela, sim, como texto da resposta). */
export function historicoParaEnviar(ms: MensagemChat[]) {
  return ms.filter(m => !m.falha).slice(-12).map(m => ({
    papel: m.papel,
    texto: [
      m.texto,
      m.destaque ? `(Cartão: ${m.destaque.rotulo} ${m.destaque.valor}${m.destaque.detalhe ? `, ${m.destaque.detalhe}` : ''})` : '',
      m.propostas?.length ? `(Propostas: ${m.propostas.map(p => `${p.resumo} [${p.estado}]${idsDa(p.args) ? ` {${p.bloco}: ${idsDa(p.args)}}` : ''}`).join('; ')})` : '',
    ].filter(Boolean).join('\n'),
  }));
}

/* Lembrar das últimas conversas (Gus 10/12/2026, lote A da "IA menos limitada"): conversa nova começava do zero. Vai o título,
   o dia e o que ficou de cada uma das 3 últimas (o que a pessoa pediu e o que foi aplicado), já guardadas neste aparelho. */
export type Recente = { titulo: string; quando: string; resumo: string };
export const MAX_RECENTES = 3;
const ESTADO_NO_RESUMO: Partial<Record<EstadoProposta, string>> = { aplicada: 'aplicado', desfeita: 'desfeito', dispensada: 'não quis', aberta: 'não aplicado' };
/** O que ficou de uma conversa, curto: os pedidos da pessoa e as propostas com o que ela fez com cada uma. */
export function resumoDaConversa(ms: MensagemChat[]): string {
  const pedidos = ms.filter(m => m.papel === 'pessoa' && !m.falha).map(m => m.texto.replace(/\s+/g, ' ').trim().slice(0, 120)).slice(-3);
  const props = ms.flatMap(m => m.propostas ?? []).filter(p => ESTADO_NO_RESUMO[p.estado]).slice(-6)
    .map(p => `${p.resumo} (${ESTADO_NO_RESUMO[p.estado]})`);
  return [pedidos.length ? `pediu: ${pedidos.join(' / ')}` : '', props.length ? `cartões: ${props.join('; ')}` : ''].filter(Boolean).join('. ').slice(0, 700);
}
export async function recentesParaEnviar(eu: string, atual: string): Promise<Recente[]> {
  const lista = (await lerConversas(eu)).filter(c => c.id !== atual).slice(0, MAX_RECENTES);
  const rs = await Promise.all(lista.map(async c => ({ titulo: c.titulo, quando: String(c.em).slice(0, 10), resumo: resumoDaConversa(await lerConversaLocal(eu, c.id)) })));
  return rs.filter(r => r.resumo);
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

/* ---- a resposta aos poucos (Gus 04/12): o servidor manda uma linha JSON por evento ({"t":"d","v":volta,"x":pedaço} e {"t":"fim",...}) ---- */
export type EventoDoFluxo = { t: 'd'; v: number; x: string } | ({ t: 'fim' } & Record<string, unknown>);

/** Junta os pedaços que chegam da rede em linhas inteiras (uma linha pode chegar partida em dois pedaços). */
export function leitorDoFluxo() {
  let resto = '';
  return (pedaco: string): EventoDoFluxo[] => {
    resto += pedaco;
    const linhas = resto.split('\n');
    resto = linhas.pop() ?? '';
    const eventos: EventoDoFluxo[] = [];
    for (const l of linhas) {
      if (!l.trim()) continue;
      try {
        const e = JSON.parse(l) as Record<string, unknown>;
        if (e.t === 'd' && typeof e.v === 'number' && typeof e.x === 'string') eventos.push({ t: 'd', v: e.v, x: e.x });
        else if (e.t === 'fim') eventos.push(e as EventoDoFluxo);
      } catch {
        /* linha estragada: ignora; o fim traz o texto inteiro */
      }
    }
    return eventos;
  };
}

/** O texto que aparece enquanto a IA escreve: a última volta que já tem texto (a mesma regra do servidor), sem a linha "»" dos
 *  próximos pedidos, que viram botões só no fim. */
export function textoAoVivo(voltas: string[]): string {
  const t = [...voltas].reverse().find(v => v?.trim()) ?? ''; // a volta só de ferramentas não tem texto: a posição fica vazia
  const linhas = t.split('\n');
  const k = linhas.findIndex(l => /^[»◆]/.test(l.trim())); // o cartão (◆) e os próximos pedidos (») chegam inteiros no fim
  return (k < 0 ? t : linhas.slice(0, k).join('\n')).trim();
}

/** Lê a resposta aos poucos. Só onde o fetch entrega o corpo em pedaços (web e expo/fetch); sem isso, devolve null e vai do jeito de sempre. */
async function perguntarAosPoucos(corpo: Record<string, unknown>, aoParcial: (texto: string) => void, sinal?: AbortSignal): Promise<Record<string, unknown> | null> {
  const url = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!url || !token) return null;
  const buscar = (Platform.OS === 'web' ? globalThis.fetch : (await import('expo/fetch')).fetch) as typeof globalThis.fetch;
  const r = await buscar(`${url}/functions/v1/homya-mcp/chat`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...corpo, fluxo: true }),
    ...(sinal ? { signal: sinal } : {}),
  });
  if (!r.ok) return null;
  // limite do mês ou sem chave: o servidor responde em JSON de uma vez
  if (!(r.headers.get('content-type') ?? '').includes('ndjson')) return (await r.json()) as Record<string, unknown>;
  const leitor = r.body?.getReader();
  if (!leitor) return null;
  const ler = leitorDoFluxo();
  const dec = new TextDecoder();
  const voltas: string[] = [];
  let fim: Record<string, unknown> | null = null;
  for (;;) {
    const { done, value } = await leitor.read();
    const eventos = ler(done ? '\n' : dec.decode(value, { stream: true }));
    for (const e of eventos) {
      if (e.t === 'fim') fim = e;
      else {
        voltas[e.v] = (voltas[e.v] ?? '') + e.x;
        aoParcial(textoAoVivo(voltas));
      }
    }
    if (done) break;
  }
  return fim;
}

/* Quanto a pessoa já usou dos pedidos da IA no mês (Gus 04/12: "pra ele saber se pode pedir algo antes ou não").
   O servidor manda { usados, limite, plus } ao abrir o chat ({uso:true}, não gasta pedido) e junto de cada resposta. */
export type UsoIA = { usados: number; limite: number; plus: boolean; teste?: boolean };
export function lerUso(v: unknown): UsoIA | null {
  const u = v as Partial<UsoIA> | null;
  // limite 0 = Grátis sem IA (v200): o app mostra o convite do Plus, sem linha de uso
  if (!u || typeof u !== 'object' || !Number.isInteger(u.usados) || !Number.isInteger(u.limite) || (u.limite as number) < 0) return null;
  return { usados: Math.max(0, u.usados as number), limite: u.limite as number, plus: u.plus === true, teste: u.teste === true };
}
/** A linha do uso da Mya no alto do chat, em % do mês (Gus 10/12/2026, print 13; regras/usoIA.ts): discreta, em aviso a partir de 80%,
    e em erro quando acabou (aí o envio para). `pct` desenha a barrinha. */
export function textoDoUso(u: UsoIA): { texto: string; tom: 'suave' | 'alerta' | 'erro'; acabou: boolean; pct: number } {
  const p = usoEmPorcento(u);
  return { texto: p.texto, tom: p.tom, acabou: p.acabou, pct: p.pct };
}
export async function buscarUso(): Promise<UsoIA | null> {
  try {
    const r = await supabase.functions.invoke('homya-mcp/chat', { body: { uso: true } });
    return r.error ? null : lerUso((r.data as { uso?: unknown } | null)?.uso);
  } catch {
    return null;
  }
}

/** Manda a conversa e devolve a resposta do Homya (com as propostas), ou uma mensagem de erro legível.
 *  Com aoParcial, o texto vai aparecendo enquanto a IA escreve; os cartões e os botões chegam inteiros no fim. */
export async function perguntar(ms: MensagemChat[], casa: string | null, aoParcial?: (texto: string) => void, aoUso?: (u: UsoIA) => void, de?: 'eu', recentes: Recente[] = [], sinal?: AbortSignal): Promise<MensagemChat> {
  const resposta = (texto: string, propostas: Proposta[] = [], acoes: string[] = [], falha = false, fontes: Fonte[] = [], destaque: Destaque | null = null): MensagemChat => ({
    id: novoId(), papel: 'homya', texto, em: new Date().toISOString(), casa,
    propostas: propostas.map(p => ({ ...p, id: novoId(), estado: 'aberta' as const })),
    ...(acoes.length ? { acoes } : {}),
    ...(destaque ? { destaque } : {}),
    ...(fontes.length ? { fontes } : {}),
    ...(falha ? { falha } : {}),
  });
  const semRede = () => resposta('Não consegui falar com o Homya agora. Confira a internet e tente de novo.', [], [], true);
  /* o jeito de falar da Mya (Sua Mya); o direto é o de sempre e não vai */
  const jeito = jeitoDeFalarDaMya();
  const corpo = { mensagens: historicoParaEnviar(ms), agora: hhmm(), ...(casa ? { casa } : {}), ...(de ? { de } : {}), ...(recentes.length ? { recentes } : {}), ...(jeito !== 'direta' ? { jeito } : {}) };
  /* o botão de parar (Gus 12/12/2026, DEC-M-123): o que a Mya já tinha escrito fica; sem nada escrito, fica o aviso com "Tentar de novo".
     O servidor percebe que o app desligou e não conta o pedido no uso do mês */
  let ultimo = '';
  const parada = (): MensagemChat =>
    ultimo.trim() ? { ...resposta(ultimo.trim()), parada: true } : { ...resposta('Você parou a resposta.', [], [], true), parada: true };
  const aoPedaco = aoParcial
    ? (t: string) => {
        ultimo = t;
        aoParcial(t);
      }
    : undefined;
  try {
    let data: Record<string, unknown> | null = null;
    if (aoPedaco) data = await perguntarAosPoucos(corpo, aoPedaco, sinal).catch(() => null);
    if (sinal?.aborted) return parada();
    if (!data) {
      const r = await supabase.functions.invoke('homya-mcp/chat', { body: corpo, ...(sinal ? { signal: sinal } : {}) });
      if (sinal?.aborted) return parada();
      if (r.error) return semRede();
      data = r.data as Record<string, unknown> | null;
    }
    if (!data || typeof data.texto !== 'string') return semRede();
    const uso = lerUso(data.uso);
    if (uso) aoUso?.(uso);
    const acoes = Array.isArray(data.acoes) ? data.acoes.filter((a: unknown): a is string => typeof a === 'string').slice(0, 3) : [];
    return resposta(data.texto, Array.isArray(data.propostas) ? (data.propostas as Proposta[]) : [], acoes, data.fonte === 'falha', lerFontes(data.fontes), lerDestaque(data.destaque));
  } catch {
    return sinal?.aborted ? parada() : semRede();
  }
}

/** Aplica no servidor uma proposta (ou o caminho de volta dela). */
export async function aplicarNoServidor(bloco: string, args: Record<string, unknown>, casa: string | null): Promise<{ ok: boolean; texto: string; desfazer: Desfazer }> {
  try {
    const { data, error } = await supabase.functions.invoke('homya-mcp/chat', { body: { aplicar: { bloco, args: semInternos(args) }, ...(casa ? { casa } : {}) } });
    if (error || !data) return { ok: false, texto: 'Não deu para aplicar agora. Tente de novo.', desfazer: null };
    return { ok: !!data.ok, texto: semIds(String(data.texto ?? '')), desfazer: data.desfazer ?? null };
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
    const { data, error } = await supabase.functions.invoke('homya-mcp/chat', { body: { aplicar: itens.map(i => ({ bloco: i.bloco, args: semInternos(i.args) })), ...(casa ? { casa } : {}) } });
    if (error || !data || !Array.isArray(data.resultados) || data.resultados.length !== itens.length) return falhou();
    return (data.resultados as Partial<ResultadoAplicar>[]).map(r => ({ ok: !!r?.ok, texto: semIds(String(r?.texto ?? '')), desfazer: r?.desfazer ?? null }));
  } catch {
    return falhou();
  }
}

/** As propostas de uma resposta com duas ou mais viram um pacote: um cartão, um Aplicar e um Desfazer para tudo. */
/** O texto sem os ids do banco (teste de 10/12/2026: "Conta criada: ... id 9aa9423d-…" no cartão aplicado). O id continua indo
    para a IA, que precisa dele para mudar ou desfazer; só some do que a pessoa lê. */
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
export const semIds = (t: string) =>
  t
    .replace(new RegExp(`\\s*[([]\\s*(?:id[:\\s]*)?${UUID}\\s*[)\\]]`, 'gi'), '')
    .replace(new RegExp(`[.,;]?\\s*\\bids?\\b[:\\s]*${UUID}(?:\\s*(?:,|e)\\s*${UUID})*`, 'gi'), '')
    .replace(new RegExp(UUID, 'gi'), '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([.,;])/g, '$1')
    .trim();

export const ehPacote = (m: Pick<MensagemChat, 'propostas'>) => (m.propostas?.length ?? 0) > 1;

/** O que o Aplicar do pacote ainda aplica (as abertas e as que falharam) e o que o Desfazer desfaz (as aplicadas, da última para a primeira). */
export function partesDoPacote(ps: PropostaNaConversa[]) {
  const aplicar = ps.filter(p => p.estado === 'aberta' || p.estado === 'falhou');
  const desfazer = ps.filter(p => p.estado === 'aplicada' && p.desfazer).reverse();
  const feitas = ps.filter(p => p.estado === 'aplicada').length;
  return { aplicar, desfazer, feitas, total: ps.length };
}

/* ---- editar o cartão antes de aplicar (Gus 04/12, "Tirar linha e editar no cartão", prints aprovados) ----
   Só os blocos que criam algo, e só os campos que a pessoa entende; o resto do pedido fica como a IA mandou. A frase do cartão é
   refeita aqui com as mesmas palavras do servidor (resumoDaProposta em chat.ts; o teste confere lado a lado). */
export type TipoDoCampo = 'texto' | 'dia' | 'hora' | 'numero' | 'valor';
export type CampoDoCartao = { chave: string; rotulo: string; tipo: TipoDoCampo; max?: number; min?: number; obrigatorio?: boolean };
const NOME = (max: number): CampoDoCartao => ({ chave: 'titulo', rotulo: 'Nome', tipo: 'texto', max, obrigatorio: true });
export const CAMPOS_DO_CARTAO: Record<string, CampoDoCartao[]> = {
  criar_tarefa: [NOME(80), { chave: 'dia', rotulo: 'Dia', tipo: 'dia' }, { chave: 'hora', rotulo: 'Hora', tipo: 'hora' }, { chave: 'repetir_a_cada_dias', rotulo: 'Repetir a cada (dias)', tipo: 'numero', min: 1, max: 90 }],
  criar_compromisso: [NOME(80), { chave: 'dia', rotulo: 'Dia', tipo: 'dia', obrigatorio: true }, { chave: 'hora', rotulo: 'Hora', tipo: 'hora' }, { chave: 'hora_fim', rotulo: 'Até (hora)', tipo: 'hora' }],
  criar_conta: [NOME(60), { chave: 'valor', rotulo: 'Valor (R$)', tipo: 'valor' }, { chave: 'dia_vencimento', rotulo: 'Vence no dia', tipo: 'numero', min: 1, max: 31, obrigatorio: true }],
  anotar_gasto: [NOME(40), { chave: 'valor', rotulo: 'Valor (R$)', tipo: 'valor', obrigatorio: true }],
  criar_habito: [NOME(60), { chave: 'hora', rotulo: 'Hora do lembrete', tipo: 'hora' }],
};
export const editavel = (p: Pick<PropostaNaConversa, 'bloco' | 'estado'>) => p.estado === 'aberta' && !!CAMPOS_DO_CARTAO[p.bloco];

/** Os campos do cartão como texto, no jeito brasileiro (06/12, 129,90). */
export function valoresDoCartao(p: Pick<Proposta, 'bloco' | 'args'>): Record<string, string> {
  const v: Record<string, string> = {};
  for (const c of CAMPOS_DO_CARTAO[p.bloco] ?? []) {
    const x = p.args[c.chave];
    if (x === undefined || x === null || x === '') v[c.chave] = '';
    else if (c.tipo === 'dia' && typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)) v[c.chave] = `${x.slice(8, 10)}/${x.slice(5, 7)}`;
    else if (c.tipo === 'valor' && typeof x === 'number') v[c.chave] = x.toFixed(2).replace('.', ',');
    else v[c.chave] = String(x);
  }
  return v;
}

/** DD/MM (ou DD/MM/AAAA) para AAAA-MM-DD: o ano do pedido, ou o deste ano; se já passou, o do ano que vem. */
function lerDiaBr(t: string, anoDoPedido: string | null, hoje: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/.exec(t);
  if (!m) return null;
  const [dd, mm] = [m[1].padStart(2, '0'), m[2].padStart(2, '0')];
  let ano = m[3] ?? anoDoPedido ?? hoje.slice(0, 4);
  const valido = (a: string) => { const d = new Date(`${a}-${mm}-${dd}T12:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === `${a}-${mm}-${dd}`; };
  if (!valido(ano)) return null;
  if (!m[3] && `${ano}-${mm}-${dd}` < hoje) ano = String(Number(hoje.slice(0, 4)) + 1);
  return valido(ano) ? `${ano}-${mm}-${dd}` : null;
}

/** Confere o que a pessoa escreveu e devolve os args novos (só os campos do cartão mudam), ou o erro de cada campo. */
export function editarProposta(p: Pick<Proposta, 'bloco' | 'args'>, valores: Record<string, string>, hoje: string): { args: Record<string, unknown> } | { erros: Record<string, string> } {
  const args: Record<string, unknown> = { ...p.args };
  const erros: Record<string, string> = {};
  const antes = valoresDoCartao(p);
  for (const c of CAMPOS_DO_CARTAO[p.bloco] ?? []) {
    const t = (valores[c.chave] ?? '').trim();
    /* o campo que a pessoa não mexeu fica como veio (a data guardada não muda de ano só porque o cartão mostra dia/mês) */
    if (t && t === (antes[c.chave] ?? '').trim()) continue;
    if (!t) {
      if (c.obrigatorio) erros[c.chave] = c.tipo === 'texto' ? 'Escreva o nome.' : 'Preencha este campo.';
      else delete args[c.chave];
      continue;
    }
    if (c.tipo === 'texto') {
      if (t.length > (c.max ?? 80)) erros[c.chave] = `Até ${c.max} letras.`;
      else args[c.chave] = t;
    } else if (c.tipo === 'dia') {
      const antes = typeof p.args[c.chave] === 'string' ? (p.args[c.chave] as string).slice(0, 4) : null;
      const d = lerDiaBr(t, antes, hoje);
      if (!d) erros[c.chave] = 'Use dia/mês, como 06/12.';
      else args[c.chave] = d;
    } else if (c.tipo === 'hora') {
      const m = /^(\d{1,2})[:h]?(\d{2})?$/.exec(t.replace(/\s/g, ''));
      const h = m ? Number(m[1]) : NaN, mi = m?.[2] ? Number(m[2]) : 0;
      if (!m || h > 23 || mi > 59) erros[c.chave] = 'Use hora:minuto, como 09:30.';
      else args[c.chave] = `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
    } else if (c.tipo === 'numero') {
      const n = Number(t);
      if (!Number.isInteger(n) || n < (c.min ?? 1) || n > (c.max ?? 90)) erros[c.chave] = `Um número de ${c.min} a ${c.max}.`;
      else args[c.chave] = n;
    } else {
      const n = Number(t.replace(/\s|R\$/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
      if (!Number.isFinite(n) || n <= 0 || n >= 1_000_000) erros[c.chave] = 'Um valor maior que zero, como 129,90.';
      else args[c.chave] = Math.round(n * 100) / 100;
    }
  }
  /* o fim do compromisso precisa de início e vem depois dele (a mesma regra do servidor) */
  if (typeof args.hora_fim === 'string' && args.hora_fim && !erros.hora && !erros.hora_fim) {
    if (typeof args.hora !== 'string' || !args.hora) erros.hora_fim = 'Preencha a hora de início antes.';
    else if (args.hora_fim <= args.hora) erros.hora_fim = 'Depois da hora de início.';
  }
  return Object.keys(erros).length ? { erros } : { args };
}

const dmBr = (d: unknown) => (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : '');
const reaisBr = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '');
const aspas = (s: unknown) => (typeof s === 'string' && s.trim() ? `"${s.trim().slice(0, 60)}"` : '');
/* quem faz e os passos, com as mesmas palavras do servidor (vez e passosNoResumo em chat.ts) */
const nomesBr = (v: unknown) => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.trim()).map(x => (x as string).trim().slice(0, 30)) : []);
const vezBr = (a: Record<string, unknown>) => {
  const r = nomesBr(a.revezar);
  if (r.length >= 2) return `, revezando: ${r.join(', ')}`;
  if (Array.isArray(a.revezar) && !r.length && a.quem_faz === undefined) return ', sem revezamento';
  if (typeof a.quem_faz === 'string') return a.quem_faz.trim() ? `, quem faz: ${a.quem_faz.trim().slice(0, 30)}` : ', sem responsável';
  return '';
};
const passosBr = (a: Record<string, unknown>) => {
  if (!Array.isArray(a.passos)) return '';
  const ps = a.passos.filter((x): x is string => typeof x === 'string');
  return ps.length ? ` (passos: ${ps.slice(0, 5).join(', ')}${ps.length > 5 ? '…' : ''})` : ' (sem passos)';
};
/** A frase do cartão depois de editar ou de trocar uma pílula (as mesmas palavras do resumoDaProposta do servidor). */
export function resumoEditado(bloco: string, a: Record<string, unknown>, antes: string): string {
  const quando = [a.dia ? `em ${dmBr(a.dia)}` : '', a.hora ? `às ${hora(String(a.hora))}` : ''].filter(Boolean).join(' ');
  const r = (() => {
    switch (bloco) {
      case 'criar_tarefa': return `Criar a tarefa ${aspas(a.titulo)}${quando ? ' ' + quando : ''}${a.repetir_a_cada_dias ? `, a cada ${a.repetir_a_cada_dias} dia(s)` : ''}${vezBr(a)}${passosBr(a)}`;
      case 'criar_meta':
        if (a.tipo === 'divida') return `Quitar a dívida ${aspas(a.titulo)}: ${reaisBr(a.alvo)}${a.por_mes ? `, pagando ${reaisBr(a.por_mes)} por mês${a.dia_vencimento ? ` no dia ${a.dia_vencimento}` : ''}` : a.conta_id ? ', pela conta que já existe' : ''}${a.prazo ? ` até ${dmBr(a.prazo)}` : ''}${a.so_minha === false ? ', da casa' : ''}`;
        return `Criar a meta ${aspas(a.titulo)}: ${a.tipo === 'guardar' ? reaisBr(a.alvo) : `${a.alvo}${a.unidade ? ' ' + String(a.unidade).slice(0, 20) : ''}`}${a.prazo ? ` até ${dmBr(a.prazo)}` : ''}${a.so_minha === false ? ', da casa' : ''}`;
      case 'adicionar_compras': {
        const itens = Array.isArray(a.itens) ? a.itens.map(i => (typeof i === 'string' ? i : (i as Record<string, unknown>)?.nome)).filter(x => typeof x === 'string') : [];
        return `Pôr na lista: ${itens.slice(0, 6).join(', ')}${itens.length > 6 ? '…' : ''}`;
      }
      case 'criar_compromisso': return `Marcar ${aspas(a.titulo)}${quando ? ' ' + quando : ''}`;
      case 'criar_habito': return `Criar o hábito ${aspas(a.titulo)}, ${a.vezes}x por ${a.periodo === 'day' ? 'dia' : 'semana'}${a.hora ? `, lembrete às ${hora(String(a.hora))}` : ''}`;
      case 'criar_conta': return `Criar a conta ${aspas(a.titulo)}, vence dia ${a.dia_vencimento}${a.valor ? `, ${reaisBr(a.valor)}${a.varia ? ' (varia)' : ''}` : ''}${a.repete === 'uma_vez' ? ', só uma vez' : ', todo mês'}${a.so_minha === false ? (a.quem_paga ? `, paga: ${String(a.quem_paga).slice(0, 30)}` : ', da casa') : ''}`;
      case 'anotar_gasto': return `Anotar o gasto ${aspas(a.titulo)}, ${reaisBr(a.valor)}${a.dia ? ` em ${dmBr(a.dia)}` : ''}${a.da_casa ? ', da casa' : ''}`;
      default: return antes;
    }
  })();
  return r.slice(0, 160);
}

/* o cartão em pacote em grupos (Gus 25/12/2026, print 6-mya-reformula, DEC-M-244): com mudanças de tipos diferentes, as linhas se
   juntam em Criar, Mudar e Tirar, cada grupo com a contagem; com um tipo só, fica a lista de sempre */
export type GrupoDoPacote = 'criar' | 'mudar' | 'tirar';
export const ROTULO_DO_GRUPO: Record<GrupoDoPacote, string> = { criar: 'CRIAR', mudar: 'MUDAR', tirar: 'TIRAR' };
export function grupoDoBloco(bloco: string): GrupoDoPacote {
  if (/^(apagar|tirar|parar|esquecer)_/.test(bloco)) return 'tirar';
  if (/^(criar|adicionar|anotar|salvar|escrever|registrar|montar|lembrar|repetir|por|comprei)_/.test(bloco) || bloco === 'anotar') return 'criar';
  return 'mudar';
}
export function gruposDoPacote<T extends Pick<PropostaNaConversa, 'bloco'>>(ps: T[]): [GrupoDoPacote, T[]][] | null {
  const g: Record<GrupoDoPacote, T[]> = { criar: [], mudar: [], tirar: [] };
  ps.forEach(p => g[grupoDoBloco(p.bloco)].push(p));
  const cheios = (['criar', 'mudar', 'tirar'] as const).filter(k => g[k].length).map(k => [k, g[k]] as [GrupoDoPacote, T[]]);
  return cheios.length > 1 ? cheios : null;
}
/* o valor de antes, riscado ao lado do novo, na conta que muda de valor ("R$ 1.800 → R$ 2.100") */
export function valorDeAntes(p: Pick<PropostaNaConversa, 'bloco' | 'args'>, contas: { id: string; amount: number | string | null }[]): number | null {
  if (p.bloco !== 'editar_conta' || p.args.valor == null || typeof p.args.conta_id !== 'string') return null;
  const c = contas.find(x => x.id === p.args.conta_id);
  if (!c || c.amount == null || Number(c.amount) === Number(p.args.valor)) return null;
  return Number(c.amount);
}
