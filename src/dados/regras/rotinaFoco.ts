/* Rotina com foco (Gus, 12/11: "tenho TDAH, preciso de rotina bem definida"). O que os estudos de TDAH em adultos mostram que ajuda,
   em cima da Rotina: o bloco feito um passo por vez, com o tempo de cada passo à vista (a percepção do tempo falha no TDAH); a deixa
   "Depois de…" no lugar de só uma hora (planos "se… então…"); a versão mínima para o Dia difícil (falhar um dia não desfaz o hábito,
   mas a culpa faz largar); o aviso antes da troca de bloco; e a recompensa no fim (o TDAH responde à recompensa imediata).
   Os campos moram no próprio bloco (Coisa.min, Bloco.deixa, minimo, avisa, premio). Sem tela e sem rede. */
import { duracaoTexto, type Bloco, type Coisa } from './rotina';

export { DIFICIL, tipoDificil } from './rotina';

/* os passos do bloco para fazer um por vez: as coisas para marcar, na ordem, com os minutos de cada uma */
export const passosDoBloco = (b: Bloco): Coisa[] => b.itens ?? [];
/* o bloco se faz passo a passo quando tem pelo menos 2 coisas, ou 1 com tempo */
export const fazPassoAPasso = (b: Bloco) => {
  const p = passosDoBloco(b);
  return p.length >= 2 || (p.length === 1 && !!p[0].min);
};
/* quanto o bloco leva somando os passos com tempo (0 quando nenhum tem) */
export const minutosDoBloco = (b: Bloco) => passosDoBloco(b).reduce((s, x) => s + (x.min ?? 0), 0);

/* o passo da vez: o primeiro que falta, na ordem; null quando todos foram feitos */
export function passoDaVez(b: Bloco, feitas: Set<string>, pulados: Set<string> = new Set()) {
  const p = passosDoBloco(b);
  const i = p.findIndex(x => !feitas.has(x.id) && !pulados.has(x.id));
  return i < 0 ? null : { passo: p[i], n: i + 1, de: p.length };
}

/* o tempo do passo: quanto já passou desde que começou (em segundos) e quanto falta; sem minutos, conta para cima */
export function tempoDoPasso(min: number | undefined, segundos: number) {
  if (!min) return { pct: null, resta: null, passou: segundos, extra: 0 };
  const total = min * 60;
  return { pct: Math.max(0, 1 - segundos / total), resta: Math.max(0, total - segundos), passou: segundos, extra: Math.max(0, segundos - total) };
}
/* "7 min", "1 min", "menos de 1 min", "+3 min" */
export function textoDoTempo(t: ReturnType<typeof tempoDoPasso>) {
  if (t.resta == null) return t.passou < 60 ? 'agora' : `${Math.floor(t.passou / 60)} min`;
  if (t.extra) return `passou ${Math.max(1, Math.round(t.extra / 60))} min`;
  return t.resta < 60 ? 'menos de 1 min' : `${Math.ceil(t.resta / 60)} min`;
}

/* o aviso antes da troca: as opções e o texto */
export const AVISOS: [number, string][] = [
  [0, 'Não avisar'],
  [5, '5 min antes'],
  [10, '10 min antes'],
  [15, '15 min antes'],
  [30, '30 min antes'],
];
export const textoDoAviso = (b: Bloco) => (b.avisa ? `Em ${duracaoTexto(b.avisa)}: ${b.t}` : null);

/* os minutos de um passo (as fichas da janela do bloco) */
export const MINUTOS_DO_PASSO: [number, string][] = [
  [0, 'Sem tempo'],
  [1, '1 min'],
  [2, '2 min'],
  [5, '5 min'],
  [10, '10 min'],
  [15, '15 min'],
  [20, '20 min'],
  [30, '30 min'],
  [45, '45 min'],
  [60, '1h'],
];
