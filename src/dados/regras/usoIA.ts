/* O contador de pedidos da IA no campo de baixo das abas (varredura de UX, Gus 06/12/2026): no Grátis, sempre à vista, para a
   pessoa saber quantos pedidos ainda tem (escassez verdadeira: os 5 do mês); no Plus, só quando faltam 20% ou menos. O número vem
   do último que o servidor mandou ao abrir o chat ou junto de uma resposta, guardado no aparelho: as abas não chamam o servidor
   (nada vai à IA antes do consentimento, regra 5.1.2 da Apple). Vale só no mês em que foi guardado: no dia 1, os pedidos voltam. */
export type UsoGuardado = { mes: string; usados: number; limite: number; plus: boolean };

export function contadorDoCampo(u: UsoGuardado | null, mes: string): { texto: string; rotulo: string; tom: 'suave' | 'alerta' | 'erro' } | null {
  if (!u || u.mes !== mes) return null;
  const restam = Math.max(0, u.limite - u.usados);
  if (u.plus && restam > Math.ceil(u.limite * 0.2)) return null;
  if (!restam) return { texto: 'acabaram', rotulo: 'Os pedidos deste mês acabaram. Voltam no dia 1.', tom: 'erro' };
  return {
    texto: restam === 1 ? 'resta 1' : `restam ${restam}`,
    rotulo: `${restam === 1 ? 'Resta 1 pedido' : `Restam ${restam} pedidos`} de ${u.limite} neste mês.`,
    tom: restam <= Math.ceil(u.limite * 0.2) ? 'alerta' : 'suave',
  };
}
