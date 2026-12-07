/* "Montar o seu mês" (Gus, 31/10): a configuração de Finanças em etapas, na primeira vez. Renda → contas que chegam todo mês →
   quanto e quando vence cada uma → verba do mercado → pronto, com quanto deve sobrar. Sem tela e sem rede
   (testado em __tests__/montar-mes.test.ts); quem grava é a tela, pelas funções de sempre (salvarRenda, salvarConta, mudarVerba). */
import type { FormConta } from '../dinheiro';

/* as contas mais comuns: [nome, varia todo mês, dia de costume] */
export const CONTAS_FIXAS: [string, boolean, number][] = [
  ['Aluguel', false, 5],
  ['Condomínio', false, 10],
  ['Luz', true, 15],
  ['Água', true, 20],
  ['Internet', false, 10],
  ['Celular', false, 10],
  ['Streaming', false, 15],
  ['Plano de saúde', false, 10],
  ['Escola', false, 10],
  ['Academia', false, 5],
];

export type ContaDoMes = { titulo: string; valor: string; dia: string; varia: boolean };

export const ETAPAS_DO_MES = ['renda', 'contas', 'valores', 'verba', 'pronto'] as const;
export type EtapaDoMes = (typeof ETAPAS_DO_MES)[number];

/* a conta escolhida nas fichas vem com o dia de costume e, a que varia, sem valor */
export function contaDaFicha(nome: string): ContaDoMes {
  const f = CONTAS_FIXAS.find(c => c[0] === nome);
  return { titulo: nome, valor: '', dia: String(f?.[2] ?? 10), varia: !!f?.[1] };
}

/* o valor digitado ("1.200", "99,90", "R$ 650") em número; vazio = null; inválido = NaN */
export function lerReais(s: string) {
  const t = String(s).replace(/r\$\s*/i, '').trim();
  if (!t) return null;
  const v = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t);
  return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : NaN;
}

/* o que falta numa conta antes de seguir: [campo, frase] ou null. A que varia pode ficar sem valor */
export function erroDaConta(c: ContaDoMes): ['valor' | 'dia', string] | null {
  const v = lerReais(c.valor);
  if (Number.isNaN(v)) return ['valor', 'Escreva só o número, como 120 ou 99,90.'];
  if (v == null && !c.varia) return ['valor', `Quanto vem de ${c.titulo}? Se muda todo mês, ligue "Varia".`];
  const d = Number(c.dia);
  if (!Number.isInteger(d) || d < 1 || d > 31) return ['dia', 'O dia vai de 1 a 31.'];
  return null;
}

/* a conta como a janela de Nova conta grava: todo mês e da casa, a partir do mês que a pessoa está montando. Antes, o dia que já
   tinha passado empurrava a conta para o mês seguinte: quem montava dezembro no dia 7 via o aluguel do dia 5 só em janeiro, e o
   Dinheiro pulava para janeiro (Marcel 07/12). Agora ela fica no mês montado; se já venceu, um toque em "Já paguei" resolve */
export function formDaConta(c: ContaDoMes, mes: string): FormConta {
  const v = lerReais(c.valor);
  return {
    titulo: c.titulo.trim(),
    valor: v == null || Number.isNaN(v) ? null : v,
    varia: c.varia,
    dia: Number(c.dia),
    repete: '1',
    parcelas: null,
    mes,
    soEu: false,
    quemPaga: null,
  };
}

/* a verba em quanto vai por mês, para a conta do que sobra (cada ida: uma por semana) */
const POR_MES: Record<string, number> = { month: 1, fortnight: 2, week: 4.3, trip: 4.3 };
export const verbaNoMes = (valor: number | null, periodo: string) => (valor ? Math.round(valor * (POR_MES[periodo] ?? 1) * 100) / 100 : 0);

/* quanto deve sobrar: a renda menos as contas (a que varia sem valor não entra) e o mercado do mês; sem renda, null */
export function sobraDoMes(renda: number | null, contas: ContaDoMes[], verba: number | null, periodo: string) {
  const total = contas.reduce((s, c) => s + (lerReais(c.valor) || 0), 0);
  const mercado = verbaNoMes(verba, periodo);
  return { contas: Math.round(total * 100) / 100, mercado, sobra: renda ? Math.round((renda - total - mercado) * 100) / 100 : null };
}

/* a próxima etapa (dir 1) ou a anterior (dir -1): sem conta escolhida, "valores" não tem o que perguntar e é pulada.
   A barra conta sempre as 5, para o "1 de 5" não virar "1 de 4" no meio do caminho */
export function outraEtapa(i: number, dir: 1 | -1, temContas: boolean) {
  let n = Math.min(ETAPAS_DO_MES.length - 1, Math.max(0, i + dir));
  if (ETAPAS_DO_MES[n] === 'valores' && !temContas) n = Math.min(ETAPAS_DO_MES.length - 1, Math.max(0, n + dir));
  return n;
}
