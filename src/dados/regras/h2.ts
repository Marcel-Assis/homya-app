/* Homya 2: as regras puras da tela Hoje da área nova (Gus, 03/12). A tela responde a três perguntas: como está o meu dia (os
   cartões Atividades e Tempo livre), o que precisa da minha atenção (o Insight do dia) e o que fazer agora (Seu dia, em Agenda
   ou Prioridades). Tudo sai do mesmo "Para hoje" do app (useHojeDoDia): o código decide, sem chamar IA nenhuma. */
import { minDe, type NaLinha } from './rotina';
import { somarDias } from '@/lib/datas';
import { compromissoHoje, ehMinha, type Compromisso, type ItemHoje, type Membro, type Resumo, type Tarefa } from './hoje';

/** "2h 45m", "40m", "3h". */
export function duracao(min: number) {
  const m = Math.max(0, Math.round(min)),
    h = Math.floor(m / 60),
    r = m % 60;
  return h ? (r ? `${h}h ${r}m` : `${h}h`) : `${r}m`;
}
const hm = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** O fim do dia sem Rotina: 23h. */
export const FIM_PADRAO = 23 * 60;

/** O tempo livre de agora até a hora de dormir (a da Rotina, senão 23h), tirando o que ainda ocupa o dia: os blocos da Rotina
 *  com duração (o turno, o deslocamento) e a previsão das tarefas que faltam (a média de cada uma, quando há). */
export function tempoLivre(agora: number, linha: NaLinha[] | null, previsaoMin: number | null) {
  const dormir = linha?.find(b => b.papel === 'dormir')?.s ?? FIM_PADRAO;
  if (agora >= dormir) return { min: 0, ate: dormir, rotina: !!linha?.length };
  const ocupado = (linha ?? [])
    .filter(b => b.dur && b.papel !== 'acordar' && b.papel !== 'dormir' && b.papel !== 'antes')
    .reduce((s, b) => s + Math.max(0, Math.min(b.e, dormir) - Math.max(b.s, agora)), 0);
  return { min: Math.max(0, dormir - agora - ocupado - (previsaoMin ?? 0)), ate: dormir, rotina: !!linha?.length };
}

export type Insight = { texto: string; base: string };
/** O Insight do dia: uma frase só, a mais útil agora. O que venceu vem antes; depois o próximo com hora; depois por onde
 *  começar; e o dia livre ou fechado diz que o resto é da pessoa. */
export function insightDoDia(r: Resumo | null, livre: { min: number; ate: number }): Insight {
  const base = 'Baseado na sua agenda de hoje.';
  const folga = livre.min >= 30 ? ` Você ainda tem ${duracao(livre.min)} livres até as ${hm(livre.ate)}.` : '';
  if (!r) return { texto: 'Assim que o seu dia carregar, eu resumo o que importa aqui.', base };
  if (r.venceu)
    return {
      texto: `${r.venceu === 1 ? 'Uma coisa ficou' : `${r.venceu} coisas ficaram`} para trás. Resolver isso primeiro deixa o resto do dia mais leve.`,
      base: 'Baseado no que venceu.',
    };
  if (r.total && r.feitas >= r.total) return { texto: `Tudo feito por hoje.${folga || ' O resto do dia é seu.'}`, base };
  if (r.proxima?.hora) return { texto: `Próximo: ${r.proxima.titulo}, às ${r.proxima.hora}.${folga}`, base };
  if (r.primeira) return { texto: `Comece por ${r.primeira.titulo}.${folga}`, base };
  return { texto: `Seu dia está livre.${folga} Bom momento para avançar em algo seu.`, base };
}

/** Seu dia em duas vistas: Agenda (o compromisso de dia inteiro no alto, depois o que tem hora, em ordem, com o já feito riscado
 *  no horário dele) e Prioridades (o que venceu primeiro, depois o que é para hoje sem hora; o feito sem hora no fim). */
export function vistasDoDia(itens: ItemHoje[], feitos: ItemHoje[]) {
  const comHora = (i: ItemHoje) => minDe(i.hora) != null;
  const diaInteiro = itens.filter(i => (i.tipo === 'compromisso' || i.tipo === 'filme') && !comHora(i));
  const agenda = [...diaInteiro, ...[...itens.filter(comHora), ...feitos.filter(comHora)].sort((a, b) => (minDe(a.hora) ?? 0) - (minDe(b.hora) ?? 0))];
  const prioridades = [
    ...itens.filter(i => i.estado === 'atrasado'),
    ...itens.filter(i => i.estado !== 'atrasado' && !comHora(i) && i.tipo !== 'compromisso' && i.tipo !== 'filme'),
    ...feitos.filter(i => !comHora(i)),
  ];
  return { agenda, prioridades };
}

/** Planejar: os próximos n dias (a partir de amanhã), cada um com as suas tarefas abertas e os compromissos com hora, para ver
 *  de longe onde a semana aperta. Só o que é seu (as tarefas de qualquer pessoa da casa e as suas; o compromisso privado de
 *  outra pessoa fica de fora). */
export function proximosDias(tarefas: Tarefa[], compromissos: Compromisso[], eu: string, membros: Membro[], hoje: string, n = 7) {
  return Array.from({ length: n }, (_, k) => {
    const dia = somarDias(hoje, k + 1);
    const ts = tarefas.filter(t => t.status === 'open' && t.due_date === dia && ehMinha(t, eu, membros));
    const cs = compromissos
      .filter(e => compromissoHoje(e, dia) && (!e.private || e.created_by === eu))
      .map(e => ({ titulo: e.title, hora: e.at_time ? e.at_time.slice(0, 5) : null }))
      .sort((a, b) => (a.hora ?? '99').localeCompare(b.hora ?? '99'));
    return { dia, tarefas: ts.map(t => t.title), compromissos: cs };
  });
}

/** Onde abrir a conversa com a IA conectada, pelo nome com que ela se registrou no login (Claude, ChatGPT, Gemini). Nome que não
 *  se reconhece não vira link: o botão leva ao Perfil, onde está o conector. */
export function enderecoDaIa(nome: string): string | null {
  if (/claude|anthropic/i.test(nome)) return 'https://claude.ai/new';
  if (/chat\s*gpt|openai/i.test(nome)) return 'https://chatgpt.com/';
  if (/gemini|google/i.test(nome)) return 'https://gemini.google.com/app';
  return null;
}
