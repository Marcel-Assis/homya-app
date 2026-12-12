/* Finanças completa, lote 3 (telas c2, c3 e c4 aprovadas pelo Gus em 12/12/2026): o mês flexível. Regras sem tela, testadas em
   __tests__/mes-flexivel.test.ts.
   - Imprevisto: de onde tirar o valor, na ordem que menos dói: cortar os limites dos desejos (até metade do que ainda sobra em cada
     um), usar a reserva, pausar o extra da dívida só neste mês. As chaves começam ligadas só até cobrir o valor.
   - Calendário do dinheiro: entradas (as partes da renda, no dia certo) e saídas (as contas, no vencimento) dia a dia, o saldo do
     mês acumulado e o dia que aperta (o saldo fica abaixo de zero antes da próxima entrada).
   - Virada do mês: como cada limite fechou e os limites sugeridos para o mês novo, sem mudar o total (quem passou sobe para perto
     do real, arredondado de 50 em 50; quem sobrou cobre a diferença). */
import { centavos } from './partes';

/* ---------- imprevisto ---------- */
export type Corte = { id: string; titulo: string; detalhe: string; v: number; tipo: 'limite' | 'reserva' | 'pausa'; c?: string; novo?: number; essencial?: boolean };

export function deOndeTirar(o: {
  valor: number;
  limites: { c: string; nome: string; L: number; gasto: number; essencial?: boolean }[];
  reserva: { tem: number } | null;
  extraDivida: number;
  brl: (v: number) => string;
}): Corte[] {
  const corte = (x: (typeof o.limites)[number]): Corte | null => {
    const sobra = centavos(x.L - x.gasto);
    const v = Math.floor(Math.max(0, sobra) / (x.essencial ? 3 : 2) / 10) * 10;
    if (v < 10) return null;
    return { id: `l:${x.c}`, titulo: `Tirar de ${x.nome.toLowerCase()}`, detalhe: x.essencial ? 'aperta o mês' : `limite de ${o.brl(x.L)} para ${o.brl(centavos(x.L - v))}`, v, tipo: 'limite', c: x.c, novo: centavos(x.L - v), essencial: !!x.essencial };
  };
  const porValor = (a: Corte, b: Corte) => b.v - a.v;
  const desejos = o.limites.filter(x => !x.essencial).map(corte).filter((x): x is Corte => !!x).sort(porValor);
  const essenciais = o.limites.filter(x => x.essencial).map(corte).filter((x): x is Corte => !!x).sort(porValor);
  const reserva: Corte[] = o.reserva && o.reserva.tem > 0 ? [{ id: 'reserva', titulo: 'Usar a reserva', detalhe: '', v: centavos(o.reserva.tem), tipo: 'reserva' }] : [];
  const pausa: Corte[] = o.extraDivida > 0 ? [{ id: 'pausa', titulo: 'Pausar o extra da dívida', detalhe: 'só neste mês', v: centavos(o.extraDivida), tipo: 'pausa' }] : [];
  /* o imprevisto grande (maior que tudo o que dá para remanejar das áreas) é para a reserva: ela vem primeiro */
  const dasAreas = [...desejos, ...essenciais].reduce((t, c) => t + c.v, 0);
  return o.valor > dasAreas && reserva.length ? [...reserva, ...desejos, ...essenciais, ...pausa] : [...desejos, ...essenciais, ...reserva, ...pausa];
}

/* as chaves que começam ligadas: na ordem, até cobrir; a última usa só o que falta (no limite, arredondado de 10 em 10) */
export function ligadasAteCobrir(cortes: Corte[], valor: number): Record<string, number> {
  const r: Record<string, number> = {};
  let falta = valor;
  for (const c of cortes) {
    if (falta <= 0) break;
    const v = c.tipo === 'limite' ? Math.min(c.v, Math.ceil(falta / 10) * 10) : Math.min(c.v, falta);
    r[c.id] = centavos(v);
    falta = centavos(falta - v);
  }
  return r;
}

/* quanto uma chave usa ao ligar: o que falta para cobrir (no limite, de 10 em 10), até o máximo dela */
export function usoAoLigar(c: Corte, falta: number): number {
  if (falta <= 0) return c.v;
  return c.tipo === 'limite' ? Math.min(c.v, Math.ceil(falta / 10) * 10) : Math.min(c.v, centavos(falta));
}

