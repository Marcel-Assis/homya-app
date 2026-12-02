import type { PortaRecibosH2 } from '../regras/assistente/recibosH2';
import type { PortaPrimeiraFatia } from '../regras/assistente/casosPrimeiraFatia';

export const ORIGEM_H2 = 'https://tfqhesvkpmleiligoekr.supabase.co';
const ORIGEM_LOCAL = 'http://127.0.0.1:55321';
export type SessaoH2 = Readonly<{ accessToken: string; titularId: string; sessaoId: string }>;
export type ConfiguracaoH2 = Readonly<{
  ambiente: 'h2' | 'local';
  origem: string;
  chavePublicavel: string;
}>;
export type ConfiguracaoTransporteH2 = ConfiguracaoH2 & Readonly<{
  // Deve consultar exclusivamente a sessão do cliente H2, nunca o cliente H1.
  identidade: Readonly<Pick<SessaoH2,'titularId' | 'sessaoId'>>;
  obterSessao: () => Promise<SessaoH2 | null>;
  transporte?: typeof fetch;
}>;
type Funcao = 'h2_consultar_primeira_fatia' | 'h2_executar_primeira_fatia' | 'h2_recibos_tarefas'
  | 'h2_consultar_organizacao' | 'h2_consultar_planejamento' | 'h2_consultar_series' | 'h2_consultar_ocorrencias' | 'h2_aprovar_ocorrencia' | 'h2_executar_ocorrencia' | 'h2_recibo_ocorrencia' | 'h2_encerrar_ocorrencia' | 'h2_confirmar_serie' | 'h2_recibo_serie' | 'h2_consultar_dominio' | 'h2_confirmar_dominio' | 'h2_consultar_recibo_dominio' | 'h2_consultar_registros_recorte';
class AcessoRecibosNegado extends Error {}

function sessaoValida(v: SessaoH2 | null): v is SessaoH2 {
  return !!v && typeof v.accessToken === 'string' && v.accessToken.length > 0 &&
    typeof v.titularId === 'string' && v.titularId.length > 0 &&
    typeof v.sessaoId === 'string' && v.sessaoId.length > 0;
}

/**
 * Adaptador candidato de transporte. Não inicializa Auth, não lê dados H1,
 * não está ligado a uma tela. A chamada não substitui autorização do banco.
 */
export function validarConfiguracaoH2(config:ConfiguracaoH2):void {
  const {ambiente,origem,chavePublicavel}=config;
  const esperado = ambiente === 'h2' ? ORIGEM_H2 : ambiente === 'local' ? ORIGEM_LOCAL : null;
  if (origem !== esperado || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(chavePublicavel)) {
    throw new Error('Configuração H2 inválida');
  }
}

export function criarTransporteH2(config: ConfiguracaoTransporteH2) {
  validarConfiguracaoH2(config);
  const {origem,chavePublicavel,obterSessao}=config;
  const transporte = config.transporte ?? fetch;
  const { titularId: titularEsperado,sessaoId: sessaoEsperada } = config.identidade;
  if (!titularEsperado || !sessaoEsperada) throw new Error('Identidade H2 inválida');

  async function chamar(nome: Funcao, corpo: object): Promise<unknown> {
    const sessao = await obterSessao();
    if (!sessaoValida(sessao) || sessao.titularId !== titularEsperado || sessao.sessaoId !== sessaoEsperada) throw new Error('Sessão H2 indisponível');
    // Capturar valores primitivos antes do await; não confiar na mutabilidade do objeto do provedor.
    const { accessToken,titularId,sessaoId } = sessao;
    const controlador = new AbortController();
    const prazo = setTimeout(() => controlador.abort(),12000);
    try {
      const resposta = await transporte(origem+'/rest/v1/rpc/'+nome,{
        method:'POST',
        headers:{ apikey:chavePublicavel,Authorization:'Bearer '+accessToken,'Content-Type':'application/json' },
        body:JSON.stringify(corpo),signal:controlador.signal,redirect:'error',cache:'no-store',
      });
      if (!resposta.ok) {
        if (nome==='h2_recibos_tarefas' && (resposta.status===401||resposta.status===403)) {
          const atual=await obterSessao();
          if(sessaoValida(atual)&&atual.titularId===titularId&&atual.sessaoId===sessaoId) throw new AcessoRecibosNegado();
        }
        throw new Error('Operação H2 indisponível');
      }
      const dados: unknown = await resposta.json();
      const atual = await obterSessao();
      if (!sessaoValida(atual) || atual.titularId !== titularId || atual.sessaoId !== sessaoId) {
        throw new Error('Sessão H2 mudou');
      }
      return dados;
    } catch (erro) {
      if (nome==='h2_recibos_tarefas' && erro instanceof AcessoRecibosNegado) throw erro;
      // Não propagar corpo de erro, token, URL ou dados do usuário. O Core trata escrita
      // ambígua como indeterminada; não realizar retry automático.
      throw new Error('Operação H2 indisponível');
    } finally {
      clearTimeout(prazo);
    }
  }

  return chamar;
}

export function criarPortaRpcPrimeiraFatia(config: ConfiguracaoTransporteH2): PortaPrimeiraFatia {
  const chamar=criarTransporteH2(config);
  return {
    consultar: pedido => chamar('h2_consultar_primeira_fatia',{ p:pedido }),
    executar: (pedido,recorte) => chamar('h2_executar_primeira_fatia',{ p:pedido,recorte }),
  };
}

/** Adaptador candidato separado; o Lab v1 não chama esta RPC. */
export function criarPortaRpcRecibosH2(config:ConfiguracaoTransporteH2):PortaRecibosH2 {
  const chamar=criarTransporteH2(config);
  return {consultar:async pedido=>{
    try {return {estado:'recebido',resposta:await chamar('h2_recibos_tarefas',{p:pedido})};}
    catch(erro) {
      if(erro instanceof AcessoRecibosNegado) { return {estado:'acesso_negado'}; }
      throw erro;
    }
  }};
}
