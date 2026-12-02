/* Homya 2.0 — da proposta às operações que a pessoa revisa (F13) e o app executa pelas gravações que já existem (ADR 0006).
   Cada operação diz a ferramenta (lista fechada do contrato), o alvo real, os campos que mudam e uma frase em português.
   Nada aqui grava: o executor (hook) chama useTarefas/useCompromissos/useCompras/planos com estes argumentos, e cada um devolve o Desfazer. */
import { riscoDe, type Ferramenta, type Intencao } from '../../../../supabase/functions/assistente/contrato';
import { colunasDe, formDe, erroDaTarefa, textoDoAviso, type FormTarefa } from '../tarefas';
import { fraseHabito, montarHabitoComposto } from './habitos';
import { duracaoRealTarefa } from './dia';
import type { Tarefa } from '../hoje';
import type { ItemDia, Proposta } from './planejador';

export type Operacao = {
  id: string; // estável dentro da proposta: chave de idempotência junto com o id da execução
  ferramenta: Ferramenta;
  alvo?: string; // id real (nunca enviado à IA)
  args: Record<string, string | number | null>;
  frase: string;
  aprovarPorPadrao: boolean;
};
export type Orientacao = { resumo: string; possibilidades: string[]; proximosPassos: string[] };
export type Revisao = { operacoes: Operacao[]; observacoes: string[]; perguntas: string[]; naoSuportado: string[]; orientacoes?: Orientacao[] };

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const amanhaDe = (data: string) => {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};
const ferramentaDe = (origem: ItemDia['origem']): Ferramenta | null =>
  origem === 'tarefa' ? 'tarefa.reagendar' : origem === 'atividade' ? 'atividade.reagendar' : null; // compromisso não se move sozinho

export function operacoesDoDia(p: Proposta, itens: ItemDia[]): Revisao {
  const r: Revisao = { operacoes: [], observacoes: [...p.avisos], perguntas: [], naoSuportado: [] };
  const porId = new Map(itens.map(i => [i.id, i]));
  let n = 0;
  const add = (o: Omit<Operacao, 'id' | 'aprovarPorPadrao'>) => r.operacoes.push({ ...o, id: `op${++n}`, aprovarPorPadrao: riscoDe(o.ferramenta) === 'interna_reversivel' });
  for (const m of p.mudancas) {
    if (m.acao === 'manter') continue;
    if (m.acao === 'adicionar') {
      add({ ferramenta: 'compromisso.criar', args: { titulo: m.titulo, dia: p.data, hora: hhmm(m.inicio), duracao: m.duracao }, frase: `Adicionar "${m.titulo}" às ${hhmm(m.inicio)} (protegido)` });
      continue;
    }
    const i = porId.get(m.id);
    if (!i) continue;
    const f = ferramentaDe(i.origem);
    if (!f) { r.observacoes.push(`"${i.titulo}" é um compromisso e não foi mexido.`); continue; }
    if (i.origem === 'atividade') {
      const a = i.atividade;
      if (m.acao === 'adiar') { r.observacoes.push(`"${i.titulo}" não cabe hoje; confira no plano se deseja pular a ocorrência. Não foi transferida para amanhã.`); continue; }
      if (!a) { r.observacoes.push(`Confira "${i.titulo}" na tela do plano.`); continue; }
      const hora = m.acao === 'mover' ? hhmm(m.para) : m.inicio >= 0 ? hhmm(m.inicio) : null;
      const duracao = m.acao === 'reduzir' ? m.para : a.duracao;
      add({ ferramenta: 'atividade.reagendar', alvo: i.id, args: { data: p.data, hora, duracao, plano: a.plano, atividade: a.id, revisao: a.revisao, versao: a.versao, anteriorAtiva: a.excecaoAtiva ? 1 : 0, anteriorHora: a.hora, anteriorDuracao: a.duracao }, frase: `Ajustar "${i.titulo}" somente hoje · ${hora ?? 'a qualquer hora'} · ${duracao} min` });
      continue;
    }
    if (m.acao === 'mover') add({ ferramenta: f, alvo: i.id, args: { data: p.data, hora: hhmm(m.para), duracao: null }, frase: `Mover "${i.titulo}" para ${hhmm(m.para)}` });
    else if (m.acao === 'adiar')
      add({ ferramenta: f, alvo: i.id, args: { data: amanhaDe(p.data), hora: i.inicio !== undefined ? hhmm(i.inicio) : null, duracao: null },
        frase: `Passar "${i.titulo}" para amanhã${m.motivo === 'descanso' ? ' (descanso)' : ' (não coube hoje)'}` });
    else if (m.acao === 'reduzir') {
      // tarefa não tem duração no banco: a versão curta vira observação; a atividade de plano guarda a duração do dia
      {
        // a duração não se guarda, mas o horário novo sim: sem reagendar, a tarefa ficaria em cima do imprevisto
        if (m.inicio >= 0 && m.inicio !== i.inicio)
          add({ ferramenta: f, alvo: i.id, args: { data: p.data, hora: hhmm(m.inicio), duracao: null }, frase: `Mover "${i.titulo}" para ${hhmm(m.inicio)}` });
        r.observacoes.push(`Se der, faça "${i.titulo}" na versão curta (${m.para} min).`);
      }
    }
  }
  for (const c of p.conflitos) {
    const nome = (id: string) => porId.get(id)?.titulo ?? (id.startsWith('novo:') ? 'o compromisso novo' : id);
    const a = nome(c.a), b = nome(c.b);
    r.observacoes.push(`"${a}" e "${b}" estão no mesmo horário. Escolha você qual mudar.`);
  }
  return r;
}