export const coberto = (usado: Record<string, number>) => centavos(Object.values(usado).reduce((t, v) => t + v, 0));

/* ---------- calendário ---------- */
export type Movimento = { dia: string; nome: string; v: number }; // v > 0 entra, v < 0 sai
export type Dia = { dia: string; saldo: number; movs: Movimento[] };

export function diaADia(k: string, movs: Movimento[], fim: number): Dia[] {
  const l: Dia[] = [];
  let saldo = 0;
  for (let d = 1; d <= fim; d++) {
    const dia = `${k.slice(0, 8)}${String(d).padStart(2, '0')}`;
    const m = movs.filter(x => x.dia === dia).sort((a, b) => b.v - a.v);
    saldo = centavos(saldo + m.reduce((t, x) => t + x.v, 0));
    l.push({ dia, saldo, movs: m });
  }
  return l;
}

/* o dia que aperta: o primeiro dia com o saldo abaixo de zero, a conta que puxou e quantos dias antes da próxima entrada */
export function diaQueAperta(dias: Dia[]): { dia: string; saldo: number; conta: Movimento | null; antesDe: { dia: string; nome: string; dias: number } | null } | null {
  const i = dias.findIndex(d => d.saldo < 0);
  if (i < 0) return null;
  const d = dias[i];
  const conta = d.movs.filter(m => m.v < 0).sort((a, b) => a.v - b.v)[0] ?? null;
  const j = dias.findIndex((x, n) => n > i && x.movs.some(m => m.v > 0));
  const ent = j >= 0 ? dias[j].movs.find(m => m.v > 0)! : null;
  return { dia: d.dia, saldo: d.saldo, conta, antesDe: ent ? { dia: dias[j].dia, nome: ent.nome, dias: j - i } : null };
}

/* ---------- virada do mês ---------- */
export type Fechou = { c: string; nome: string; L: number; gasto: number; passou: number };
export const arred50 = (v: number) => Math.ceil(v / 50) * 50;

export function limitesSugeridos(fechou: Fechou[]): { c: string; nome: string; de: number; para: number }[] {
  const subir = fechou.filter(f => f.passou > 0).map(f => ({ ...f, para: Math.min(arred50(f.gasto), arred50(f.L * 1.5)) }));
  let precisa = subir.reduce((t, f) => t + (f.para - f.L), 0);
  const descer = fechou
    .filter(f => f.passou <= 0 && f.L - f.gasto >= 50)
    .sort((a, b) => b.L - b.gasto - (a.L - a.gasto))
    .map(f => {
      const pode = Math.floor((f.L - f.gasto) / 50) * 50;
      const tira = Math.min(pode, Math.max(0, precisa));
      precisa -= tira;
      return { ...f, para: f.L - tira };
    })
    .filter(f => f.para !== f.L);
  /* sem de onde cobrir, sobe só até onde dá (o total do mês não muda) */
  if (precisa > 0) {
    let sobra = precisa;
    for (const f of [...subir].reverse()) {
      const volta = Math.min(sobra, f.para - f.L);
      f.para -= volta;
      sobra -= volta;
    }
  }
  return [...subir, ...descer].filter(f => f.para !== f.L).map(f => ({ c: f.c, nome: f.nome, de: f.L, para: f.para }));
}

/* ---------- limites por área (Gus 12/12/2026 13:15Z: "ajudar o usuário a definir verbas para cada área" já no começo) ----------
   As áreas são os tipos de gasto do dia a dia (comer fora, lazer, transporte…): as contas fixas, o "Outros" (não diz o que é), o Guardar, o mercado (tem a verba
   dele em Compras) e o carro (verba própria) ficam fora. Com gastos anotados, o limite sugerido é a média dos meses fechados que
   tiveram gasto, arredondada para cima de 50 em 50; sem histórico, um ponto de partida pela renda. */
