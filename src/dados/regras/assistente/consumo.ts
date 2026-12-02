/* Métricas do MVP: puras, sem IA; o servidor informa agregados do próprio titular.
   Microdólares inteiros evitam arredondamento de moeda. Estimativa interna não é fatura Google. */
export type ConsumoMes = {
  tetoMicro: number;
  custoMicro: number; // inclui reservas e falhas sem recibo, conforme contabilidade do gateway
  reservadoMicro: number;
  chamadas: number; // exclui bloqueios por limite
  falhas: number;
  bloqueadas: number;
  tokensEntrada: number;
  tokensSaida: number;
  diasDecorridos: number;
  diasMes: number;
};
export type FaixaConsumo = 'normal' | 'informar' | 'atencao' | 'prioritario' | 'limite';
export function metricasConsumo(c: ConsumoMes) {
  const percentual = c.tetoMicro > 0 ? c.custoMicro / c.tetoMicro * 100 : 100;
  const faixa: FaixaConsumo = percentual >= 100 ? 'limite' : percentual >= 90 ? 'prioritario' : percentual >= 80 ? 'atencao' : percentual >= 50 ? 'informar' : 'normal';
  return {
    percentual, faixa, restanteMicro: Math.max(0, c.tetoMicro - c.custoMicro),
    medioMicro: c.chamadas > 0 ? c.custoMicro / c.chamadas : null,
    projecaoMicro: c.diasDecorridos > 0 && c.diasMes >= c.diasDecorridos ? Math.ceil(c.custoMicro / c.diasDecorridos * c.diasMes) : null,
    tokensTotal: c.tokensEntrada + c.tokensSaida,
  };
}
/** Valida dados agregados; não exibir zero quando falhar a leitura. */
export function validarConsumo(v: unknown): ConsumoMes | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const campos = ['tetoMicro','custoMicro','reservadoMicro','chamadas','falhas','bloqueadas','tokensEntrada','tokensSaida','diasDecorridos','diasMes'] as const;
  if (!campos.every(k => typeof o[k] === 'number' && Number.isSafeInteger(o[k]) && Number(o[k]) >= 0)) return null;
  const c = Object.fromEntries(campos.map(k => [k, o[k]])) as ConsumoMes;
  if (c.reservadoMicro > c.custoMicro || c.falhas > c.chamadas || c.diasMes < 28 || c.diasMes > 31 || c.diasDecorridos > c.diasMes) return null;
  return c;
}
/** Uma faixa nova dispara aviso uma vez por sessão; persistência por conta/mês ainda será ligada. */
export function novoAviso(faixa: FaixaConsumo, jaVistas: readonly FaixaConsumo[]) {
  return faixa !== 'normal' && !jaVistas.includes(faixa);
}
