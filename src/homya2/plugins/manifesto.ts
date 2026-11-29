/** Contrato inicial declarativo. Somente capacidades registradas; nenhum código executável. */
export type CapacidadeLab = 'registro.marcacao' | 'registro.numero' | 'painel.resumo';
export type ReferenciaCapacidade = { id: CapacidadeLab; versao: 1 };
export type ManifestoPlugin = { id: string; versao: number; nome: string; capacidades: ReferenciaCapacidade[] };
export const capacidadesLab: readonly CapacidadeLab[] = ['registro.marcacao', 'registro.numero', 'painel.resumo'];

function objeto(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function campos(v: Record<string, unknown>, permitidos: string[]): boolean {
  return Object.keys(v).every(k => permitidos.includes(k)) && permitidos.every(k => Object.prototype.hasOwnProperty.call(v, k));
}
export function lerManifestoPlugin(valor: unknown): ManifestoPlugin | null {
  if (!objeto(valor) || !campos(valor, ['id', 'versao', 'nome', 'capacidades'])) return null;
  const { id, versao, nome, capacidades } = valor;
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]{0,63}$/.test(id) ||
      typeof versao !== 'number' || !Number.isSafeInteger(versao) || versao < 1 ||
      typeof nome !== 'string' || !nome.trim() || nome.length > 120 ||
      !Array.isArray(capacidades) || capacidades.length < 1 || capacidades.length > capacidadesLab.length) return null;
  const referencias: ReferenciaCapacidade[] = [];
  for (const c of capacidades) {
    if (!objeto(c) || !campos(c, ['id','versao']) || c.versao !== 1 ||
        typeof c.id !== 'string' || !capacidadesLab.includes(c.id as CapacidadeLab) ||
        referencias.some(r => r.id === c.id)) return null;
    referencias.push({ id: c.id as CapacidadeLab, versao: 1 });
  }
  return { id, versao, nome: nome.trim(), capacidades: referencias };
}
