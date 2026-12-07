/* O contador de pedidos da IA no campo de baixo das abas (varredura de UX, Gus 06/12/2026): no teste de 7 dias, sempre à vista, para a
   pessoa saber quantos pedidos ainda tem; no Plus, só quando faltam 20% ou menos. O número vem
   do último que o servidor mandou ao abrir o chat ou junto de uma resposta, guardado no aparelho: as abas não chamam o servidor
   (nada vai à IA antes do consentimento, regra 5.1.2 da Apple). Vale só no mês em que foi guardado: no dia 1, os pedidos voltam. */
export type UsoGuardado = { mes: string; usados: number; limite: number; plus: boolean; teste?: boolean };

export function contadorDoCampo(u: UsoGuardado | null, mes: string): { texto: string; rotulo: string; tom: 'suave' | 'alerta' | 'erro' } | null {
  /* a IA é só do Plus (Gus 06/12/2026): no Grátis (limite 0) o campo não conta nada, quem toca cai no convite do chat; no teste de
     7 dias, a cota é pequena e fica sempre à vista; no Plus pago, só no fim do pacote */
  if (!u || u.mes !== mes || u.limite < 1) return null;
  const restam = Math.max(0, u.limite - u.usados);
  if (u.plus && !u.teste && restam > Math.ceil(u.limite * 0.2)) return null;
  /* no Grátis, os pedidos são de boas-vindas (v202): uma vez só, não voltam no dia 1 */
  if (!restam) return { texto: 'acabaram', rotulo: u.plus ? 'Os pedidos deste mês acabaram. Voltam no dia 1.' : 'Os pedidos de boas-vindas acabaram. No Plus, a IA tem pedidos todo mês.', tom: 'erro' };
  return {
    texto: restam === 1 ? 'resta 1' : `restam ${restam}`,
    rotulo: `${restam === 1 ? 'Resta 1 pedido' : `Restam ${restam} pedidos`} de ${u.limite}${u.plus ? ' neste mês' : ' de boas-vindas'}.`,
    tom: restam <= Math.ceil(u.limite * 0.2) ? 'alerta' : 'suave',
  };
}