export const FORA_DAS_AREAS = new Set(['Outros', 'Moradia', 'Energia', 'Água', 'Internet', 'Celular', 'Streaming', 'Cartão', 'Impostos', 'Educação', 'Guardar', 'Mercado', 'Carro', 'Sua parte da casa']);
export const PONTO_DE_PARTIDA: [string, number][] = [
  ['Transporte', 0.08],
  ['🍽️ Comer fora', 0.05],
  ['🎉 Lazer', 0.05],
  ['🛍️ Compras', 0.04],
];
export const MAX_AREAS = 6;
export type AreaSugerida = { c: string; v: number; de: 'media' | 'renda'; atual: number | null };

export function limitesParaAreas(o: { meses: Record<string, number>[]; renda: number; atuais: Record<string, number> }): AreaSugerida[] {
  const soma: Record<string, number> = {},
    vezes: Record<string, number> = {};
  for (const m of o.meses)
    for (const [c, v] of Object.entries(m))
      if (!FORA_DAS_AREAS.has(c) && v > 0) {
        soma[c] = (soma[c] || 0) + v;
        vezes[c] = (vezes[c] || 0) + 1;
      }
  const mesesComGasto = o.meses.filter(m => Object.entries(m).some(([c, v]) => !FORA_DAS_AREAS.has(c) && v > 0)).length;
  const atual = (c: string) => (Number(o.atuais[c]) > 0 ? Number(o.atuais[c]) : null);
  if (mesesComGasto)
    return Object.keys(soma)
      .map(c => ({ c, v: arred50(soma[c] / mesesComGasto), de: 'media' as const, atual: atual(c) }))
      .sort((a, b) => b.v - a.v)
      .slice(0, MAX_AREAS);
  if (!(o.renda > 0)) return [];
  return PONTO_DE_PARTIDA.map(([c, p]) => ({ c, v: Math.max(50, Math.floor((o.renda * p) / 50) * 50), de: 'renda' as const, atual: atual(c) }));
}

/* ---------- limites dinâmicos (Gus 12/12/2026 13:18Z: "ajusta de um lado, seja valor ou porcentagem, e automaticamente já ajusta
   o restante; mostre sugestões que funcionam, como a 50/30/20, e explique o porquê") ---------- */
/* mexeu num, os outros se ajustam para a soma continuar a mesma: a diferença sai (ou entra) dos outros na proporção do que cada um
   tem (todos zerados: por igual), de passo em passo; o que sobra do arredondamento vai para o maior dos outros */
export function rebalancear(valores: number[], i: number, novo: number, passo = 1): number[] {
  const total = valores.reduce((t, v) => t + v, 0);
  const v = Math.max(0, Math.min(total, Math.round(novo / passo) * passo));
  const outros = valores.map((x, j) => (j === i ? 0 : x));
  const base = outros.reduce((t, x) => t + x, 0);
  const n = valores.length - 1;
  if (n <= 0) return [total];
  const resto = total - v;
  const r = valores.map((x, j) => (j === i ? v : Math.floor((base > 0 ? (x / base) * resto : resto / n) / passo) * passo));
  const falta = Math.round((total - r.reduce((t, x) => t + x, 0)) * 100) / 100;
  if (falta) {
    const k = r.reduce((m, x, j) => (j !== i && (m < 0 || x > r[m]) ? j : m), -1);
    r[k] = Math.round((r[k] + falta) * 100) / 100;
  }
  return r;
}

/* as divisões prontas e o porquê de cada uma, em linguagem simples */
export const DIVISOES_EXPLICADAS: { p: [number, number, number]; nome: string; porque: string }[] = [
  { p: [50, 30, 20], nome: '50/30/20', porque: 'A mais usada no mundo. Metade para o que não dá para cortar, 30% para viver bem e 20% para o futuro: reserva, objetivos ou dívidas.' },
  { p: [60, 30, 10], nome: '60/30/10', porque: 'Para quando o aluguel e as contas pesam mais. Guarda menos, mas guarda todo mês, que é o que cria o hábito.' },
  { p: [70, 20, 10], nome: '70/20/10', porque: 'Para apertar e sair do vermelho. O essencial cabe, os desejos ficam enxutos e os 10% vão para a dívida ou a reserva.' },
];
/* a sugerida: pelo peso das contas fixas na renda (o essencial precisa caber) */
export function divisaoSugerida(fixas: number, renda: number): number {
  if (!(renda > 0)) return 0;
  const peso = fixas / renda;
  return peso > 0.55 ? 2 : peso > 0.45 ? 1 : 0;
}