/** As intenções que não são replanejamento viram operações diretas; "pergunta" e "nao_suportado" vão para a pessoa, nunca para o banco. */
// Usa o mesmo formulário e a mesma conversão para banco da criação manual.
export function formTarefaDaOperacao(a: Operacao['args'], hoje: string, novoPassoId?: () => string): FormTarefa {
  const f = { ...formDe(null, hoje), titulo: String(a.titulo), dia: String(a.data ?? hoje), hora: String(a.hora ?? ''), fim: String(a.fim ?? ''), aviso: typeof a.avisoMin === 'number' ? a.avisoMin : null, ate: String(a.ate ?? ''), soEu: true };
  if (a.repetir === 'dias') { f.repete = 'd'; f.cada = Number(a.intervalo); }
  else if (a.repetir === 'semanal') { f.repete = 'w'; f.semana = String(a.dias).split(',').map(Number); }
  else if (a.repetir === 'mensal') { f.repete = 'm'; f.diaMes = Number(a.diaMes); }
  if (typeof a.passos === 'string') {
    const passos: string[] = JSON.parse(a.passos);
    f.passos = passos.map((p, n) => ({ id: novoPassoId ? novoPassoId().slice(0, 8) : String(n + 1), t: p.replace(/\s+/g, ' ').trim(), done: false }));
  }
  return f;
}

/** Reagendar não deve apagar o horário ao adiar nem manter um fim incompatível com o novo início. */
export function formReagendado(t: Tarefa, a: Operacao['args'], hoje: string): FormTarefa | null {
  const f = formDe(t, hoje);
  f.dia = String(a.data);
  if (typeof a.hora === 'string' && a.hora !== f.hora) {
    const duracao = duracaoRealTarefa(t);
    f.hora = a.hora;
    if (duracao !== null) {
      const fim = Number(f.hora.slice(0, 2)) * 60 + Number(f.hora.slice(3, 5)) + duracao;
      if (fim >= 1440) return null;
      f.fim = hhmm(fim);
    }
  }
  if (Object.keys(erroDaTarefa(f)).length || colunasDe(f, t.opts ?? null).due_date !== f.dia) return null;
  return f;
}

