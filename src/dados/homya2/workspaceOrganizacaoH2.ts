import { criarPortaGatewayH2 } from './portaGatewayH2';
import { prepararContextoConversacionalH2 } from '../regras/assistente/contextoConversacionalH2';
import { prepararMovimentoPlanejadoH2 } from '../regras/assistente/recortePlanejamentoH2';
import type { JanelaPlanejamentoH2 } from '../regras/assistente/planejamentoAdaptativoH2';
import { criarPortaRpcPrimeiraFatia } from './portaPrimeiraFatia';
import { criarCasosPrimeiraFatia } from '../regras/assistente/casosPrimeiraFatia';
import { criarDiarioWebH2,validarTentativaH2,type TentativaH2 } from './diarioH2';
import { criarCadernoWebH2 } from './cadernoWebH2';
import { alterarComprasH2,comprasVaziasH2,validarComprasH2 } from '../regras/assistente/comprasH2';
import { indicadoresVaziosH2,validarIndicadoresH2,registrarFeedbackH2 } from '../regras/assistente/indicadoresH2';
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
export function criarWorkspaceOrganizacaoH2(config:ConfiguracaoTransporteH2,novoId=()=>crypto.randomUUID(),iaHabilitada=false){
  const org=criarPortaOrganizacaoH2(config),{ambiente,identidade}=config;
  const gateway=iaHabilitada?criarPortaGatewayH2(config):null;
  const memoria=criarMemoriaWebH2(ambiente,identidade.titularId);
  const compras=criarCadernoWebH2(ambiente,identidade.titularId,'compras',validarComprasH2,comprasVaziasH2);
  const indicadores=criarCadernoWebH2(ambiente,identidade.titularId,'indicadores',validarIndicadoresH2,indicadoresVaziosH2);
  let feedback:{id:string;dia:string;dominio:VistaOrganizacaoH2}|null=null;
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
  function limpar(){feedback=null;invalidar();recorteD=null;recorteS=null;recorteO=null;recorteP=null;leitura={estado:'inicial'};geracao++;}
  function snapshot(){return {iaHabilitada:gateway!==null,vista,periodo:periodo?{...periodo}:null,leitura,ocupado,geracao,pendencia,operacao,feedback:feedback?{...feedback}:null,proposta:proposta?{geracao:proposta.geracao,vista:proposta.vista}:null};}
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
    if(encerrado||ocupado||pendencia!=='nenhuma'||g!==geracao||vista==='agenda'||vista==='series'||vista==='ocorrencias'||!periodo||!recorteD||recorteD.estado!=='completo')return {estado:'invalido'} as const;
    if(dados&&typeof dados==='object'){
      if('fuso' in dados&&dados.fuso!==periodo.fuso)return {estado:'invalido'} as const;
      if(acao==='registrar'&&(!('dia' in dados)||typeof dados.dia!=='string'||dados.dia<periodo.inicio||dados.dia>periodo.fim||dados.dia>civil(periodo.fuso)))return {estado:'invalido'} as const;
      if(vista==='habitos'&&acao==='criar'&&(!('primeira' in dados)||typeof dados.primeira!=='string'||dados.primeira<civil(periodo.fuso)))return {estado:'invalido'} as const;
    }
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
  async function concluir(acao:()=>Promise<{estado:string}>,oferecerFeedback=false){
    ocupado=true;proposta=null;
    try{
      const r=await acao();
      if(encerrado)return snapshot();
      operacao=r.estado;
      await carregar();
      if(!encerrado&&oferecerFeedback&&r.estado==='confirmado'&&periodo){
        try{feedback={id:novoId(),dia:civil(periodo.fuso),dominio:vista};}catch{/* Feedback não pode mudar resultado da execução. */}
      }
    }catch{if(!encerrado){operacao='indeterminado';await lerPendencia();}}
    finally{ocupado=false;}
    return snapshot();
  }
  async function confirmar(g:number){
    if(encerrado||ocupado||!proposta||proposta.geracao!==g||proposta.vista!==vista)return snapshot();
    return concluir(proposta.confirmar,true);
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
  async function consultarConsumoIA(){
    if(!gateway||encerrado)return null;
    const r=await gateway.consumo();
    return encerrado?null:r;
  }
  async function pedirSugestaoIA(selecionadas:readonly string[],titulos:boolean,consulta:string,pedido:string,g:number){
    const falha={estado:'indisponivel'} as const;
    if(!gateway||encerrado||ocupado||g!==geracao||vista!=='ocorrencias'||!periodo||pendencia!=='nenhuma'||leitura.estado!=='completo'||leitura.vista!=='ocorrencias')return falha;
    const r=prepararContextoConversacionalH2({inicio:periodo.inicio,fim:periodo.fim,fuso:periodo.fuso},leitura.itens,selecionadas,titulos,consulta);
    if(r.estado!=='preparado')return falha;
    ocupado=true;
    try{
      const resposta=await gateway.propor({acao:'propor',consulta,inicio:periodo.inicio,fim:periodo.fim,pedido,opcoes:r.contexto.opcoes});
      return encerrado||g!==geracao?falha:resposta;
    }finally{ocupado=false;}
  }
  async function consultarCompras(){
    if(!await sessaoMemoria())throw Error('Sessão indisponível');
    const c=await compras.consultar();
    if(!await sessaoMemoria())throw Error('Sessão indisponível');
    return c;
  }
  async function alterarCompras(esperada:number,comando:unknown,fuso:string){
    if(!await sessaoMemoria())throw Error('Sessão indisponível');
    const r=await compras.alterar(esperada,c=>alterarComprasH2(c,comando,civil(fuso)));
    if(!await sessaoMemoria())throw Error('Sessão indisponível');
    return r;
  }
  async function consultarIndicadores(){
    if(!await sessaoMemoria())throw Error('Sessão indisponível');
    const c=await indicadores.consultar();
    if(!await sessaoMemoria())throw Error('Sessão indisponível');
    return c;
  }
  async function responderFeedback(id:string,resultado:unknown,motivo:unknown){
    if(ocupado||!feedback||feedback.id!==id||!periodo)return {estado:'obsoleto'} as const;
    const f=feedback,dia=civil(periodo.fuso);
    if(f.dia!==dia||!await sessaoMemoria()||ocupado||feedback?.id!==id)return {estado:'obsoleto'} as const;
    ocupado=true;
    try{
      const c=await indicadores.consultar();
      if(encerrado||feedback?.id!==id)return {estado:'obsoleto'} as const;
      const n=registrarFeedbackH2(c,{...f,resultado,motivo},dia);
      if(n.revisao===c.revisao){feedback=null;return {estado:'limite'} as const;}
      const r=await indicadores.alterar(c.revisao,()=>n);
      if(!await sessaoMemoria())return {estado:'obsoleto'} as const;
      if(r.estado==='confirmado')feedback=null;
      return {estado:r.estado};
    }catch{return {estado:'indisponivel'} as const;}
    finally{ocupado=false;}
  }
  async function apagarIndicadores(esperada:number){
    if(!await sessaoMemoria())throw Error('Sessão indisponível');
    const r=await indicadores.alterar(esperada,c=>validarIndicadoresH2({versao:1,revisao:c.revisao+1,feedbacks:[]}));
    if(!await sessaoMemoria())throw Error('Sessão indisponível');
    return r;
  }
  function dispensarFeedback(id:string){if(feedback?.id===id)feedback=null;}
  function cancelar(){invalidar();geracao++;}
  function encerrar(){encerrado=true;limpar();periodo=null;series.encerrar();ocorrencias.encerrar();for(const d of dominios)mods[d].controle.encerrar();}
  return {snapshot,consultar,prepararDominio,prepararSerie,prepararOcorrencia,prepararPlanejamento,confirmar,recuperar,registros,consultarMemoria,alterarMemoria,consultarConsumoIA,pedirSugestaoIA,consultarCompras,alterarCompras,consultarIndicadores,responderFeedback,dispensarFeedback,apagarIndicadores,cancelar,encerrar};
}
