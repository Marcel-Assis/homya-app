/** Catálogo de contratos disponíveis, não de permissões concedidas ou executores ativos. */
export type CapacidadeLab = 'registro.marcacao' | 'registro.numero' | 'painel.resumo';
export type DescritorCapacidade = Readonly<{
  id: CapacidadeLab;
  versao: 1;
  nome: string;
  entrada: 'booleano' | 'numero' | 'referencias';
  efeito: 'registro' | 'leitura';
  estado: 'contrato';
}>;
const catalogo: readonly DescritorCapacidade[] = [
  { id: 'registro.marcacao', versao: 1, nome: 'Marcação', entrada: 'booleano', efeito: 'registro', estado: 'contrato' },
  { id: 'registro.numero', versao: 1, nome: 'Registro numérico', entrada: 'numero', efeito: 'registro', estado: 'contrato' },
  { id: 'painel.resumo', versao: 1, nome: 'Painel de resumo', entrada: 'referencias', efeito: 'leitura', estado: 'contrato' },
];
export const capacidadesLab: readonly CapacidadeLab[] = Object.freeze(catalogo.map(c => c.id));
export function listarCapacidades(): DescritorCapacidade[] {
  return catalogo.map(c => ({ ...c }));
}
export function buscarCapacidade(id: unknown, versao: unknown): DescritorCapacidade | null {
  const encontrada = catalogo.find(c => c.id === id && c.versao === versao);
  return encontrada ? { ...encontrada } : null;
}
