/* "Cadastrar o carro" (Gus, 31/10): o carro ou a moto em etapas, na primeira vez, como o Montar o seu mês. Qual é → quanto marca o
   painel (pode pular) → verba do combustível (pode pular) → gastos que se repetem (troca de óleo, revisão: fichas) → pronto.
   Sem tela e sem rede (testado em __tests__/cadastrar-carro.test.ts); quem grava é a tela, pelas funções de sempre (cadastrar,
   anotarKm, novoItem). */
import { sugestoes, type Carro } from './carro';

export const ETAPAS_DO_CARRO = ['qual', 'km', 'verba', 'gastos', 'pronto'] as const;
export type EtapaDoCarro = (typeof ETAPAS_DO_CARRO)[number];

/* as verbas de um toque: em litros, em kWh e em reais, por período */
export const SUGESTOES_VERBA: Record<string, Record<string, number[]>> = {
  l: { week: [20, 30, 40, 60], fortnight: [40, 60, 80, 120], month: [80, 120, 160, 240] },
  k: { week: [30, 50, 80, 120], fortnight: [60, 100, 160, 240], month: [120, 200, 300, 450] },
  r: { week: [100, 200, 300, 400], fortnight: [200, 400, 600, 800], month: [400, 800, 1200, 1600] },
};

/* os gastos que se repetem do carro ou da moto, com os dois mais comuns já marcados */
export const gastosSugeridos = (kind: 'car' | 'moto') => sugestoes({ kind } as Carro, []);
export const GASTOS_MARCADOS = ['Troca de óleo', 'Revisão'];

/* o nome: espaços limpos, até 40 letras; vazio volta a frase do erro */
export function nomeDoCarro(t: string, ex: string): [string, null] | [null, string] {
  const n = t.replace(/\s+/g, ' ').trim().slice(0, 40);
  return n ? [n, null] : [null, `Escreva um nome, como ${ex.split(',')[0]}.`];
}

/* o km do painel: só os números; vazio = null (pulou); fora da faixa = NaN */
export function kmDoPainel(t: string) {
  const s = t.replace(/\D/g, '');
  if (!s) return null;
  const n = parseInt(s, 10);
  return n < 10000000 ? n : NaN;
}

/* a verba digitada: litros com 1 casa, reais com 2; vazio = null; inválida = NaN */
export function verbaDigitada(t: string, unidade: 'l' | 'r') {
  const s = t.replace(/r\$\s*/i, '').trim();
  if (!s) return null;
  const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);
  if (!Number.isFinite(n) || n <= 0 || n >= 100000) return NaN;
  return unidade === 'l' ? Math.round(n * 10) / 10 : Math.round(n * 100) / 100;
}

/* o gasto marcado como a janela de Novo gasto grava: a cada tantos meses ou km, avisando uma semana antes */
export function itemDoGasto(titulo: string, kind: 'car' | 'moto') {
  const s = gastosSugeridos(kind).find(x => x[0] === titulo);
  return { title: titulo, every_months: s?.[1] ?? 12, every_km: s?.[2] ?? null, warn_days: 7 };
}

export const outraEtapaDoCarro = (i: number, dir: 1 | -1) => Math.min(ETAPAS_DO_CARRO.length - 1, Math.max(0, i + dir));
