import { abrirRepositorioLocal, type AdaptadorLocal } from '../dados/armazenamento';
import { codecPlanoLab } from '../dados/codecPlano';
import type { PlanoLab } from '../plugins/planoPessoal';

const DONO='lab-demonstracao', ID='plano-demo';
export type EstadoPlanoPersistido =
  | { estado:'pronto'; plano:PlanoLab|null; revisao:number|null }
  | { estado:'carregando'|'gravando'|'conflito'|'indisponivel'|'invalido'|'removido' };

/** Sessão exclusiva para fixture sintética. Nenhum ID de conta real ou I/O global.
 * Recibo só após CAS. Em conflito/erro bloqueia ações até leitura explícita.
 */
export function criarSessaoPlanoDemo(adaptador:AdaptadorLocal, observar:(e:EstadoPlanoPersistido)=>void) {
  const repo=abrirRepositorioLocal(adaptador,DONO,'planos',codecPlanoLab(DONO,ID));
  let aberto=true, ocupado=false, atual:EstadoPlanoPersistido={estado:'carregando'};
  function publicar(e:EstadoPlanoPersistido) {
    if (!aberto) return;
    atual=e; observar(e);
  }
  async function carregar() {
    if (!aberto || ocupado) return;
    ocupado=true; publicar({estado:'carregando'});
    try {
      const r=await repo.ler(ID);
      if (r.estado==='encontrado') publicar({estado:'pronto',plano:r.dados,revisao:r.revisao});
      else if (r.estado==='ausente') publicar({estado:'pronto',plano:null,revisao:null});
      else if (r.estado==='removido') publicar({estado:'removido'});
      else publicar({estado:r.estado==='invalido'||r.estado==='incompativel'?'invalido':'indisponivel'});
    } catch { publicar({estado:'indisponivel'}); }
    finally { ocupado=false; }
  }
  async function alterar(esperada:number|null, mutar:(p:PlanoLab|null)=>PlanoLab|null) {
    if (!aberto || ocupado || atual.estado!=='pronto' || atual.revisao!==esperada) return;
    const antes=atual;
    let plano:PlanoLab|null;
    try { plano=mutar(antes.plano); } catch { publicar({estado:'invalido'}); return; }
    if (!plano || plano===antes.plano) return;
    const validado=codecPlanoLab(DONO,ID).validar(plano);
    if (!validado) { publicar({estado:'invalido'}); return; }
    ocupado=true; publicar({estado:'gravando'});
    try {
      const r=await repo.salvar(ID,esperada,validado);
      if (r.estado==='gravado') publicar({estado:'pronto',plano:validado,revisao:r.revisao});
      else publicar({estado:r.estado==='conflito'?'conflito':r.estado==='invalido'?'invalido':'indisponivel'});
    } catch { publicar({estado:'indisponivel'}); }
    finally { ocupado=false; }
  }
  return {carregar,alterar,fechar:()=>{aberto=false;repo.fechar();}};
}
