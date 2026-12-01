/* Homya 2.0 — do que o app já tem (tarefas, compromissos e lista de compras) ao dia que o planejador entende e às referências
   que a IA pode citar. A IA só vê "r1", "r2"… e o título: nunca o id real, a casa, quem fez ou qualquer outro campo (ADR 0006, §5.3).
   Puro, sem rede: o mesmo dia serve para o intérprete local quando não há IA (F15). */
import type { ItemDia, Dia } from './planejador';
import { compromissoHoje, ehMinha, type Compromisso, type Membro, type Tarefa } from '../hoje';
import type { PlanoNaLinha } from '../linhaDoTempo';
import type { ItemLista } from '../compras';

export const DURACAO_TAREFA = 30; // fallback quando não há horário final
export const DURACAO_COMPROMISSO = 60;
export const INICIO_DO_DIA = 7 * 60;
export const FIM_DO_DIA = 23 * 60;
const MAX_REFS = 40; // o mesmo limite da função assistente

const min = (h: string | null | undefined) => (h ? Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5)) : undefined);
export function duracaoRealTarefa(t: Pick<Tarefa, 'due_time' | 'opts'>): number | null {
  const inicio = t.due_time?.slice(0, 5), fim = t.opts?.e;
  const formato = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!inicio || !formato.test(inicio) || typeof fim !== 'string' || !formato.test(fim) || fim <= inicio) return null;
  return min(fim)! - min(inicio)!;
}
const titulo = (t: string) => t.replace(/\s+/g, ' ').trim().slice(0, 80);

export type Ref = { ref: string; id: string; titulo: string; origem: 'tarefa' | 'compromisso' | 'compra' | 'plano'; revisao?: number };
export type DiaDoAssistente = { dia: Dia; refs: Ref[] };

/** O dia de hoje para o planejador e as referências para a IA. `agora` em minutos desde 00:00.
    Com `quem`, só as tarefas da pessoa (a mesma regra do Hoje): o pedido é pessoal e nunca mexe na tarefa de outro morador. */
export function diaDoAssistente(hoje: string, agora: number, tarefas: Tarefa[], compromissos: Compromisso[], compras: ItemLista[], quem?: { eu: string; membros: Membro[] }): DiaDoAssistente {
  const itens: ItemDia[] = [];
  const refs: Ref[] = [];
  const ref = (id: string, t: string, origem: Ref['origem']) => {
    if (refs.length < MAX_REFS) refs.push({ ref: `r${refs.length + 1}`, id, titulo: titulo(t), origem });
  };
  for (const t of tarefas) {
    if (t.due_date !== hoje || t.status === 'done' || (quem && !ehMinha(t, quem.eu, quem.membros))) continue;
    itens.push({ id: t.id, origem: 'tarefa', titulo: titulo(t.title), inicio: min(t.due_time), duracao: duracaoRealTarefa(t) ?? DURACAO_TAREFA, rigido: false, prioridade: 2, feito: false });
    ref(t.id, t.title, 'tarefa');
  }
  for (const c of compromissos) {
    if (!compromissoHoje(c, hoje)) continue; // a mesma regra do Hoje, com a ocorrência do aniversário
    // compromisso é rígido: nunca se move sozinho; sem hora (ou no meio de vários dias), não ocupa um bloco do dia
    const comHora = c.yearly || c.on_day.slice(0, 10) === hoje;
    itens.push({ id: c.id, origem: 'compromisso', titulo: titulo(c.title), inicio: comHora ? min(c.at_time) : undefined, duracao: DURACAO_COMPROMISSO, rigido: true, prioridade: 1, feito: false });
    ref(c.id, c.title, 'compromisso');
  }
  for (const i of compras) if (!i.checked) ref(i.id, i.title, 'compra');
  return { dia: { data: hoje, agora, inicio: INICIO_DO_DIA, fim: FIM_DO_DIA, itens }, refs };
}

/** Os fatos da memória que ainda valem hoje (o temporário vence), para o assistente entender o pedido. */
export const fatosValidos = <F extends { valido_ate: string | null }>(fs: F[], hoje: string) => fs.filter(f => !f.valido_ate || f.valido_ate.slice(0, 10) >= hoje);


// Seleção local e determinística; nenhuma chamada à IA para escolher a memória.
// Limita o contexto, não presume relevância sem evidência lexical. Empates preservam a ordem de entrada (mais recentes primeiro).
const PALAVRAS_COMUNS = new Set(['para', 'como', 'quero', 'preciso', 'sobre', 'hoje', 'amanha', 'minha', 'meus', 'meu', 'uma', 'umas', 'com', 'das', 'dos', 'que', 'isso', 'essa', 'esse', 'qual', 'pode', 'fazer', 'devo']);
const palavrasContexto = (s: string) => new Set(s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(p => p.length >= 3 && !PALAVRAS_COMUNS.has(p)));
export function selecionarMemoria<F extends { chave: string; valor: string; valido_ate: string | null }>(fs: F[], pedido: string, hoje: string): F[] {
  const termos = palavrasContexto(pedido);
  const candidatos = fatosValidos(fs, hoje).map((f, ordem) => {
    const chaves = palavrasContexto(f.chave), valores = palavrasContexto(f.valor);
    let pontos = 0;
    for (const t of termos) pontos += chaves.has(t) ? 3 : valores.has(t) ? 1 : 0;
    return { f, ordem, pontos };
  }).filter(x => x.pontos > 0).sort((a, b) => b.pontos - a.pontos || a.ordem - b.ordem);
  return candidatos.slice(0, 6).map(x => x.f);
}


