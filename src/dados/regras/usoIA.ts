/* O contador de pedidos da IA no campo de baixo das abas (varredura de UX, Gus 06/12/2026): no teste de 7 dias, sempre à vista, para a
   pessoa saber quantos pedidos ainda tem; no Plus, só quando faltam 20% ou menos. O número vem
   do último que o servidor mandou ao abrir o chat ou junto de uma resposta, guardado no aparelho: as abas não chamam o servidor
   (nada vai à IA antes do consentimento, regra 5.1.2 da Apple). Vale só no mês em que foi guardado: no dia 1, os pedidos voltam. */
export type UsoGuardado = { mes: string; usados: number; limite: number; plus: boolean; teste?: boolean };

/* O uso da Mya em porcentagem do mês (Gus 10/12/2026, print 13: "em vez de 12 de 300 pedidos, a porcentagem, fica menos técnico").
   Até 80%: "4% usado este mês". De 80% a 99%: cor de aviso e "85% usado · renova dia 1". Em 100%: "Você usou tudo deste mês · volta dia 1".
   No teste grátis, os pedidos são do teste (não voltam no dia 1). Quem usou pouco nunca vê "0%": o primeiro pedido já conta 1%. */
export const AVISO_DO_USO = 80;
export type UsoEmPorcento = { pct: number; texto: string; curto: string; rotulo: string; tom: 'suave' | 'alerta' | 'erro'; acabou: boolean };
export function usoEmPorcento(u: { usados: number; limite: number; teste?: boolean }): UsoEmPorcento {
  const usados = Math.max(0, Math.min(u.usados, u.limite));
  const bruto = u.limite > 0 ? (usados / u.limite) * 100 : 100;
  const pct = usados >= u.limite ? 100 : Math.min(99, Math.max(usados > 0 ? 1 : 0, Math.round(bruto)));
  const de = u.teste ? 'do teste' : 'este mês';
  if (pct >= 100) {
    const texto = u.teste ? 'Você usou tudo do teste grátis' : 'Você usou tudo deste mês · volta dia 1';
    return { pct, texto, curto: '100%', rotulo: u.teste ? 'Você usou tudo do teste grátis.' : 'Você usou tudo deste mês. Volta no dia 1.', tom: 'erro', acabou: true };
  }
  if (pct >= AVISO_DO_USO) {
    const texto = u.teste ? `${pct}% usado do teste` : `${pct}% usado · renova dia 1`;
    return { pct, texto, curto: `${pct}%`, rotulo: u.teste ? `${pct}% do teste grátis já foi usado.` : `${pct}% usado ${de}. Renova no dia 1.`, tom: 'alerta', acabou: false };
  }
  return { pct, texto: `${pct}% usado ${de}`, curto: `${pct}%`, rotulo: `${pct}% usado ${de}.`, tom: 'suave', acabou: false };
}

export function contadorDoCampo(u: UsoGuardado | null, mes: string): { texto: string; rotulo: string; tom: 'suave' | 'alerta' | 'erro' } | null {
  /* a IA é só do Plus (Gus 06/12/2026): no Grátis (limite 0) o campo não conta nada, quem toca cai no convite do chat; no teste de
     7 dias, fica sempre à vista; no Plus pago, só a partir de 80% (AVISO_DO_USO) */
  if (!u || u.mes !== mes || u.limite < 1) return null;
  const p = usoEmPorcento(u);
  if (u.plus && !u.teste && p.pct < AVISO_DO_USO) return null;
  return { texto: p.acabou ? 'usou tudo' : p.curto, rotulo: p.rotulo, tom: p.tom };
}
