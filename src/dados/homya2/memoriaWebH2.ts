import { alterarMemoriaH2,cadernoVazioH2,validarCadernoMemoriaH2 } from '../regras/assistente/memoriaPessoalH2';
import { criarCadernoWebH2 } from './cadernoWebH2';
export function criarMemoriaWebH2(ambiente:'h2'|'local',titular:string){
  const base=criarCadernoWebH2(ambiente,titular,'memoria',validarCadernoMemoriaH2,cadernoVazioH2);
  return {
    async consultar(hoje:string){
      const c=await base.consultar();
      const n=alterarMemoriaH2(c,{acao:'limpar_expiradas'},hoje);
      if(n.revisao===c.revisao)return c;
      const r=await base.alterar(c.revisao,()=>n);
      if(r.estado!=='confirmado')throw Error('Memória mudou');
      return r.caderno;
    },
    alterar(esperada:number,comando:unknown,hoje:string){return base.alterar(esperada,c=>alterarMemoriaH2(c,comando,hoje));},
  };
}