export function operacoesDiretas(intencoes: Intencao[], refs: Map<string, ItemDia | { id: string; titulo: string; origem: 'compra' | 'plano'; revisao?: number }>, hoje: string): Revisao {
  const r: Revisao = { operacoes: [], observacoes: [], perguntas: [], naoSuportado: [] };
  let n = 100;
  const add = (o: Omit<Operacao, 'id' | 'aprovarPorPadrao'>) => r.operacoes.push({ ...o, id: `op${++n}`, aprovarPorPadrao: riscoDe(o.ferramenta) === 'interna_reversivel' });
  for (const i of intencoes) {
    if (i.tipo === 'orientar') (r.orientacoes ??= []).push({ resumo: i.resumo, possibilidades: [...i.possibilidades], proximosPassos: [...i.proximosPassos] });
    else if (i.tipo === 'pergunta') r.perguntas.push(i.texto);
    else if (i.tipo === 'nao_suportado') r.naoSuportado.push(i.motivo);
    else if (i.tipo === 'criar_tarefa') {
      const args: Operacao['args'] = { titulo: i.titulo, data: i.data ?? hoje, hora: i.hora ?? null };
      if (i.fim) args.fim = i.fim;
      if (i.avisoMin !== undefined) args.avisoMin = i.avisoMin;
      if (i.ate) args.ate = i.ate;
      if (i.passos) args.passos = JSON.stringify(i.passos);
      const rec = i.recorrencia;
      if (rec) {
        args.repetir = rec.tipo;
        if (rec.tipo === 'dias') args.intervalo = rec.intervalo;
        else if (rec.tipo === 'semanal') args.dias = [...rec.dias].sort().join(',');
        else args.diaMes = rec.dia;
      }
      const f = formTarefaDaOperacao(args, hoje), cols = colunasDe(f);
      if (i.ate && i.ate < cols.due_date) { r.perguntas.push('A data limite é anterior à primeira ocorrência. Qual deve ser a data final?'); continue; }
      const dias = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
      const repetir = rec?.tipo === 'dias' ? (rec.intervalo === 1 ? 'todos os dias' : `a cada ${rec.intervalo} dias`) : rec?.tipo === 'semanal' ? f.semana.map(d => dias[d]).join(', ') : rec?.tipo === 'mensal' ? (rec.dia === -1 ? 'último dia do mês' : `dia ${rec.dia} de cada mês`) : '';
      const detalhes = [cols.due_date, f.hora ? f.hora + (f.fim ? `–${f.fim}` : '') : '', repetir, f.aviso !== null ? `aviso: ${textoDoAviso(f.aviso)}` : '', f.ate ? `até ${f.ate}` : '', f.passos.length ? `passos: ${f.passos.map(p => p.t).join('; ')}` : ''].filter(Boolean);
      add({ ferramenta: 'tarefa.criar', args, frase: `Criar a tarefa "${cols.title}" · ${detalhes.join(' · ')}` });
    }
    else if (i.tipo === 'criar_habito') {
      const m = montarHabitoComposto(i.habito, hoje);
      if ('erro' in m) { r.perguntas.push(m.erro.frase); continue; }
      add({ ferramenta: 'habito.criar', args: { habito: JSON.stringify(i.habito) }, frase: fraseHabito(i.habito) });
    }
    else if (i.tipo === 'adicionar_compra')
      for (const x of i.itens) add({ ferramenta: 'compra.adicionar', args: { nome: x.nome, quantidade: x.quantidade ?? 1 }, frase: `Pôr "${x.nome}" na lista de compras${x.quantidade && x.quantidade > 1 ? ` · ${x.quantidade} un` : ""}` });
    else if (i.tipo === 'lembrar')
      add({ ferramenta: 'memoria.salvar', args: { categoria: i.categoria, chave: i.chave, valor: i.valor, ate: i.ate ?? null }, frase: `Lembrar: ${i.chave} = ${i.valor}${i.ate ? ` · até ${i.ate}` : ""}` });
    else if (i.tipo === 'adiar_item' || i.tipo === 'marcar_comprado' || i.tipo === 'pausar_plano') {
      const alvo = refs.get(i.ref);
      if (!alvo) { r.perguntas.push('Não achei o item citado. Qual é?'); continue; }
      if (i.tipo === 'adiar_item') {
        if (alvo.origem === 'atividade') { r.observacoes.push(`"${alvo.titulo}" não pode ser transferida para outro dia pelo assistente. Confira no plano.`); continue; }
        const f = 'origem' in alvo ? ferramentaDe(alvo.origem as ItemDia['origem']) : null;
        if (!f) { r.naoSuportado.push(`"${alvo.titulo}" não pode ser adiado por aqui.`); continue; }
        add({ ferramenta: f, alvo: alvo.id, args: { data: i.para ?? amanhaDe(hoje), hora: null, duracao: null }, frase: `Passar "${alvo.titulo}" para ${i.para ?? 'amanhã'}` });
      } else if (i.tipo === 'marcar_comprado') {
        if (alvo.origem !== 'compra') { r.perguntas.push(`"${alvo.titulo}" não está na lista de compras. Quer pôr?`); continue; }
        add({ ferramenta: 'compra.marcar_comprado', alvo: alvo.id, args: {}, frase: `Marcar "${alvo.titulo}" como comprado` });
      } else {
        if (alvo.origem !== 'plano' || !('revisao' in alvo) || typeof alvo.revisao !== 'number' || !Number.isSafeInteger(alvo.revisao) || alvo.revisao < 1) { r.perguntas.push(`"${alvo.titulo}" não é um plano. Qual plano quer pausar?`); continue; }
        add({ ferramenta: 'plano.pausar', alvo: alvo.id, args: { revisao: alvo.revisao }, frase: `Pausar o plano "${alvo.titulo}" (o histórico fica)` });
      }
    }
  }
  return r;
}
