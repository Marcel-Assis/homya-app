/** Contrato local do Lab. A decisão remota deve vir de um adaptador autenticado; não é autorização de servidor. */
export type AutorizacaoLab = { conta: string; expiraEm: number; permitido: boolean };
export type EstadoLab = { estado: 'negado' | 'verificando' | 'autorizado'; conta: string | null; tentativa: number; expiraEm: number };
export const inicialLab = (): EstadoLab => ({ estado: 'negado', conta: null, tentativa: 0, expiraEm: 0 });
export function iniciarLab(anterior: EstadoLab, conta: string | null): EstadoLab {
  return { estado: conta ? 'verificando' : 'negado', conta, tentativa: anterior.tentativa + 1, expiraEm: 0 };
}
export function concluirLab(anterior: EstadoLab, tentativa: number, resposta: AutorizacaoLab | null, agora: number): EstadoLab {
  if (anterior.tentativa !== tentativa || anterior.estado !== 'verificando') return anterior;
  if (!anterior.conta || !resposta || resposta.conta !== anterior.conta || resposta.permitido !== true || !Number.isFinite(resposta.expiraEm) || !Number.isFinite(agora) || resposta.expiraEm <= agora) {
    return { ...anterior, estado: 'negado', expiraEm: 0 };
  }
  return { ...anterior, estado: 'autorizado', expiraEm: resposta.expiraEm };
}
export function podeAbrirLab(estado: EstadoLab, conta: string | null, agora: number): boolean {
  return estado.estado === 'autorizado' && !!conta && conta === estado.conta && Number.isFinite(agora) && estado.expiraEm > agora;
}
