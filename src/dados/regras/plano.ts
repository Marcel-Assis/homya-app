/* O Plano do mês (js/plano.js do PWA), sem tela e sem rede (testado em __tests__/plano-pwa.test.ts): a renda dividida em três
   partes (Essencial, Desejos, Guardar). Cada tipo de conta cai numa parte (o mercado é Essencial) e a pessoa muda a divisão e a
   parte de cada tipo; uma conta pode ter a parte dela (bills.plan_group). households.money_plan (v115) =
   { p: [essencial, desejos, guardar] em %, g: { tipo: "n" | "w" | "s" }, l: { tipo: valor por mês }, mk }: vale para a casa toda;
   sem nada gravado, 50/30/20 com as partes de PLANO_PAD. Os números são os do Mês (totalDoMes), como no PWA.
   sem: true = a casa escolheu ficar sem plano (Gus, 01/11): Finanças não divide a renda em partes; a divisão e as partes
   escolhidas ficam guardadas para quando voltar, e os limites por tipo continuam valendo (não dependem da divisão).
   sp: true = sem a previsão do mercado (Gus, 10/11): o mês atual conta só o mercado que já foi comprado. */
import { centavos, mesDinheiro, totalDoMes, type DadosDinheiro, type Vista } from './dinheiro';
import { deYmd, mesChave } from '@/lib/datas';

export type Parte = 'n' | 'w' | 's';
export type PlanoDinheiro = { p?: number[]; g?: Record<string, string>; l?: Record<string, number>; mk?: boolean; sem?: boolean; sp?: boolean };
/* a casa escolheu ficar sem plano (Plano do mês › Dividir a renda desligado) */
export const semPlano = (m: PlanoDinheiro | null | undefined) => !!m?.sem;

export const PARTES: [Parte, string, string][] = [
  ['n', 'Essencial', 'Casa, contas fixas, mercado, saúde e transporte'],
  ['w', 'Desejos', 'Lazer, streaming, compras e o que dá para cortar'],
  ['s', 'Guardar', 'Reserva, investimentos e objetivos de juntar dinheiro'],
];
export const DIVISOES = [
  [50, 30, 20],
  [60, 30, 10],
  [70, 20, 10],
];
export const PADRAO: Record<string, Parte> = {
  Moradia: 'n', Energia: 'n', Água: 'n', Internet: 'n', Celular: 'n', Transporte: 'n', Saúde: 'n', Educação: 'n', Impostos: 'n', Mercado: 'n', Carro: 'n',
  'Sua parte da casa': 'n', Cartão: 'w', Streaming: 'w', Outros: 'w', Guardar: 's',
};

/* os tipos de conta prontos (BILL_CATS) e o tipo pelo nome, quando a pessoa não escolheu (guessCat) */
export const TIPOS_CONTA = ['Moradia', 'Energia', 'Água', 'Internet', 'Celular', 'Cartão', 'Streaming', 'Transporte', 'Saúde', 'Educação', 'Impostos', 'Guardar', 'Outros'];
const ADIVINHA: [RegExp, string][] = [
  [/^guardar\b|\b(poupan[çc]a|reserva de emerg)/i, 'Guardar'],
  [/\b(iptu|ipva|irpf|imposto|darf|das\b|mei\b|taxa do lixo|licenciamento)/i, 'Impostos'],
  [/\b(luz|energia|enel|light|cemig|copel|cpfl)/i, 'Energia'],
  [/(água|agua|cedae|sabesp|esgoto)/i, 'Água'],
  [/\b(internet|net|fibra|wi-?fi)\b/i, 'Internet'],
  [/\b(aluguel|condom[ií]nio|financiamento)/i, 'Moradia'],
  [/\b(netflix|spotify|disney|prime|max\b|globoplay|youtube)/i, 'Streaming'],
  [/\b(cart[ãa]o|fatura|nubank)/i, 'Cartão'],
  [/\b(celular|tim\b|vivo\b|claro\b)/i, 'Celular'],
  [/\b(plano de sa[úu]de|unimed|amil|farm[áa]cia)/i, 'Saúde'],
  [/\b(escola|faculdade|curso|mensalidade)/i, 'Educação'],
];
export const tipoDaConta = (t: string) => ADIVINHA.find(([re]) => re.test(t || ''))?.[1] ?? null;

