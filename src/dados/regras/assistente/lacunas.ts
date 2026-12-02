/** Relato voluntário de necessidade não atendida. Não recebe pedido original, resposta da IA,
 * memória, IDs ou dados de módulos. O texto é escrito e revisado pelo usuário. */
export const AREAS_LACUNA = ['agenda','tarefas','habitos','rotinas','compras','financas','personalizacao','outro'] as const;
export type AreaLacuna = typeof AREAS_LACUNA[number];
export const MAX_RELATO_LACUNA = 1000;
export function formatarRelatoLacuna(area: unknown, descricao: unknown): string | null {
  if (!AREAS_LACUNA.includes(area as AreaLacuna) || typeof descricao !== 'string') return null;
  const msg = descricao.trim();
  if (!msg || msg.length > MAX_RELATO_LACUNA) return null;
  return '[Capacidade solicitada | ' + area + ']\n' + msg;
}
