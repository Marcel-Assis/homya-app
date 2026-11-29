import type { AdaptadorLocal, ChaveLocal, RegistroLocal } from './armazenamento';

/** Adaptador de referência somente para dados sintéticos; não sobrevive à reinicialização. */
export function criarArmazenamentoMemoria(): AdaptadorLocal {
  const itens = new Map<string, RegistroLocal>();
  const chave = (c: ChaveLocal) => JSON.stringify([c.dono, c.colecao, c.id]);
  const copiar = (r: RegistroLocal): RegistroLocal => ({ ...r, chave: { ...r.chave } });
  return {
    async ler(c) {
      const r = itens.get(chave(c));
      return r ? { estado: 'encontrado', registro: copiar(r) } : { estado: 'ausente' };
    },
    async compararEGravar(c, esperada, r) {
      const k = chave(c), anterior = itens.get(k);
      if ((anterior?.revisao ?? null) !== esperada || anterior?.removido) return 'conflito';
      if (chave(r.chave) !== k || r.revisao !== (esperada ?? 0)+1 || (anterior && r.esquema !== anterior.esquema)) return 'conflito';
      itens.set(k, copiar(r));
      return 'gravado';
    },
  };
}
