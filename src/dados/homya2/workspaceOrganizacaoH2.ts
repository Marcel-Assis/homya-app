import { prepararMovimentoPlanejadoH2 } from '../regras/assistente/recortePlanejamentoH2';
import type { JanelaPlanejamentoH2 } from '../regras/assistente/planejamentoAdaptativoH2';
import { criarPortaRpcPrimeiraFatia } from './portaPrimeiraFatia';
import { criarCasosPrimeiraFatia } from '../regras/assistente/casosPrimeiraFatia';
import { criarDiarioWebH2,validarTentativaH2,type TentativaH2 } from './diarioH2';
import { criarMemoriaWebH2 } from './memoriaWebH2';
import { criarPortaOrganizacaoH2 } from './portaOrganizacaoH2';
import { criarPortaDominiosH2,criarDiarioWebDominioH2 } from './portaDominiosH2';
import { criarDiarioWebSeriesH2 } from './diarioSeriesH2';
import { criarDiarioWebOcorrenciasH2 } from './diarioOcorrenciasH2';
import { criarControleDominioH2 } from '../regras/assistente/controleDominioH2';
import { criarControleSeriesH2 } from '../regras/assistente/controleSeriesH2';
import { criarControleOcorrenciasH2 } from '../regras/assistente/controleOcorrenciasH2';
import { validarRecorteSeriesH2,type SerieVisivelH2 } from '../regras/assistente/recorteSeriesH2';
import { validarRecorteOcorrenciasH2,type OcorrenciaVisivelH2 } from '../regras/assistente/recorteOcorrenciasH2';
import { validarPedidoPrimeiraFatia } from '../regras/assistente/primeiraFatia';
import type { DominioH2,ItemDominioH2,RecorteDominioH2 } from '../regras/assistente/dominiosH2';
import type { ItemOrganizacaoH2 } from '../regras/assistente/organizacaoH2';
import type { ConfiguracaoTransporteH2 } from './portaPrimeiraFatia';
export type VistaOrganizacaoH2='agenda'|'series'|'ocorrencias'|DominioH2;
type Periodo={versao:1;tipo:'consultar';inicio:string;fim:string;fuso:string};
export type LeituraOrganizacaoH2=
 | {estado:'indisponivel'|'limite'|'inicial'|'carregando'}
 | {estado:'completo';vista:'agenda';itens:readonly ItemOrganizacaoH2[]}
 | {estado:'completo';vista:'series';itens:readonly SerieVisivelH2[]}
 | {estado:'completo';vista:'ocorrencias';itens:readonly OcorrenciaVisivelH2[]}
 | {estado:'completo';vista:DominioH2;itens:readonly ItemDominioH2[]};
type Proposta={geracao:number;vista:VistaOrganizacaoH2;confirmar:()=>Promise<{estado:string}>};
const dominios=['tarefas','compromissos','habitos','rotinas'] as const;
const civil=(fuso:string)=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:fuso,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>p.find(v=>v.type===k)?.value??'').join('-');};
/** Composição web manual, ligada a uma sessão. Nenhum transporte ou recorte
 * exposto ao consumidor; a UI recebe projeções e gerações efêmeras.
 * Não importar na composição de ferramentas da IA. */
