/** Transições puras: não agendam tarefas, não apagam registros, não alteram permissões. */
export type EstadoPlugin = 'rascunho' | 'ativo' | 'pausado' | 'arquivado' | 'removido';
export type AcaoPlugin = 'ativar' | 'pausar' | 'reativar' | 'arquivar' | 'remover';
export type InstalacaoPlugin = Readonly<{ id: string; dono: string; manifestoId: string; manifestoVersao: number; estado: EstadoPlugin; revisao: number }>;
export type ResultadoPlugin = { ok: true; instalacao: InstalacaoPlugin } | { ok: false; motivo: 'conta' | 'revisao' | 'transicao' | 'confirmacao' };
const destinos: Record<EstadoPlugin, Partial<Record<AcaoPlugin, EstadoPlugin>>> = {
  rascunho: { ativar: 'ativo', remover: 'removido' },
  ativo: { pausar: 'pausado' },
  pausado: { reativar: 'ativo', arquivar: 'arquivado' },
  arquivado: { reativar: 'ativo', remover: 'removido' },
  removido: {},
};
export function transicionarPlugin(instalacao: InstalacaoPlugin, pedido: { dono: string; revisaoEsperada: number; acao: AcaoPlugin; confirmado: boolean }): ResultadoPlugin {
  if (!pedido.dono || pedido.dono !== instalacao.dono) return { ok: false, motivo: 'conta' };
  if (!Number.isSafeInteger(instalacao.revisao) || instalacao.revisao < 0 || instalacao.revisao >= Number.MAX_SAFE_INTEGER || pedido.revisaoEsperada !== instalacao.revisao) return { ok: false, motivo: 'revisao' };
  const destino = destinos[instalacao.estado]?.[pedido.acao];
  if (!destino || !Object.prototype.hasOwnProperty.call(destinos[instalacao.estado], pedido.acao)) return { ok: false, motivo: 'transicao' };
  if (pedido.confirmado !== true) return { ok: false, motivo: 'confirmacao' };
  return { ok: true, instalacao: { ...instalacao, estado: destino, revisao: instalacao.revisao + 1 } };
}
export function aceitaEfeitoPlugin(instalacao: InstalacaoPlugin, dono: string, revisao: number): boolean {
  return !!dono && dono === instalacao.dono && revisao === instalacao.revisao && instalacao.estado === 'ativo';
}
