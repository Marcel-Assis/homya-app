import type { criarCasosPrimeiraFatia } from '../regras/assistente/casosPrimeiraFatia';
import { validarPedidoPrimeiraFatia, type ItemPrimeiraFatia, type PedidoPrimeiraFatia } from '../regras/assistente/primeiraFatia';

type Casos = ReturnType<typeof criarCasosPrimeiraFatia>;
type Consulta = Extract<PedidoPrimeiraFatia,{tipo:'consultar'}>;
type Comando = Exclude<PedidoPrimeiraFatia,Consulta>;
type Acao =
  | {tipo:'criar';titulo:string;dia:string;hora:string|null}
  | {tipo:'concluir'|'reabrir';ref:string;revisao:number}
  | {tipo:'reagendar';ref:string;revisao:number;dia:string;hora:string|null};
type EstadoLeitura = 'inicial'|'carregando'|'completo'|'limite'|'indisponivel';
type EstadoOperacao = 'nenhuma'|'confirmado'|'conflito'|'recusado'|'indeterminado'|'pendente'|'invalido';
type Snapshot = Readonly<{
  leitura: EstadoLeitura;
  operacao: EstadoOperacao;
  itens: readonly Readonly<ItemPrimeiraFatia>[];
  ocupado: boolean;
  precisaRepetir: boolean;
}>;
type Tentativa = {pedido: Comando; recorte:string|null};

/**
 * Estado de uma única instância ligada a uma sessão H2, sem React ou dados de demonstração.
 * Recorte e UUID ficam no controlador confiável; não expor para IA. Não conectar a
 * uma sessão real antes de persistir tentativas incertas de forma segregada.
 */
export function criarWorkspacePrimeiraFatia(casos:Casos, novoId:()=>string) {
  let leitura:EstadoLeitura='inicial';
  let operacao:EstadoOperacao='nenhuma';
  let itens:readonly Readonly<ItemPrimeiraFatia>[]=[];
  let ocupado=false;
  let recorte:string|null=null;
  let periodo:Consulta|null=null;
  let tentativa:Tentativa|null=null;

  function snapshot():Snapshot {
    return {leitura,operacao,itens,ocupado,precisaRepetir:tentativa!==null};
  }
  async function atualizar():Promise<void> {
    recorte=null;
    itens=[];
    leitura='carregando';
    if (!periodo) { leitura='indisponivel'; return; }
    const r=await casos.consultar(periodo);
    if (!r.ok || r.resultado.estado==='indisponivel') { leitura='indisponivel'; return; }
    leitura=r.resultado.estado;
    itens=r.resultado.itens.map(item=>Object.freeze({...item}));
    recorte=r.recorte;
  }
  async function consultar(entrada:unknown):Promise<Snapshot> {
    if (ocupado) return snapshot();
    const v=validarPedidoPrimeiraFatia(entrada);
    if (!v.ok || v.pedido.tipo!=='consultar') {
      leitura='indisponivel'; itens=[]; recorte=null; periodo=null;
      return snapshot();
    }
    ocupado=true;
    periodo=v.pedido;
    try { await atualizar(); } finally { ocupado=false; }
    return snapshot();
  }
  async function enviar():Promise<void> {
    const t=tentativa;
    if (!t) return;
    const r=await casos.executar(t.pedido,true,t.recorte);
    if (!r.ok) { operacao='invalido'; tentativa=null; return; }
    operacao=r.resultado.estado;
    if (operacao==='indeterminado'||operacao==='pendente') return;
    tentativa=null;
    // Não alterar projeção otimisticamente. Nova leitura após resposta terminal.
    if (periodo) await atualizar();
  }
  async function alterar(acao:Acao, aprovado:boolean):Promise<Snapshot> {
    if (ocupado || tentativa || aprovado!==true) return snapshot();
    if (acao.tipo!=='criar') {
      const alvo=itens.find(i=>i.ref===acao.ref && i.revisao===acao.revisao);
      if (!recorte || !alvo || alvo.tipo!=='tarefa' ||
          alvo.estado!==(acao.tipo==='reabrir'?'concluida':'aberta')) {
        operacao='conflito'; return snapshot();
      }
    }
    const v=validarPedidoPrimeiraFatia({...acao,versao:1,operacaoId:novoId()});
    if (!v.ok || v.pedido.tipo==='consultar') { operacao='invalido'; return snapshot(); }
    tentativa={pedido:v.pedido,recorte:v.pedido.tipo==='criar'?null:recorte};
    ocupado=true;
    try { await enviar(); } finally { ocupado=false; }
    return snapshot();
  }
  async function repetir(aprovado:boolean):Promise<Snapshot> {
    if (ocupado || !tentativa || aprovado!==true) return snapshot();
    ocupado=true;
    try { await enviar(); } finally { ocupado=false; }
    return snapshot();
  }
  return {snapshot,consultar,alterar,repetir};
}