export function criarWorkspaceOrganizacaoH2(config:ConfiguracaoTransporteH2,novoId=()=>crypto.randomUUID()){
  const org=criarPortaOrganizacaoH2(config),{ambiente,identidade}=config;
  const memoria=criarMemoriaWebH2(ambiente,identidade.titularId);
  const diarioP=criarDiarioWebH2(ambiente,identidade.titularId),casosP=criarCasosPrimeiraFatia(criarPortaRpcPrimeiraFatia(config));
  let recorteP:string|null=null;
  const criar=(d:DominioH2)=>{const porta=criarPortaDominiosH2(config,d),diario=criarDiarioWebDominioH2(ambiente,identidade.titularId,d);return {porta,diario,controle:criarControleDominioH2(d,porta,diario,novoId)};};
  const mods={tarefas:criar('tarefas'),compromissos:criar('compromissos'),habitos:criar('habitos'),rotinas:criar('rotinas')};
  const diarioS=criarDiarioWebSeriesH2(ambiente,identidade.titularId),diarioO=criarDiarioWebOcorrenciasH2(ambiente,identidade.titularId);
  const series=criarControleSeriesH2(org,diarioS,novoId),ocorrencias=criarControleOcorrenciasH2(org.ocorrencias,novoId,diarioO);
  let vista:VistaOrganizacaoH2='agenda',periodo:Periodo|null=null,leitura:LeituraOrganizacaoH2={estado:'inicial'},ocupado=false,encerrado=false,geracao=0,proposta:Proposta|null=null;
  let recorteD:RecorteDominioH2|null=null,recorteS:unknown=null,recorteO:ReturnType<typeof validarRecorteOcorrenciasH2>|null=null;
  let pendencia:'nenhuma'|'pendente'|'indisponivel'='nenhuma',operacao='nenhuma';
  function invalidar(){proposta=null;series.invalidar();ocorrencias.invalidar();for(const d of dominios)mods[d].controle.invalidar();}
  function limpar(){invalidar();recorteD=null;recorteS=null;recorteO=null;recorteP=null;leitura={estado:'inicial'};geracao++;}
  function snapshot(){return {vista,periodo:periodo?{...periodo}:null,leitura,ocupado,geracao,pendencia,operacao,proposta:proposta?{geracao:proposta.geracao,vista:proposta.vista}:null};}
  async function lerPendencia(){
    try{
      const d=vista==='agenda'?diarioP:vista==='series'?diarioS:vista==='ocorrencias'?diarioO:mods[vista].diario;
      const t=await d.ler();
      if(!encerrado)pendencia=t===null?'nenhuma':'pendente';
    }catch{if(!encerrado)pendencia='indisponivel';}
  }
  async function carregar(){
    limpar();
    if(!periodo||encerrado)return;
    leitura={estado:'carregando'};await lerPendencia();
    if(encerrado)return;
    try{
      if(vista==='agenda'){
        const r=await org.consultarPlanejamento(periodo);
        if(!encerrado){recorteP=r.estado==='completo'?r.recorte:null;leitura=r.estado==='completo'?{estado:'completo',vista,itens:Object.freeze(r.itens.map(i=>Object.freeze({...i})))}:{estado:r.estado};}
      }else if(vista==='series'){
        const bruto=await org.consultarSeries(periodo),r=validarRecorteSeriesH2(periodo,bruto);
        if(!encerrado){recorteS=r.estado==='completo'?bruto:null;leitura=r.estado==='completo'?{estado:'completo',vista,itens:Object.freeze(r.itens.map(i=>Object.freeze({...i,regra:Object.freeze({...i.regra})})))}:{estado:r.estado};}
      }else if(vista==='ocorrencias'){
        const r=validarRecorteOcorrenciasH2(periodo,await org.consultarOcorrencias(periodo));
        if(!encerrado){recorteO=r;leitura=r.estado==='completo'?{estado:'completo',vista,itens:r.itens}:{estado:r.estado};}
      }else{
        const r=await mods[vista].porta.consultar(periodo);
        if(!encerrado){recorteD=r;leitura=r.estado==='completo'?{estado:'completo',vista,itens:r.itens}:{estado:r.estado};}
      }
    }catch{if(!encerrado)leitura={estado:'indisponivel'};}
  }
  async function consultar(v:VistaOrganizacaoH2,p:unknown){
    if(ocupado||encerrado)return snapshot();
    const r=validarPedidoPrimeiraFatia(p);
    if(!r.ok||r.pedido.tipo!=='consultar'||!['agenda','series','ocorrencias',...dominios].includes(v)){limpar();leitura={estado:'indisponivel'};return snapshot();}
    vista=v;periodo=r.pedido;operacao='nenhuma';ocupado=true;
    try{await carregar();}finally{ocupado=false;}
    return snapshot();
  }
  function prepararDominio(acao:string,ref:string|null,revisao:number|null,dados:unknown,g:number){
    invalidar();
    if(encerrado||ocupado||pendencia!=='nenhuma'||g!==geracao||vista==='agenda'||vista==='series'||vista==='ocorrencias'||!recorteD||recorteD.estado!=='completo')return {estado:'invalido'} as const;
    const c=mods[vista].controle,r=c.revisar({dominio:vista,acao,ref,revisao,recorte:ref===null?null:recorteD.recorte,dados},recorteD);
    if(r.estado!=='revisar')return {estado:r.estado};
    proposta={geracao:++geracao,vista,confirmar:()=>c.confirmar(r.geracao)};
    return {estado:'revisar',geracao,acao, dados:r.comando.dados} as const;
  }
  function prepararSerie(entrada:unknown,g:number){
    invalidar();
    if(encerrado||ocupado||pendencia!=='nenhuma'||g!==geracao||vista!=='series'||!periodo||leitura.estado!=='completo')return {estado:'invalido'} as const;
    const r=series.revisar(entrada,civil(periodo.fuso),periodo,recorteS);
    if(r.estado!=='revisar')return {estado:r.estado};
    proposta={geracao:++geracao,vista,confirmar:()=>series.confirmar(r.geracao)};
    return {estado:'revisar',geracao,rascunho:r.rascunho} as const;
  }
  function prepararOcorrencia(entrada:unknown,g:number){
    invalidar();
    if(encerrado||ocupado||pendencia!=='nenhuma'||g!==geracao||vista!=='ocorrencias'||!periodo||!recorteO||recorteO.estado!=='completo')return {estado:'invalido'} as const;
    const r=ocorrencias.revisar(entrada,periodo,recorteO.resposta,recorteO.recorte);
    if(r.estado!=='revisar')return {estado:r.estado};
    proposta={geracao:++geracao,vista,confirmar:()=>ocorrencias.confirmar(r.geracao)};
    return {estado:'revisar',geracao,acao:r.acao,destino:r.destino} as const;
  }
  async function executarPlanejamento(t:TentativaH2){
    if(encerrado)return {estado:'obsoleto'};
    try{
      const r=await casosP.executar(t.pedido,true,t.recorte);
      if(encerrado)return {estado:'obsoleto'};
      if(!r.ok)return {estado:'indeterminado'};
      if(r.resultado.estado!=='indeterminado'&&r.resultado.estado!=='pendente'){
        if(!await diarioP.finalizar(t.pedido.operacaoId))return {estado:'diario_indisponivel'};
      }
      return {estado:r.resultado.estado};
    }catch{return {estado:'indeterminado'};}
  }
  function prepararPlanejamento(j:JanelaPlanejamentoH2,ref:string,g:number){
    invalidar();
    if(encerrado||ocupado||pendencia!=='nenhuma'||g!==geracao||vista!=='agenda'||!periodo||j.fuso!==periodo.fuso||j.dia<periodo.inicio||j.dia>periodo.fim||
      leitura.estado!=='completo'||leitura.vista!=='agenda'||!recorteP)return {estado:'invalido'} as const;
    const r=prepararMovimentoPlanejadoH2(j,leitura.itens,ref,novoId());
    if(r.estado!=='revisar')return r;
    const t=validarTentativaH2({pedido:r.pedido,recorte:recorteP});
    proposta={geracao:++geracao,vista,confirmar:async()=>{
      try{
        if(!await diarioP.reservar(t))return {estado:'ocupado'};
        return await executarPlanejamento(t);
      }catch{return {estado:'diario_indisponivel'};}
    }};
    return {estado:'revisar',geracao,titulo:r.titulo,anterior:r.anterior,nova:r.nova} as const;
  }
  async function concluir(acao:()=>Promise<{estado:string}>){
    ocupado=true;proposta=null;
    try{
      const r=await acao();
      if(encerrado)return snapshot();
      operacao=r.estado;
      await carregar();
    }catch{if(!encerrado){operacao='indeterminado';await lerPendencia();}}
    finally{ocupado=false;}
    return snapshot();
  }
  async function confirmar(g:number){
    if(encerrado||ocupado||!proposta||proposta.geracao!==g||proposta.vista!==vista)return snapshot();
    return concluir(proposta.confirmar);
  }
  async function recuperar(){
    if(encerrado||ocupado||pendencia!=='pendente')return snapshot();
    if(vista==='agenda')return concluir(async()=>{
      try{const bruto=await diarioP.ler();return bruto===null?{estado:'obsoleto'}:await executarPlanejamento(validarTentativaH2(bruto));}
      catch{return {estado:'diario_indisponivel'};}
    });
    const c=vista==='series'?series:vista==='ocorrencias'?ocorrencias:mods[vista].controle;
    invalidar();
    return concluir(()=>c.repetir());
  }
  async function registros(ref:string,g:number){
    if(encerrado||ocupado||vista!=='habitos'||g!==geracao||!recorteD||recorteD.estado!=='completo'||!recorteD.recorte||!recorteD.itens.some(i=>i.tipo==='habito'&&i.ref===ref))return null;
    ocupado=true;
    try{const r=await mods.habitos.porta.consultarRegistros(recorteD.recorte,ref);return encerrado?null:r;}
    catch{return null;}finally{ocupado=false;}
  }
  async function sessaoMemoria(){
    if(encerrado)return false;
    const s=await config.obterSessao();
    return !encerrado&&s!==null&&s.titularId===identidade.titularId&&s.sessaoId===identidade.sessaoId;
  }
  async function consultarMemoria(fuso:string){
    if(!await sessaoMemoria())throw Error('Sessão indisponível');
    const c=await memoria.consultar(civil(fuso));
    if(!await sessaoMemoria())throw Error('Sessão indisponível');
    return c;
  }
  async function alterarMemoria(esperada:number,comando:unknown,fuso:string){
    if(!await sessaoMemoria())throw Error('Sessão indisponível');
    const r=await memoria.alterar(esperada,comando,civil(fuso));
    if(!await sessaoMemoria())throw Error('Sessão indisponível');
    return r;
  }
  function cancelar(){invalidar();geracao++;}
  function encerrar(){encerrado=true;limpar();periodo=null;series.encerrar();ocorrencias.encerrar();for(const d of dominios)mods[d].controle.encerrar();}
  return {snapshot,consultar,prepararDominio,prepararSerie,prepararOcorrencia,prepararPlanejamento,confirmar,recuperar,registros,consultarMemoria,alterarMemoria,cancelar,encerrar};
}
