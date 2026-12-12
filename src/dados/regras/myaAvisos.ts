/* As ideias da Mya no celular (Gus 12/12/2026, DEC-M-108; a função push decide quando e o texto, em supabase/functions/push/mya.ts).
   O limite e o mês apertado dependem da conta inteira de Finanças (contas na parte de cada um, gastos, mercado previsto e carro),
   que só o app faz: quando a pessoa vê Finanças, o app guarda o resultado (user_state.mya_fin, v221) e o aviso das 19h usa o
   mesmo número da tela. Sem tela e sem rede: conferido em __tests__/push-mya.test.ts. */
export type FinancasParaAviso = { mes: string; casa: string | null; limite: { cat: string; gasto: number; limite: number } | null; falta: number | null };

/** o tipo de gasto mais perto do limite e quanto falta para fechar o mês; null quando a tela mostra outro mês */
export function financasParaAviso(
  limites: Record<string, number>,
  mes: { renda: number; sobra: number; tipos: Record<string, number>; nome?: string } | undefined,
  hoje: string,
  casa: string | null = null,
): FinancasParaAviso | null {
  if (!mes || mes.nome) return null;
  const top = Object.entries(limites)
    .filter(([, v]) => v > 0)
    .map(([cat, v]) => ({ cat, limite: Math.round(v), gasto: Math.round(mes.tipos[cat] ?? 0) }))
    .sort((a, b) => b.gasto / b.limite - a.gasto / a.limite)[0];
  /* a casa vai junto: quem mora em duas casas tem um número por casa, e o aviso só usa o da casa dele (Codex #461) */
  return { mes: hoje.slice(0, 7), casa, limite: top ?? null, falta: mes.renda > 0 && mes.sobra < 0 ? Math.round(-mes.sobra) : null };
}
