import type { AdaptadorLocal, ChaveLocal, LeituraBruta, RegistroLocal, ResultadoCAS } from './armazenamento';
import { chaveSinteticaLab } from './indexeddb';

/** Fronteira estreita para driver SQLite nativo, ainda sem Expo ou abertura real.
 * O driver futuro deve verificar SQLCipher e a chave antes de expor estas funções.
 */
export type ParametroSql = string | number | null;
export interface ExecutorSqlLab {
  primeiro<T>(sql: string, parametros: readonly ParametroSql[]): Promise<T | null>;
  executar(sql: string, parametros: readonly ParametroSql[]): Promise<{ alteracoes: number }>;
}
export interface ConexaoSqlLab extends ExecutorSqlLab {
  /** Só retorna após commit; rejeita se abortar, inclusive falha no commit. */
  exclusiva<T>(operacao: (tx: ExecutorSqlLab) => Promise<T>): Promise<T>;
}
type Linha = { dono:string; colecao:string; id:string; esquema:number; revisao:number; removido:number; dados:string|null };
const tabela = 'homya2_lab_registros';
export const SQL_CRIAR_LAB = `CREATE TABLE IF NOT EXISTS ${tabela} (
  dono TEXT NOT NULL, colecao TEXT NOT NULL, id TEXT NOT NULL,
  esquema INTEGER NOT NULL CHECK(esquema > 0),
  revisao INTEGER NOT NULL CHECK(revisao > 0),
  removido INTEGER NOT NULL CHECK(removido IN (0,1)),
  dados TEXT CHECK((removido=1 AND dados IS NULL) OR (removido=0 AND dados IS NOT NULL)),
  PRIMARY KEY(dono,colecao,id)
) STRICT`;
const sqlLer = `SELECT dono,colecao,id,esquema,revisao,removido,dados FROM ${tabela} WHERE dono=? AND colecao=? AND id=?`;
const sqlInserir = `INSERT INTO ${tabela}(dono,colecao,id,esquema,revisao,removido,dados) VALUES(?,?,?,?,?,?,?) ON CONFLICT(dono,colecao,id) DO NOTHING`;
const sqlAtualizar = `UPDATE ${tabela} SET revisao=?,removido=?,dados=? WHERE dono=? AND colecao=? AND id=? AND revisao=? AND esquema=? AND removido=0`;
const params = (c: ChaveLocal) => [c.dono,c.colecao,c.id];
const inteiro = (v:number) => Number.isSafeInteger(v) && v>0;

export function criarAdaptadorSqlLab(conexao:ConexaoSqlLab):AdaptadorLocal {
  return {
    async ler(c):Promise<LeituraBruta> {
      if (!chaveSinteticaLab(c)) return {estado:'indisponivel'};
      try {
        const r=await conexao.primeiro<Linha>(sqlLer,params(c));
        if (!r) return {estado:'ausente'};
        if (r.dono!==c.dono || r.colecao!==c.colecao || r.id!==c.id ||
            !inteiro(r.esquema) || !inteiro(r.revisao) || (r.removido!==0 && r.removido!==1) ||
            (r.removido===1 ? r.dados!==null : typeof r.dados!=='string')) return {estado:'indisponivel'};
        return {estado:'encontrado',registro:{chave:{dono:r.dono,colecao:r.colecao,id:r.id},esquema:r.esquema,revisao:r.revisao,removido:r.removido===1,dados:r.dados}};
      } catch { return {estado:'indisponivel'}; }
    },
    async compararEGravar(c,esperada,r:RegistroLocal):Promise<ResultadoCAS> {
      if (!chaveSinteticaLab(c) || c.dono!==r.chave.dono || c.colecao!==r.chave.colecao || c.id!==r.chave.id ||
          !inteiro(r.esquema) || !inteiro(r.revisao) || (esperada!==null && !inteiro(esperada)) ||
          r.revisao!==(esperada??0)+1 || typeof r.removido!=='boolean' ||
          (r.removido ? r.dados!==null || esperada===null : typeof r.dados!=='string' || r.dados.length>256*1024)) return 'indisponivel';
      try {
        return await conexao.exclusiva(async tx=>{
          const resultado=esperada===null?
            await tx.executar(sqlInserir,[...params(c),r.esquema,r.revisao,Number(r.removido),r.dados]):
            await tx.executar(sqlAtualizar,[r.revisao,Number(r.removido),r.dados,...params(c),esperada,r.esquema]);
          if (resultado.alteracoes===1) return 'gravado';
          if (resultado.alteracoes===0) return 'conflito';
          throw Error('Contagem de alterações inválida');
        });
      } catch { return 'indisponivel'; }
    },
  };
}
