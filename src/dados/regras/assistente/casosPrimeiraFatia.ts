import { validarPedidoPrimeiraFatia, validarConsultaPrimeiraFatia, validarResultadoPrimeiraFatia,
  type PedidoPrimeiraFatia, type ResultadoConsultaPrimeiraFatia, type ResultadoMutacaoPrimeiraFatia } from './primeiraFatia';

type Consulta = Extract<PedidoPrimeiraFatia, { tipo: 'consultar' }>;
type Comando = Exclude<PedidoPrimeiraFatia, Consulta>;
type Rejeicao = { ok: false; motivo: 'formato' | 'versao' | 'recorte' | 'aprovacao' };
type Leitura = Extract<ResultadoConsultaPrimeiraFatia, { itens: unknown }>;
type ResultadoLeitura = Rejeicao | { ok: true; resultado: Leitura; recorte: string } |
  { ok: true; resultado: { estado: 'indisponivel' }; recorte: null };
type ResultadoEscrita = Rejeicao | { ok: true; resultado: ResultadoMutacaoPrimeiraFatia };

/**
 * Porta de persistência vinculada à sessão e ao ambiente pelo adaptador confiável.
 * Consultar produz envelope e recorte opaco. Executar resolve recorte/identidade no servidor,
 * revalida permissão e revisão e faz replay/escrita/histórico atomicamente.
 * Não implementar como chamadas CRUD independentes. Sem service_role no cliente.
 */
export interface PortaPrimeiraFatia {
  consultar(pedido: Consulta): Promise<unknown>;
  executar(pedido: Comando, recorte: string | null): Promise<unknown>;
}

function recorteValido(v: unknown): v is string {
  return typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
}
function respostaLeitura(v: unknown): v is { recorte: string; resposta: unknown } {
  return typeof v === 'object' && v !== null && 'recorte' in v && 'resposta' in v &&
    Object.keys(v).length === 2 && Object.prototype.hasOwnProperty.call(v,'recorte') &&
    Object.prototype.hasOwnProperty.call(v,'resposta') && recorteValido(v.recorte);
}
const indisponivel = (): ResultadoLeitura => ({ ok:true, resultado:{ estado:'indisponivel' }, recorte:null });

/**
 * Casos de uso internos, sem UI ou SDK. A decisão explícita vem do fluxo manual/revisão,
 * não do texto da IA. Essa barreira local não é autenticação nem autorização server-side.
 * Não expor ao modelo o identificador opaco do recorte, nem ligar a um banco até validar a porta.
 */
export function criarCasosPrimeiraFatia(porta: PortaPrimeiraFatia) {
  async function consultar(entrada: unknown): Promise<ResultadoLeitura> {
    const validado = validarPedidoPrimeiraFatia(entrada);
    if (!validado.ok) return validado;
    if (validado.pedido.tipo !== 'consultar') return { ok:false,motivo:'formato' };
    try {
      const bruto = await porta.consultar(validado.pedido);
      if (!respostaLeitura(bruto)) return indisponivel();
      const resultado = validarConsultaPrimeiraFatia(validado.pedido,bruto.resposta);
      if (resultado.estado === 'indisponivel') return indisponivel();
      return { ok:true,resultado,recorte:bruto.recorte };
    } catch { return indisponivel(); }
  }

  async function executar(entrada: unknown, aprovado: boolean, recorte: unknown = null): Promise<ResultadoEscrita> {
    const validado = validarPedidoPrimeiraFatia(entrada);
    if (!validado.ok) return validado;
    const { pedido } = validado;
    if (pedido.tipo === 'consultar') return { ok:false,motivo:'formato' };
    if (aprovado !== true) return { ok:false,motivo:'aprovacao' };
    let escopo: string | null = null;
    if (pedido.tipo !== 'criar') {
      if (!recorteValido(recorte)) return { ok:false,motivo:'recorte' };
      escopo = recorte;
    } else if (recorte !== null) return { ok:false,motivo:'recorte' };
    try {
      const bruto = await porta.executar(pedido,escopo);
      return { ok:true,resultado:validarResultadoPrimeiraFatia(pedido,bruto) };
    } catch {
      // A escrita pode ter chegado ao servidor. Preservar UUID e não tentar de novo automaticamente.
      return { ok:true,resultado:{ estado:'indeterminado',operacaoId:pedido.operacaoId } };
    }
  }
  return { consultar,executar };
}
