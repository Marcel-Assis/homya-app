/* A renda em fontes e partes (Finanças completa, lote 1, Gus 12/12/2026: "recebo 2x no mês e ainda tenho outras fontes de renda,
   não é algo fixo"). Regras sem tela, testadas em __tests__/renda-fontes.test.ts.
   - Cada fonte (Salário, Aluguel do quarto, Freelas…) tem um jeito de receber: uma vez (um dia e um valor), em partes (dois ou
     mais dias, cada um com o valor dele) ou quando cair (sem dia certo: o valor varia).
   - "O valor muda de mês a mês" (varia): a previsão é a média dos últimos 3 meses que caíram; sem histórico, o valor escrito.
   - "Dia útil": se o dia cai no sábado ou no domingo, conta na sexta antes.
   - Moram em incomes.sources (v213). incomes.amount continua sendo o total do mês que entra certo (as fontes de uma vez ou em
     partes; as que variam entram pela previsão), para tudo o que já lê a renda seguir igual. O que caiu de uma fonte que varia
     vira uma entrada (income_extras.source = id da fonte), que aparece no extrato e conta no mês.
   Tudo pode ser mudado depois (regra do Gus): a fonte, os dias, os valores, o jeito de receber e o que caiu. */
import { centavos } from './partes';
import { deYmd, diasNoMes, somarMeses, ymd } from '@/lib/datas';

export type JeitoDeReceber = 'uma' | 'partes' | 'cai';
export type ParteDaRenda = { dia: number; v: number };
export type Fonte = {
  id: string;
  nome: string;
  jeito: JeitoDeReceber;
  /* uma vez: uma parte; em partes: duas ou mais; quando cair: o valor de costume (sem dia) */
  partes: ParteDaRenda[];
  varia?: boolean;
  util?: boolean;
};
/* o que caiu de uma fonte num mês (as entradas com source) */
export type Caiu = { source?: string | null; amount: number; month: string };

export const MAX_FONTES = 12;
export const MAX_PARTES = 6;

const valido = (x: unknown): x is Fonte =>
  !!x && typeof x === 'object' && typeof (x as Fonte).id === 'string' && typeof (x as Fonte).nome === 'string' && Array.isArray((x as Fonte).partes);

/* as fontes guardadas (o banco pode devolver null ou algo antigo): só as que fazem sentido */
export function lerFontes(raw: unknown): Fonte[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(valido).map(f => ({
    id: f.id,
    nome: String(f.nome).slice(0, 40),
    jeito: f.jeito === 'partes' || f.jeito === 'cai' ? f.jeito : 'uma',
    partes: f.partes
      .map(p => ({ dia: Math.min(31, Math.max(1, Math.round(Number(p.dia) || 1))), v: centavos(Math.max(0, Number(p.v) || 0)) }))
      .slice(0, MAX_PARTES),
    ...(f.varia ? { varia: true } : {}),
    ...(f.util ? { util: true } : {}),
  }));
}

/* quem ainda não tem fontes mas tem a renda de antes: uma fonte "Salário" com o valor, sem dia certo (o dia 5 de costume) */
export function fontesDaRendaAntiga(amount: number | null | undefined): Fonte[] {
  const v = Number(amount) || 0;
  return v > 0 ? [{ id: 'salario', nome: 'Salário', jeito: 'uma', partes: [{ dia: 5, v: centavos(v) }] }] : [];
}

/* a fonte "que varia": a quando cair sempre; as outras, se a pessoa ligou a chave */
export const variavel = (f: Fonte) => f.jeito === 'cai' || !!f.varia;
export const somaDasPartes = (f: Fonte) => centavos(f.partes.reduce((s, p) => s + p.v, 0));

/* o que caiu de cada fonte, por mês */
function caiuPorMes(id: string, caiu: Caiu[]) {
  const t: Record<string, number> = {};
  caiu.filter(c => c.source === id).forEach(c => (t[c.month.slice(0, 10)] = centavos((t[c.month.slice(0, 10)] || 0) + Number(c.amount))));
  return t;
}

/* a média dos últimos 3 meses antes de k (só os meses em que caiu algo); null sem histórico */
export function mediaDe3Meses(id: string, caiu: Caiu[], k: string): number | null {
  const t = caiuPorMes(id, caiu);
  const meses = [1, 2, 3].map(i => t[somarMeses(k, -i)]).filter((v): v is number => v != null && v > 0);
  return meses.length ? centavos(meses.reduce((s, v) => s + v, 0) / meses.length) : null;
}

/* a previsão da fonte no mês k: a fixa é a soma das partes; a que varia, a média de 3 meses (ou o valor escrito) */
export function previsaoDaFonte(f: Fonte, caiu: Caiu[], k: string): { v: number; media: boolean } {
  if (!variavel(f)) return { v: somaDasPartes(f), media: false };
  const m = mediaDe3Meses(f.id, caiu, k);
  return m != null ? { v: m, media: true } : { v: somaDasPartes(f), media: false };
}
/* quanto já caiu da fonte no mês k */
export const caiuNoMes = (f: Fonte, caiu: Caiu[], k: string) => caiuPorMes(f.id, caiu)[k] ?? 0;

