/* A barra de sete dias no alto do Hoje (Gus 21/12/2026, print 1-hoje aprovado; "mostrar o ontem", "mostrar a barra de dias como antes"):
   hoje no meio ao abrir (ontem logo à esquerda), tocar escolhe o dia, deslizar muda a semana, tocar no mês abre o calendário e
   "Voltar a hoje" volta ao dia real. O dia escolhido fica cheio e o dia real só com o contorno. Outro dia é só para ver: nada se
   marca nele (consultar não muda registro; o de amanhã já era assim, Gus 12/12/2026). Regras sem tela. */
import { DIAS_SEMANA, diaFalado, diaLocal, nomeMes, somarDias } from '@/lib/datas';
import type { Conclusao } from './hoje';

/** Quantas semanas para cada lado a barra desliza (cinco meses no total: o resto abre pelo calendário). */
export const SEMANAS_PARA_O_LADO = 10;

/** Os sete dias da página k (0 = a de hoje, com hoje no meio; -1 = a semana antes, 1 = a seguinte). */
export function semanaDaBarra(hoje: string, k: number): string[] {
  const ini = somarDias(hoje, k * 7 - 3);
  return Array.from({ length: 7 }, (_, i) => somarDias(ini, i));
}

/** A página em que o dia cai (para a barra ir até ele quando muda por fora, como no "Voltar a hoje"). */
export function paginaDoDia(hoje: string, dia: string): number {
  const n = Math.round((Date.parse(`${dia}T12:00:00`) - Date.parse(`${hoje}T12:00:00`)) / 864e5);
  return Math.floor((n + 3) / 7);
}

/** "sex" e "18": o nome curto do dia da semana e o número. */
export function rotuloDaBarra(d: string): { semana: string; numero: string } {
  const dt = new Date(`${d}T12:00:00`);
  return { semana: DIAS_SEMANA[dt.getDay()].slice(0, 3), numero: String(dt.getDate()) };
}

/** O mês da página, pelo dia do meio ("Dezembro"); quando a semana pega dois meses, os dois ("Dezembro e janeiro"). */
export function mesDaBarra(dias: string[]): string {
  const a = nomeMes(dias[0]), b = nomeMes(dias[dias.length - 1]);
  const m = a === b ? a : `${a} e ${b}`;
  return m.charAt(0).toUpperCase() + m.slice(1);
}

/** O título do dia escolhido: Ontem, Amanhã ou "Quarta, 23/12". */
export function tituloDoDia(d: string, hoje: string): string {
  const f = diaFalado(d, hoje);
  if (f === 'ontem' || f === 'amanhã' || f === 'hoje') return f.charAt(0).toUpperCase() + f.slice(1);
  const dt = new Date(`${d}T12:00:00`);
  const nome = DIAS_SEMANA[dt.getDay()];
  return `${nome.charAt(0).toUpperCase() + nome.slice(1)}, ${f.split(', ')[1]}`;
}

/** O que você fez num dia que passou (as suas conclusões daquele dia, sem repetir a mesma tarefa), na ordem do relógio. */
export function feitasNoDia(cs: Pick<Conclusao, 'id' | 'task_id' | 'title' | 'user_id' | 'completed_at'>[], d: string, eu: string) {
  const vistas = new Set<string>();
  return cs
    .filter(c => c.user_id === eu && c.completed_at && diaLocal(c.completed_at) === d)
    .sort((a, b) => a.completed_at.localeCompare(b.completed_at))
    .filter(c => {
      const k = c.task_id ?? `t:${c.title}`;
      if (vistas.has(k)) return false;
      vistas.add(k);
      return true;
    });
}

/** A frase de um dia que passou: "Você fez 5. Só para ver: nada muda aqui." */
export function fraseDoDiaPassado(feitas: number, faltaram: number): string {
  const fez = feitas ? `Você fez ${feitas}${faltaram ? ` de ${feitas + faltaram}` : ''}.` : faltaram ? 'Nada feito neste dia.' : 'Nada marcado neste dia.';
  return `${fez} Só para ver: nada muda aqui.`;
}