export const divisaoOk = (p: unknown): p is number[] =>
  Array.isArray(p) && p.length === 3 && p.every(x => Number.isInteger(x) && x >= 0 && x <= 100) && p[0] + p[1] + p[2] === 100;
export const divisaoTxt = (p: number[]) => p.join('/');
export function configDoPlano(m: PlanoDinheiro | null | undefined) {
  return { p: divisaoOk(m?.p) ? m!.p! : DIVISOES[0], g: m?.g && typeof m.g === 'object' ? m.g : {} };
}
/* a parte de um tipo: a escolhida, a do padrão ou, no tipo criado pela pessoa, Desejos */
export function parteDoTipo(m: PlanoDinheiro | null | undefined, c: string): Parte {
  const g = configDoPlano(m).g[c];
  return g === 'n' || g === 'w' || g === 's' ? g : (PADRAO[c] ?? 'w');
}
export const limitesDoPlano = (m: PlanoDinheiro | null | undefined): Record<string, number> => (m?.l && typeof m.l === 'object' ? m.l : {});

export type ItemParte = { c: string; v: number; conta?: string; tipo?: string };
export type GrupoPlano = { g: Parte; nome: string; pct: number; alvo: number; v: number; its: ItemParte[] };

/* o mês no plano (planoMes): o alvo de cada parte (renda × %) e quanto já vai nela (contas do mês, com a estimativa das que
   variam, e o mercado). A conta com parte própria sai do tipo e entra na parte escolhida, com o nome dela */
export function planoDoMes(d: DadosDinheiro, plano: PlanoDinheiro | null | undefined, k: string, eu: string, hoje: string, vista: Vista) {
  const T = totalDoMes(d, k, eu, hoje, vista), M = T.M, cfg = configDoPlano(plano);
  // os tipos do mês com o mercado previsto e, aqui, o Guardar (que as Análises deixam fora do que saiu)
  const tipos: Record<string, number> = { ...T.tipos, ...(M.tipos.Guardar ? { Guardar: M.tipos.Guardar } : {}) };
  const proprias: (ItemParte & { g: string })[] = [];
  M.lista.forEach((c, i) => {
    /* a conta sem tipo (o nome não lembrou nenhum) é conta fixa: vai para Essencial com o nome dela, não para os Desejos de "Outros"
       (Gus 13/12/2026, pente fino da Finanças) */
    const pg = c.plan_group || (!c.category ? 'n' : null);
    if (pg && M.vals[i].v > 0) {
      const t = c.category || 'Outros';
      tipos[t] = centavos((tipos[t] || 0) - M.vals[i].v);
      proprias.push({ c: c.title, v: M.vals[i].v, conta: c.id, tipo: t, g: pg });
    }
  });
  const gs: GrupoPlano[] = PARTES.map(([g, nome], i) => {
    const its = [
      ...Object.entries(tipos)
        .filter(([c, v]) => v > 0 && parteDoTipo(plano, c) === g)
        .map(([c, v]): ItemParte => ({ c, v })),
      ...proprias.filter(o => o.g === g).map(({ c, v, conta, tipo }) => ({ c, v, conta, tipo })),
    ].sort((a, b) => b.v - a.v);
    return { g, nome, pct: cfg.p[i], alvo: centavos((M.renda * cfg.p[i]) / 100), v: centavos(its.reduce((s, x) => s + x.v, 0)), its };
  });
  const [n, w, s] = gs, livre = centavos(M.renda - n.v - w.v - s.v), falta = centavos(s.alvo - s.v);
  // o que fazer: guardar por mês o que falta (no máximo o que sobra), em dezenas
  const guardar = Math.max(10, Math.floor(Math.min(falta, Math.max(livre, 0) || falta) / 10) * 10);
  // para o essencial caber: quanto sobra para o mercado (vira a verba do mês em Compras)
  const fixo = centavos(n.v - (n.its.find(x => x.c === 'Mercado')?.v || 0)), verba = Math.floor((n.alvo - fixo) / 10) * 10;
  const lims = Object.entries(limitesDoPlano(plano))
    .filter(([, L]) => Number(L) > 0)
    .map(([c, L]) => {
      const v = centavos(M.tipos[c] || 0);
      return { c, L: Number(L), v, sobra: centavos(Number(L) - v) };
    })
    .sort((a, b) => a.sobra - b.sobra);
  return { T, M, renda: M.renda, gs, est: T.est, livre, falta, guardar, verba, lims, cfg, passou: k < mesChave(deYmd(hoje)) };
}
export type PlanoMes = ReturnType<typeof planoDoMes>;

