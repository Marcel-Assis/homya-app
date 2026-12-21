/* Botões no próprio aviso (retenção 21/12/2026, print B, DEC-M-206): o resumo da manhã e o "Fechar o dia?" trazem botões para
   marcar sem abrir o app, para quem tem preguiça de entrar. Só no app do celular (o aviso do navegador não tem categoria).
   No iPhone e no Android o texto do botão é fixo, registrado no aparelho; por isso o aviso diz o nome da tarefa ou da conta, e o
   botão só diz "Feito", "Amanhã" ou "Paguei". A função push manda categoryId (cat) e data.acao; aqui ficam as categorias e a
   leitura do que o botão pediu, sem tela e sem rede (testado em __tests__/acao-do-aviso.test.ts). */

export type BotaoDoAviso = { id: AcaoDoAviso; titulo: string };
export type AcaoDoAviso = 'feita' | 'amanha' | 'paguei';

/* os mesmos ids que a função push manda em categoryId */
export const CATEGORIAS: Record<string, readonly BotaoDoAviso[]> = {
  homya_tarefa: [
    { id: 'feita', titulo: 'Feito' },
    { id: 'amanha', titulo: 'Amanhã' },
  ],
  homya_conta: [{ id: 'paguei', titulo: 'Paguei' }],
  homya_tarefa_conta: [
    { id: 'feita', titulo: 'Tarefa feita' },
    { id: 'paguei', titulo: 'Paguei a conta' },
  ],
};

export const ehAcaoDoAviso = (id: unknown): id is AcaoDoAviso => id === 'feita' || id === 'amanha' || id === 'paguei';

/* o que veio em data.acao: casa e, conforme o botão, a tarefa (t) ou a conta (b), o mês (mes, dia 1) e o valor (v) */
export type DadosDaAcao = { casa: string; t?: string; b?: string; mes?: string; v?: number };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id = (x: unknown) => (typeof x === 'string' && UUID.test(x) ? x : undefined);
export function lerDadosDaAcao(x: unknown): DadosDaAcao | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const casa = id(o.casa);
  if (!casa) return null;
  const mes = typeof o.mes === 'string' && /^\d{4}-\d{2}-01$/.test(o.mes) ? o.mes : undefined;
  const v = typeof o.v === 'number' && Number.isFinite(o.v) && o.v >= 0 && o.v < 1e9 ? o.v : undefined;
  return { casa, t: id(o.t), b: id(o.b), mes, v };
}

/* o que fazer: a tarefa (concluir ou passar para amanhã) ou a conta do mês (pagar hoje com o valor de costume); null = nada a fazer */
export type PassoDoAviso =
  | { tipo: 'concluir'; casa: string; tarefa: string }
  | { tipo: 'adiar'; casa: string; tarefa: string }
  | { tipo: 'pagar'; casa: string; conta: string; mes: string; valor: number };
export function passoDoAviso(acao: unknown, dados: unknown): PassoDoAviso | null {
  if (!ehAcaoDoAviso(acao)) return null;
  const d = lerDadosDaAcao(dados);
  if (!d) return null;
  if (acao === 'feita') return d.t ? { tipo: 'concluir', casa: d.casa, tarefa: d.t } : null;
  if (acao === 'amanha') return d.t ? { tipo: 'adiar', casa: d.casa, tarefa: d.t } : null;
  return d.b && d.mes && d.v != null ? { tipo: 'pagar', casa: d.casa, conta: d.b, mes: d.mes, valor: d.v } : null;
}

/* a mesma resposta pode chegar duas vezes (a tarefa em segundo plano do Android e o ouvinte ao abrir o app): a chave evita marcar em dobro */
export const chaveDaResposta = (idDoAviso: string, acao: string) => `${idDoAviso}:${acao}`;
