import { validarTentativaH2, type DiarioH2, type TentativaH2 } from './diarioH2';
import type { criarConsultaRecibosH2 } from '../regras/assistente/recibosH2';
import type { criarCasosPrimeiraFatia } from '../regras/assistente/casosPrimeiraFatia';
import { validarPedidoPrimeiraFatia, type ItemPrimeiraFatia, type PedidoPrimeiraFatia } from '../regras/assistente/primeiraFatia';

type Casos = ReturnType<typeof criarCasosPrimeiraFatia>;
type ConsultaRecibos = ReturnType<typeof criarConsultaRecibosH2>;
type LeituraRecibos = Awaited<ReturnType<ConsultaRecibos>> | {estado:'desabilitado'|'ocupado'};
type Consulta = Extract<PedidoPrimeiraFatia,{tipo:'consultar'}>;
type Acao =
  | {tipo:'criar';titulo:string;dia:string;hora:string|null}
  | {tipo:'concluir'|'reabrir';ref:string;revisao:number;geracao:number}
  | {tipo:'reagendar';ref:string;revisao:number;geracao:number;dia:string;hora:string|null};
type EstadoLeitura = 'inicial'|'carregando'|'completo'|'limite'|'indisponivel';
type EstadoOperacao = 'nenhuma'|'confirmado'|'conflito'|'recusado'|'indeterminado'|'pendente'|'invalido'|'diario_indisponivel';
type Snapshot = Readonly<{
  geracao: number;
  leitura: EstadoLeitura;
  operacao: EstadoOperacao;
  itens: readonly Readonly<ItemPrimeiraFatia>[];
  ocupado: boolean;
  precisaRepetir: boolean;
}>;


/**
 * Estado de uma única instância ligada a uma sessão H2, sem React ou dados de demonstração.
 * Recorte e UUID ficam no controlador confiável; não expor para IA. Não conectar a
 * uma sessão real antes de persistir tentativas incertas de forma segregada.
 */
export function criarWorkspacePrimeiraFatia(casos:Casos, novoId:()=>string, diario:DiarioH2, consultaRecibos?:ConsultaRecibos) {
  let leitura:EstadoLeitura='inicial';
  let operacao:EstadoOperacao='nenhuma';
  let itens:readonly Readonly<ItemPrimeiraFatia>[]=[];
  let ocupado=false;
  let recorte:string|null=null;
  let periodo:Consulta|null=null;
  let tentativa:TentativaH2|null=null;
  let restaurado=false;
  let geracao=0;
  let encerrado=false;
  function limparRecorte(){geracao++;recorte=null;itens=Object.freeze([]);}
  function encerrar(){encerrado=true;limparRecorte();periodo=null;tentativa=null;restaurado=false;ocupado=false;leitura='indisponivel';operacao='nenhuma';}

  function snapshot():Snapshot {
    return Object.freeze({geracao,leitura,operacao,itens,ocupado,precisaRepetir:tentativa!==null});
  }
  async function atualizar():Promise<void> {
    if(encerrado)return;
    limparRecorte();
    leitura='carregando';
    if (!periodo) { leitura='indisponivel'; return; }
    const r=await casos.consultar(periodo);
    if(encerrado)return;
    if (!r.ok || r.resultado.estado==='indisponivel') { leitura='indisponivel'; return; }
    leitura=r.resultado.estado;
    itens=Object.freeze(r.resultado.itens.map(item=>Object.freeze({...item})));
    recorte=r.recorte;
  }
  async function restaurarDiario():Promise<boolean> {
    try {
      const bruto=await diario.ler();
      if(encerrado)return false;
      tentativa=bruto===null?null:validarTentativaH2(bruto);
      restaurado=true;
      if (tentativa) operacao='indeterminado';
      else if (operacao==='diario_indisponivel') operacao='nenhuma';
      return true;
    } catch { if(!encerrado){restaurado=false;operacao='diario_indisponivel';}return false; }
  }
  async function consultar(entrada:unknown):Promise<Snapshot> {
    if (encerrado||ocupado) return snapshot();
    const v=validarPedidoPrimeiraFatia(entrada);
    if (!v.ok || v.pedido.tipo!=='consultar') {
      leitura='indisponivel'; limparRecorte(); periodo=null;
      return snapshot();
    }
    ocupado=true;
    periodo=v.pedido;
    try { await restaurarDiario();await atualizar(); } finally { ocupado=false; }
    return snapshot();
  }
  async function enviar():Promise<void> {
    const t=tentativa;
    if (encerrado||!t) return;
    const r=await casos.executar(t.pedido,true,t.recorte);
    if(encerrado)return;
    if (!r.ok) { operacao='invalido'; return; }
    operacao=r.resultado.estado;
    if (operacao==='indeterminado'||operacao==='pendente') return;
    try {
      if (!await diario.finalizar(t.pedido.operacaoId)) {
        await restaurarDiario();
        return;
      }
      if(encerrado)return;
      tentativa=null;
    } catch {
      if(!encerrado) { operacao='diario_indisponivel'; }
      return;
    }
    // Não alterar projeção otimisticamente. Nova leitura após resposta terminal.
    if (periodo) await atualizar();
  }
  async function alterar(acao:Acao, aprovado:boolean):Promise<Snapshot> {
    if (encerrado || ocupado || tentativa || aprovado!==true) return snapshot();
    if (!restaurado) {operacao='diario_indisponivel';return snapshot();}
    if (acao.tipo!=='criar') {
      const alvo=itens.find(i=>i.ref===acao.ref && i.revisao===acao.revisao);
      if (acao.geracao!==geracao || !recorte || !alvo || alvo.tipo!=='tarefa' ||
          alvo.estado!==(acao.tipo==='reabrir'?'concluida':'aberta')) {
        operacao='conflito'; return snapshot();
      }
    }
    const {geracao: _geracao,...comando} = acao.tipo==='criar'?{...acao,geracao:undefined}:acao;
    const v=validarPedidoPrimeiraFatia({...comando,versao:1,operacaoId:novoId()});
    if (!v.ok || v.pedido.tipo==='consultar') { operacao='invalido'; return snapshot(); }
    const nova={pedido:v.pedido,recorte:v.pedido.tipo==='criar'?null:recorte};
    ocupado=true;
    try {
      if (await diario.reservar(nova)) {
        if(encerrado)return snapshot();
        tentativa=nova;
        await enviar();
      } else await restaurarDiario();
    } catch { if(!encerrado){restaurado=false;operacao='diario_indisponivel';} }
    finally { ocupado=false; }
    return snapshot();
  }
  async function repetir(aprovado:boolean):Promise<Snapshot> {
    if (encerrado || ocupado || aprovado!==true) return snapshot();
    ocupado=true;
    try { if (await restaurarDiario() && tentativa) await enviar(); } finally { ocupado=false; }
    return snapshot();
  }
  // A listagem histórica é independente da agenda e do diário. Nem mesmo um
  // recibo confirmado permite limpar uma tentativa pendente ou escrever.
  async function listarRecibos(entrada:unknown):Promise<LeituraRecibos> {
    if(encerrado)return {estado:'indisponivel'};
    if(!consultaRecibos)return {estado:'desabilitado'};
    if(ocupado)return {estado:'ocupado'};
    ocupado=true;
    try {
      const r=await consultaRecibos(entrada);
      return encerrado?{estado:'indisponivel'}:r;
    } catch {return {estado:'indisponivel'};}
    finally {ocupado=false;}
  }
  return {snapshot,consultar,alterar,repetir,encerrar,listarRecibos};
}
