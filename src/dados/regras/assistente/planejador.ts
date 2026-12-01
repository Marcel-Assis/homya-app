/* Homya 2.0 — planejador determinístico do dia (ADR 0006, especificação §3.3).
   Recebe o dia como o app já o conhece e a intenção "replanejar_dia"; devolve uma proposta de diferenças.
   Não grava nada, não chama IA e não depende de rede: também é o que roda no "Imprevisto" sem internet (F15).
   Regras: compromisso rígido nunca muda; só a janela afetada se mexe (o que não colide fica onde está);
   nada some: o que não cabe é adiado para amanhã e aparece na lista; atividade com versão mínima é reduzida antes de adiar. */
import type { Imprevisto } from '../../../../supabase/functions/assistente/contrato';

export type Origem = 'tarefa' | 'atividade' | 'compromisso';
export type ItemDia = {
  id: string;
  origem: Origem;
  titulo: string;
  inicio?: number; // minutos desde 00:00; sem hora = flexível no dia
  duracao: number; // minutos
  rigido: boolean; // compromisso protegido, trabalho, plantão
  prioridade: 1 | 2 | 3; // 1 essencial, 3 opcional
  minimo?: number; // versão mínima em minutos, quando existe
  feito: boolean;
  atividade?: { plano: string; id: string; revisao: number; versao: number; excecaoAtiva: boolean; hora: string | null; duracao: number }; // só local
};
export type Dia = { data: string; agora: number; inicio: number; fim: number; itens: ItemDia[] };
export type Condicao = { imprevistos?: Imprevisto[]; sonoHoras?: number; energia?: 'baixa' | 'normal' | 'alta'; semCondicoes?: boolean };

export type Mudanca =
  | { acao: 'manter'; id: string; inicio?: number }
  | { acao: 'mover'; id: string; de?: number; para: number }
  | { acao: 'reduzir'; id: string; de: number; para: number; inicio: number } // inicio -1: continua sem hora
  | { acao: 'adiar'; id: string; motivo: 'nao_cabe' | 'descanso' }
  | { acao: 'adicionar'; titulo: string; inicio: number; duracao: number };
export type Proposta = { data: string; mudancas: Mudanca[]; conflitos: { a: string; b: string }[]; avisos: string[] };

export const MARGEM = 10; // folga entre blocos (deslocamento, respiro); não preencher todo o tempo livre
const SONO_CURTO = 6;
const SONO_RISCO = 5;

export const paraMinutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
type Bloco = { ini: number; fim: number };
const colide = (a: Bloco, b: Bloco) => a.ini < b.fim + MARGEM && b.ini < a.fim + MARGEM;

/** Minutos livres entre `desde` e `fim`, descontando blocos e margens. */
function tempoLivre(ocupado: Bloco[], desde: number, fim: number): number {
  let livre = 0, t = desde;
  for (const b of [...ocupado].sort((x, y) => x.ini - y.ini)) {
    if (b.fim + MARGEM <= t) continue;
    livre += Math.max(0, Math.min(b.ini - MARGEM, fim) - t);
    t = Math.max(t, b.fim + MARGEM);
  }
  return livre + Math.max(0, fim - t);
}

/** Primeiro horário livre a partir de `desde` onde cabe `dur`, respeitando margens; null se não cabe até o fim do dia. */
function encaixar(ocupado: Bloco[], desde: number, dur: number, fim: number): number | null {
  let t = desde;
  const ord = [...ocupado].sort((a, b) => a.ini - b.ini);
  for (;;) {
    if (t + dur > fim) return null;
    const c = ord.find(b => colide({ ini: t, fim: t + dur }, b));
    if (!c) return t;
    t = c.fim + MARGEM;
  }
}

