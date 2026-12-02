import { criarTransporteH2,type ConfiguracaoTransporteH2 } from './portaPrimeiraFatia';
import { criarDiarioWebOperacoesH2,type DiarioOperacoesH2 } from './diarioH2';
import { validarPedidoPrimeiraFatia,validarReciboMutacaoH2 } from '../regras/assistente/primeiraFatia';
import { dominioValidoH2,uuidDominioH2,validarRecorteDominioH2,validarTentativaDominioH2,revisaoEsperadaDominioH2,type DominioH2,type TentativaDominioH2 } from '../regras/assistente/dominiosH2';
export type DiarioDominioH2=DiarioOperacoesH2<TentativaDominioH2>;
export function criarDiarioWebDominioH2(ambiente:'h2'|'local',titularId:string,dominio:DominioH2):DiarioDominioH2{
  if(!dominioValidoH2(dominio))throw Error('Domínio inválido');
  return criarDiarioWebOperacoesH2(ambiente,titularId,`dominio-${dominio}`,v=>{
    const t=validarTentativaDominioH2(v);
    if(t.comando.dominio!==dominio)throw Error('Diário inválido');
    return t;
  },t=>t.operacaoId);
}
/** Uso exclusivo da composição manual; dados de hábitos não seguem para IA. */
export function criarPortaDominiosH2(config:ConfiguracaoTransporteH2,dominio:DominioH2){
  if(!dominioValidoH2(dominio))throw Error('Domínio inválido');
  const chamar=criarTransporteH2(config);
  return {
    consultar:async(periodo:unknown)=>{
      const q=validarPedidoPrimeiraFatia(periodo);
      if(!q.ok||q.pedido.tipo!=='consultar'||q.pedido.inicio<'1001-01-01'||q.pedido.fim>'9998-12-31')return {estado:'indisponivel'} as const;
      try{return validarRecorteDominioH2(dominio,periodo,await chamar('h2_consultar_dominio',{dominio,ini:q.pedido.inicio,fim:q.pedido.fim,zona:q.pedido.fuso}));}
      catch{return {estado:'indisponivel'} as const;}
    },
    confirmar:async(v:unknown)=>{
      const t=validarTentativaDominioH2(v),c=t.comando;
      if(c.dominio!==dominio)throw Error('Domínio inválido');
      return validarReciboMutacaoH2(t.operacaoId,revisaoEsperadaDominioH2(c),await chamar('h2_confirmar_dominio',{
        op:t.operacaoId,dominio,rec:c.recorte,referencia:c.ref,esperada:c.revisao,acao:c.acao,p:c.dados}));
    },
    consultarRecibo:(op:string)=>{
      if(!uuidDominioH2(op))throw Error('Operação inválida');
      return chamar('h2_consultar_recibo_dominio',{dominio,op});
    },
    consultarRegistros:(rec:string,referencia:string)=>{
      if(dominio!=='habitos'||!uuidDominioH2(rec)||!/^e[1-9][0-9]{0,8}$/.test(referencia))throw Error('Recorte inválido');
      return chamar('h2_consultar_registros_recorte',{rec,referencia});
    },
  };
}