/* a frase do cartão: o que fazer com o mês (uma só) */
export function fraseDoPlano(X: PlanoMes, brl: (v: number) => string) {
  const [n, , s] = X.gs, ap = X.est ? 'cerca de ' : '';
  if (n.v > n.alvo) return `O essencial passou do plano: ${ap}${brl(centavos(n.v - n.alvo))} saem de desejos ou do que ia guardar.`;
  if (s.v >= s.alvo) return `Guardar está em dia.${X.livre > 0 ? ` Ainda sobram ${ap}${brl(X.livre)} no mês.` : ''}`;
  if (X.livre >= s.alvo - s.v) return `Dá para guardar os ${brl(X.falta)} que faltam: sobram ${ap}${brl(X.livre)} no mês.`;
  if (X.livre > 0) return `Sobram ${ap}${brl(X.livre)} no mês: guarde o que der.`;
  return 'Os gastos já usam toda a renda deste mês.';
}

/* o limite de um tipo no mês (limiteDe): quanto já foi e quanto ainda dá, na visão aberta */
export function limiteDoTipo(d: DadosDinheiro, plano: PlanoDinheiro | null | undefined, c: string, k: string, eu: string, hoje: string, vista: Vista) {
  const L = Number(limitesDoPlano(plano)[c]);
  if (!(L > 0)) return null;
  const v = centavos(mesDinheiro(d, k, eu, hoje, false, vista).tipos[c] || 0);
  return { L, v, sobra: centavos(L - v) };
}
export const limiteTxt = (x: { sobra: number }, brl: (v: number) => string) => (x.sobra >= 0 ? `ainda dá ${brl(x.sobra)}` : `passou ${brl(-x.sobra)}`);
export const limiteEstado = (x: { sobra: number; L: number }): 'atrasado' | 'hoje' | 'normal' => (x.sobra < 0 ? 'atrasado' : x.sobra < x.L * 0.2 ? 'hoje' : 'normal');

/* gravar: o plano novo (a divisão, a parte de um tipo, um limite), mantendo o resto do que a casa já tinha */
export function comDivisao(m: PlanoDinheiro | null, p: number[]): PlanoDinheiro {
  const { sem: _sem, ...resto } = m ?? {};
  return { ...resto, p };
}
/* ficar sem plano: guarda o resto (a divisão e as partes voltam iguais quando a pessoa ligar de novo) */
export function comSemPlano(m: PlanoDinheiro | null): PlanoDinheiro {
  return { ...(m ?? {}), sem: true };
}
export function comParte(m: PlanoDinheiro | null, c: string, g: Parte): PlanoDinheiro {
  const gs = { ...(m?.g ?? {}) };
  if (PADRAO[c] === g || (!PADRAO[c] && g === 'w')) delete gs[c]; // o padrão não precisa ser gravado
  else gs[c] = g;
  return { ...(m ?? {}), g: gs };
}
export function comLimite(m: PlanoDinheiro | null, c: string, v: number): PlanoDinheiro {
  const l = { ...(m?.l ?? {}) };
  if (v > 0) l[c] = v;
  else delete l[c];
  return { ...(m ?? {}), l };
}
