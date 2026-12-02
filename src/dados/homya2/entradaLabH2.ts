import { ORIGEM_H2,validarConfiguracaoH2,type ConfiguracaoH2 } from './portaPrimeiraFatia';
import { validarPedidoPrimeiraFatia } from '../regras/assistente/primeiraFatia';

export type EntradaLabH2 = Readonly<{
  habilitado:true;
  config:ConfiguracaoH2;
  inicio:string;
  fim:string;
  fuso:string;
}>;

const FUSO='America/Sao_Paulo';
function periodo(agora:Date) {
  const partes=new Intl.DateTimeFormat('en-CA',{timeZone:FUSO,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(agora);
  const valor=(tipo:string)=>partes.find(p=>p.type===tipo)?.value??'';
  const inicio=valor('year')+'-'+valor('month')+'-'+valor('day');
  // A aritmética é civil, em UTC artificial, não 30*24h no fuso da pessoa.
  const fim=new Date(Date.parse(inicio+'T00:00:00Z')+30*86400000).toISOString().slice(0,10);
  return {inicio,fim,fuso:FUSO};
}

/** Entrada de produção fechada por padrão. Sem origem/chave H1, sem fallback,
 * sem localStorage e sem aceitar configuração via query string. O servidor
 * e Cloudflare Access são as autoridades de acesso. */
export function resolverEntradaLabH2(entrada:{
  plataforma:string;
  origemPagina:string;
  ativacao:string|undefined;
  chavePublicavel:string|undefined;
  agora:Date;
}):EntradaLabH2|null {
  if(entrada.plataforma!=='web'||entrada.origemPagina!=='https://lab.homya.app'||entrada.ativacao!=='true'||!entrada.chavePublicavel)return null;
  const config:ConfiguracaoH2={ambiente:'h2',origem:ORIGEM_H2,chavePublicavel:entrada.chavePublicavel};
  try{
    validarConfiguracaoH2(config);
    const datas=periodo(entrada.agora);
    const pedido=validarPedidoPrimeiraFatia({versao:1,tipo:'consultar',...datas});
    if(!pedido.ok)return null;
    return {habilitado:true,config,...datas};
  }catch{return null;}
}