export function planejarDia(dia: Dia, cond: Condicao): Proposta {
  const mudancas: Mudanca[] = [];
  const avisos: string[] = [];
  const conflitos: { a: string; b: string }[] = [];
  const abertos = dia.itens.filter(i => !i.feito);
  const cansado = cond.semCondicoes || cond.energia === 'baixa' || (cond.sonoHoras !== undefined && cond.sonoHoras < SONO_CURTO);

  if (cond.sonoHoras !== undefined && cond.sonoHoras < SONO_RISCO)
    avisos.push('Com pouco sono, evite dirigir ou fazer algo arriscado; se precisar sair, prefira uma alternativa segura.');
  if (cond.semCondicoes) avisos.push('A proposta prioriza o essencial e o descanso. Confira o que pode ser ajustado hoje.');

  // 1. blocos rígidos: compromissos protegidos e os imprevistos novos
  const ocupado: Bloco[] = [];
  const rigidos = abertos.filter(i => i.rigido && i.inicio !== undefined);
  for (const r of rigidos) {
    const b = { ini: r.inicio!, fim: r.inicio! + r.duracao };
    const outro = rigidos.find(o => o !== r && o.inicio! < b.fim && b.ini < o.inicio! + o.duracao);
    if (outro && r.id < outro.id) conflitos.push({ a: r.id, b: outro.id }); // mostrado, nunca resolvido sozinho
    ocupado.push(b);
    mudancas.push({ acao: 'manter', id: r.id, inicio: r.inicio });
  }
  const sobrepoe = (x: Bloco, y: Bloco) => x.ini < y.fim && y.ini < x.fim;
  const novos: (Bloco & { id: string })[] = [];
  (cond.imprevistos ?? []).forEach((p, k) => {
    const ini = paraMinutos(p.inicio);
    const b = { ini, fim: ini + p.duracaoMin, id: `novo:${k}` };
    // o imprevisto também é rígido: sobreposição com compromisso protegido ou com outro imprevisto vai para a pessoa decidir
    for (const r of rigidos) if (sobrepoe(b, { ini: r.inicio!, fim: r.inicio! + r.duracao })) conflitos.push({ a: r.id, b: b.id });
    for (const o of novos) if (sobrepoe(b, o)) conflitos.push({ a: o.id, b: b.id });
    novos.push(b);
    ocupado.push({ ini: b.ini, fim: b.fim });
    mudancas.push({ acao: 'adicionar', titulo: p.titulo ?? 'Imprevisto', inicio: ini, duracao: p.duracaoMin });
  });

  // 2. flexíveis: prioridade, depois a hora original (estabilidade)
  const flex = abertos
    .filter(i => !(i.rigido && i.inicio !== undefined))
    .sort((a, b) => a.prioridade - b.prioridade || (a.inicio ?? 1e9) - (b.inicio ?? 1e9) || a.id.localeCompare(b.id));
  const desde = Math.max(dia.agora, dia.inicio);

  const semHora: { i: ItemDia; dur: number }[] = [];
  const deslocados: { i: ItemDia; dur: number }[] = [];
  // 2a. primeiro o que fica onde está: reserva esses horários antes de encaixar os deslocados (sem efeito cascata)
  for (const i of flex) {
    // descanso: sem condições, só o essencial fica; cansado, o opcional sai
    if ((cond.semCondicoes && i.prioridade > 1) || (cansado && i.prioridade === 3)) {
      mudancas.push({ acao: 'adiar', id: i.id, motivo: 'descanso' });
      continue;
    }
    const dur = cansado && i.minimo ? Math.min(i.minimo, i.duracao) : i.duracao;
    if (i.inicio === undefined) { semHora.push({ i, dur }); continue; } // sem hora continua sem hora (não impor horário)
    if (i.inicio >= desde && i.inicio + dur <= dia.fim && !ocupado.some(b => colide({ ini: i.inicio!, fim: i.inicio! + dur }, b))) {
      ocupado.push({ ini: i.inicio, fim: i.inicio + dur });
      mudancas.push(dur < i.duracao ? { acao: 'reduzir', id: i.id, de: i.duracao, para: dur, inicio: i.inicio } : { acao: 'manter', id: i.id, inicio: i.inicio });
    } else deslocados.push({ i, dur });
  }
  // 2b. os deslocados vão para as lacunas que sobraram, pela mesma ordem (prioridade, hora original)
  for (const { i, dur } of deslocados) {
    let t = encaixar(ocupado, Math.max(desde, i.inicio!), dur, dia.fim) ?? encaixar(ocupado, desde, dur, dia.fim);
    let usado = dur;
    if (t === null && i.minimo && i.minimo < dur) {
      usado = i.minimo;
      t = encaixar(ocupado, desde, usado, dia.fim);
    }
    if (t === null) { mudancas.push({ acao: 'adiar', id: i.id, motivo: 'nao_cabe' }); continue; }
    ocupado.push({ ini: t, fim: t + usado });
    if (usado < i.duracao) mudancas.push({ acao: 'reduzir', id: i.id, de: i.duracao, para: usado, inicio: t });
    else mudancas.push({ acao: 'mover', id: i.id, de: i.inicio, para: t });
  }

  // 3. sem hora: cabem no tempo livre que sobrou (com margem)? O que não cabe, pela prioridade, vai para amanhã.
  let livre = tempoLivre(ocupado, desde, dia.fim);
  for (const { i, dur } of semHora) {
    let usado = dur;
    if (usado + MARGEM > livre && i.minimo && i.minimo < usado) usado = i.minimo;
    if (usado + MARGEM > livre) { mudancas.push({ acao: 'adiar', id: i.id, motivo: 'nao_cabe' }); continue; }
    livre -= usado + MARGEM;
    mudancas.push(usado < i.duracao ? { acao: 'reduzir', id: i.id, de: i.duracao, para: usado, inicio: -1 } : { acao: 'manter', id: i.id });
  }
  return { data: dia.data, mudancas, conflitos, avisos };
}

/** O que muda de fato (para a revisão): "manter" não aparece como mudança. */
export const mudancasReais = (p: Proposta) => p.mudancas.filter(m => m.acao !== 'manter');
