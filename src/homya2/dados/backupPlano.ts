import type { AdaptadorLocal, EscritaLocal } from './armazenamento';
import { abrirRepositorioLocal } from './armazenamento';
import { codecPlanoLab, LIMITE_BACKUP_LAB } from './codecPlano';
import type { PlanoLab } from '../plugins/planoPessoal';
import { mudarEstadoPlanoLab } from '../plugins/planoPessoal';

const formato = 'homya.lab.backup-plano';
const tamanhoValido = (s: string) => s.length <= LIMITE_BACKUP_LAB && new TextEncoder().encode(s).byteLength <= LIMITE_BACKUP_LAB;
const exato = (v: unknown, chaves: string[]): v is Record<string,unknown> => typeof v==='object' && v!==null && !Array.isArray(v) &&
  Object.keys(v).length===chaves.length && chaves.every(k=>Object.prototype.hasOwnProperty.call(v,k));

/** Backup explícito de dados sintéticos, distinto da exportação de modelo.
 * JSON não criptografado nem assinado. Não enviar por IA ou rede.
 */
export function exportarBackupPlanoLab(plano: PlanoLab, dono: string, id: string, confirmado: boolean): string | null {
  if (!confirmado) return null;
  try {
    const p=codecPlanoLab(dono,id).validar(plano);
    if (!p || p.instalacao.estado==='removido') return null;
    const json=JSON.stringify({formato,versao:1,plano:p});
    return tamanhoValido(json)?json:null;
  } catch { return null; }
}
export function lerBackupPlanoLab(json: string, dono: string, id: string): PlanoLab | null {
  try {
    if (typeof json!=='string' || !tamanhoValido(json)) return null;
    const v: unknown=JSON.parse(json);
    if (!exato(v,['formato','versao','plano']) || v.formato!==formato || v.versao!==1) return null;
    const p=codecPlanoLab(dono,id).validar(v.plano);
    return p && p.instalacao.estado!=='removido'?p:null;
  } catch { return null; }
}
/** Apenas restauração para instalação ausente, mesmo dono e ID.
 * Nunca substitui ou ressuscita tombstone. Ativo volta pausado.
 */
export async function restaurarBackupPlanoLab(adaptador: AdaptadorLocal, json: string, dono: string, id: string, confirmado: boolean): Promise<EscritaLocal> {
  if (!confirmado) return {estado:'invalido'};
  const p=lerBackupPlanoLab(json,dono,id);
  if (!p) return {estado:'invalido'};
  const restaurado=p.instalacao.estado==='ativo'?
    mudarEstadoPlanoLab(p,{dono,revisao:p.instalacao.revisao,acao:'pausar',confirmado:true}):p;
  if (!restaurado) return {estado:'invalido'};
  const repo=abrirRepositorioLocal(adaptador,dono,'planos',codecPlanoLab(dono,id));
  try { return await repo.salvar(id,null,restaurado); }
  finally { repo.fechar(); }
}
