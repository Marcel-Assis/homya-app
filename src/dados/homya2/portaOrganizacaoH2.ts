import { criarTransporteH2, type ConfiguracaoTransporteH2 } from './portaPrimeiraFatia';
import { validarPedidoPrimeiraFatia, validarReciboMutacaoH2 } from '../regras/assistente/primeiraFatia';
import { validarRecortePlanejamentoH2 } from '../regras/assistente/recortePlanejamentoH2';
import { validarOrganizacaoH2 } from '../regras/assistente/organizacaoH2';
import { validarAprovacaoOcorrenciaH2 } from './diarioOcorrenciasH2';
import { revisarSerieDetalhadaH2 } from '../regras/assistente/serieDetalhadaH2';
import type { PortaOcorrenciasH2 } from '../regras/assistente/controleOcorrenciasH2';

const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
function consulta(v:unknown){
  const p=validarPedidoPrimeiraFatia(v);
  if(!p.ok||p.pedido.tipo!=='consultar'||p.pedido.inicio<'1001-01-01'||p.pedido.fim>'9998-12-31')throw new Error('Consulta H2 inválida');
  return {ini:p.pedido.inicio,fim:p.pedido.fim,zona:p.pedido.fuso};
}
function id(v:unknown){if(!uuid(v)){throw new Error('Operação H2 inválida');} return v;}
/** Portas de uso exclusivo da composição confiável. Nunca entregar à IA.
 * O transporte compartilha origem fixa, sessão vinculada, timeout e erro opaco.
 * Métodos de escrita só devem ser chamados após revisão/gesto e diário.
 */
export function criarPortaOrganizacaoH2(config:ConfiguracaoTransporteH2){
  const chamar=criarTransporteH2(config);
  const ocorrencias:PortaOcorrenciasH2={
    aprovar:entrada=>{
      const a=validarAprovacaoOcorrenciaH2(entrada);
      return chamar('h2_aprovar_ocorrencia',{op:a.operacaoId,rec:a.recorte,referencia:a.ref,esperada:a.revisao,comando:a.acao,dia_destino:a.destino});
    },
    executar:op=>chamar('h2_executar_ocorrencia',{op:id(op)}),
    consultarRecibo:op=>chamar('h2_recibo_ocorrencia',{op:id(op)}),
    encerrarTentativa:op=>chamar('h2_encerrar_ocorrencia',{op:id(op)}),
  };
  return {
    consultarOrganizacao:async(entrada:unknown)=>{
      try{return validarOrganizacaoH2(entrada,await chamar('h2_consultar_organizacao',consulta(entrada)));}
      catch{return {estado:'indisponivel'} as const;}
    },
    consultarPlanejamento:async(entrada:unknown)=>{
      try{return validarRecortePlanejamentoH2(entrada,await chamar('h2_consultar_planejamento',consulta(entrada)));}
      catch{return {estado:'indisponivel'} as const;}
    },
    consultarSeries:(entrada:unknown)=>chamar('h2_consultar_series',consulta(entrada)),
    consultarOcorrencias:(entrada:unknown)=>chamar('h2_consultar_ocorrencias',consulta(entrada)),
    ocorrencias,
    consultarReciboSerie:(op:string)=>chamar('h2_recibo_serie',{op:id(op)}),
    // A data mínima vem da composição de confiança no fuso da série.
    // Ainda requer controlador durável para confirmar; não ligar à interface direto.
    confirmarSerie:async(entrada:unknown,hoje:unknown,operacaoId:string,recorte:string|null)=>{
      id(operacaoId);
      const r=revisarSerieDetalhadaH2(entrada,hoje);
      if(r.estado!=='revisar')throw new Error('Série H2 inválida');
      const a=r.rascunho,d=a.dados,regra=d.regra;
      if((a.tipo==='criar_serie'&&recorte!==null)||(a.tipo==='substituir_serie'&&!uuid(recorte)))throw new Error('Recorte H2 inválido');
      const resultado=await chamar('h2_confirmar_serie',{op:operacaoId,rec:recorte,
        referencia:a.tipo==='substituir_serie'?a.ref:null,esperada:a.tipo==='substituir_serie'?a.revisao:null,
        corte:a.tipo==='substituir_serie'?a.aPartirDe:null,nome:d.titulo,inicio:d.primeira,limite:d.ate,horario:d.hora,zona:d.fuso,
        padrao:regra.tipo,passo:regra.tipo==='dias'?regra.intervalo:null,mascara:regra.tipo==='semanal'?regra.mascara:null,
        mensal:regra.tipo==='mensal'?regra.dia:null,duracao:d.duracaoMin,nivel:d.prioridade,aviso:d.avisoMin});
      return validarReciboMutacaoH2(operacaoId,0,resultado);
    },
  };
}