/** Somente planos ativos, em pedido relacionado a plano; IDs e revisão ficam no aparelho. */
export const pedePlano = (texto: string) => /\b(plano|planos|programa|programas|rotina|rotinas)\b/i.test(texto.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
export function incluirPlanos(d: DiaDoAssistente, planos: readonly { id: string; nome: string; status: string; current_revision: number }[]): DiaDoAssistente {
  const refs = [...d.refs];
  // Reserva até oito referências para planos quando o pedido explicitamente os menciona.
  const novos = planos.filter(p => p.status === 'active' && Number.isSafeInteger(p.current_revision) && p.current_revision > 0).slice(0, 8);
  const restantes = refs.slice(0, MAX_REFS - novos.length);
  return { ...d, refs: [...restantes, ...novos.map((p, i): Ref => ({ ref: `r${restantes.length + i + 1}`, id: p.id, titulo: titulo(p.nome), origem: 'plano', revisao: p.current_revision }))] };
}


/** Somente ocorrências projetadas pelo módulo privado, sem repetir regras de ciclo, vínculos ou liberação.
 * Duração desconhecida não é inventada. Nenhum identificador de plano é enviado ao provedor.
 */
export function incluirAtividades(d: DiaDoAssistente, linhas: readonly PlanoNaLinha[]): DiaDoAssistente {
  const itens = [...d.dia.itens];
  for (const a of linhas) {
    if (a.day !== d.dia.data || a.feito || a.valorRegistro !== undefined || a.modo === 'link' ||
      !a.activityId || !a.planId || typeof a.revision !== 'number' || !Number.isSafeInteger(a.revision) || a.revision < 1 ||
      typeof a.exceptionVersion !== 'number' || !Number.isSafeInteger(a.exceptionVersion) || a.exceptionVersion < 0 ||
      typeof a.exceptionActive !== 'boolean' || typeof a.durationMinutes !== 'number' || !Number.isInteger(a.durationMinutes) || a.durationMinutes < 1 || a.durationMinutes > 1440 ||
      (a.hora !== '' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(a.hora))) continue;
    if (itens.some(i => i.id === a.id)) continue;
    itens.push({ id: a.id, origem: 'atividade', titulo: titulo(a.titulo), inicio: min(a.hora), duracao: a.durationMinutes,
      rigido: false, prioridade: a.opcional ? 3 : 1, feito: false,
      atividade: { plano: a.planId, id: a.activityId, revisao: a.revision, versao: a.exceptionVersion, excecaoAtiva: a.exceptionActive, hora: a.hora || null, duracao: a.durationMinutes } });
  }
  return { ...d, dia: { ...d.dia, itens } };
}


/** Leitura do snapshot já autorizado no app, sem rede e sem aceitar IDs, SQL ou nomes
 * de tabela da IA. As referências originais não são renumeradas: a revisão usa o mesmo recorte.
 * O seletor lexical é uma primeira política local, não uma consulta autônoma pelo modelo.
 */
export type EscopoOperacional = 'agenda' | 'compras' | 'planos';
const normalizarPedido = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function consultarRecorteOperacional(d: DiaDoAssistente, escopos: readonly EscopoOperacional[], pedido: string) {
  const escopo = (r: Ref): EscopoOperacional => r.origem === 'compra' ? 'compras' : r.origem === 'plano' ? 'planos' : 'agenda';
  const texto = ' ' + normalizarPedido(pedido) + ' ';
  const refs = d.refs.filter(r => {
    if (escopos.includes(escopo(r))) return true;
    const nome = normalizarPedido(r.titulo);
    return nome.length >= 3 && texto.includes(' ' + nome + ' ');
  });
  return { refs, itens: refs.map(({ ref, titulo, origem }) => ({ ref, titulo, origem })) };
}

export function escoposDoPedido(pedido: string): EscopoOperacional[] {
  const t = normalizarPedido(pedido);
  const escopos: EscopoOperacional[] = [];
  if (/\b(agenda|tarefas|compromissos|horarios|replanejar|reorganizar|reagendar|adiar|imprevisto|plantao|dormi|sono|cansaco)\b/.test(t) || /hoje nao (vou|consigo|da)/.test(t)) escopos.push('agenda');
  if (/\b(compras|comprar|comprei|mercado|lista de compras)\b/.test(t)) escopos.push('compras');
  if (pedePlano(pedido)) escopos.push('planos');
  return escopos;
}