/* o total que deve entrar no mês (o número grande de "Sua renda") */
export const deveEntrar = (fs: Fonte[], caiu: Caiu[], k: string) => centavos(fs.reduce((s, f) => s + previsaoDaFonte(f, caiu, k).v, 0));

/* o que vai para incomes.amount: só o que entra sem precisar avisar (as fontes de uma vez ou em partes). As que variam entram
   pelo que caiu (as entradas com source), para não contar duas vezes */
export const rendaCerta = (fs: Fonte[]) => centavos(fs.filter(f => !variavel(f)).reduce((s, f) => s + somaDasPartes(f), 0));

/* o dia de verdade da parte no mês k: o último dia do mês quando ele é mais curto; com "dia útil", o sábado e o domingo voltam para a sexta */
export function diaDaParte(f: Fonte, p: ParteDaRenda, k: string): string {
  const d = deYmd(`${k.slice(0, 8)}${String(Math.min(p.dia, diasNoMes(k))).padStart(2, '0')}`);
  if (f.util) {
    const s = d.getDay();
    if (s === 6) d.setDate(d.getDate() - 1);
    if (s === 0) d.setDate(d.getDate() - 2);
  }
  return ymd(d);
}

/* quantos dias de entrada no mês (as fontes de dia certo) */
export const diasDeEntrada = (fs: Fonte[], k: string) => new Set(fs.filter(f => f.jeito !== 'cai').flatMap(f => f.partes.map(p => diaDaParte(f, p, k)))).size;

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const brlCurto = (v: number) => (Math.round(v) === v ? String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d),)/g, '.'));

/* a linha da fonte na lista: "em partes · dia 5 e dia 20" e, à direita, "2.000 + 1.100" */
export function detalheDaFonte(f: Fonte, media: boolean): { detalhe: string; abaixo: string | null } {
  if (f.jeito === 'cai') return { detalhe: 'varia · quando cair', abaixo: media ? 'média de 3 meses' : null };
  const dias = f.partes.map(p => `dia ${p.dia}`);
  const quando = f.jeito === 'partes' ? `em partes · ${dias.slice(0, -1).join(', ')}${dias.length > 1 ? ' e ' : ''}${dias.at(-1)}` : `todo ${dias[0] ?? 'mês'}`;
  return {
    detalhe: `${f.varia ? 'varia · ' : ''}${quando}${f.util ? ' (dia útil)' : ''}`,
    abaixo: f.varia && media ? 'média de 3 meses' : f.jeito === 'partes' && f.partes.length > 1 ? f.partes.map(p => brlCurto(p.v)).join(' + ') : null,
  };
}
export const resumoDasFontes = (fs: Fonte[], k: string) => {
  const d = diasDeEntrada(fs, k);
  return [n(fs.length, 'fonte', 'fontes'), d ? n(d, 'dia de entrada', 'dias de entrada') : null].filter(Boolean).join(' · ');
};

/* "Freelas caiu?": a fonte que varia e ainda não caiu neste mês, depois do dia dela (a quando cair, a partir do dia 1).
   A sugestão do botão é a previsão (a média ou o valor de costume). "Ainda não" esconde até o próximo dia de entrada */
export function perguntaDoCaiu(fs: Fonte[], caiu: Caiu[], hoje: string, dispensadas: string[]): { f: Fonte; sugestao: number | null } | null {
  const k = `${hoje.slice(0, 8)}01`;
  for (const f of fs) {
    if (!variavel(f) || dispensadas.includes(`${f.id}|${k}`)) continue;
    if (caiuNoMes(f, caiu, k) > 0) continue;
    const primeiro = f.jeito === 'cai' ? k : f.partes.map(p => diaDaParte(f, p, k)).sort()[0];
    if (primeiro && primeiro <= hoje) {
      const p = previsaoDaFonte(f, caiu, k).v;
      return { f, sugestao: p > 0 ? p : null };
    }
  }
  return null;
}

/* validar a fonte antes de salvar: o erro de cada campo, embaixo do campo (nunca em aviso) */
export function errosDaFonte(nome: string, jeito: JeitoDeReceber, partes: { dia: string; v: number | null }[]): { nome?: string; partes: Record<number, { dia?: string; v?: string }> } {
  const e: { nome?: string; partes: Record<number, { dia?: string; v?: string }> } = { partes: {} };
  if (!nome.trim()) e.nome = 'Dê um nome, como Salário ou Freelas.';
  partes.forEach((p, i) => {
    const dia = Number(p.dia);
    const x: { dia?: string; v?: string } = {};
    if (jeito !== 'cai' && (!Number.isInteger(dia) || dia < 1 || dia > 31)) x.dia = 'De 1 a 31.';
    if (jeito !== 'cai' && (p.v == null || Number.isNaN(p.v) || p.v <= 0)) x.v = 'Escreva o valor, como 2.000,00.';
    if (jeito === 'cai' && p.v != null && (Number.isNaN(p.v) || p.v < 0)) x.v = 'Escreva só o número, ou deixe vazio.';
    if (x.dia || x.v) e.partes[i] = x;
  });
  return e;
}
