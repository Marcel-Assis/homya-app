/** Contrato local versionado. Adaptadores reais devem garantir CAS atômico,
 * inclusive entre processos/abas; uma leitura seguida de escrita não basta.
 * Não oferece criptografia, sincronização, autenticação ou persistência por si só.
 */
export type ChaveLocal = Readonly<{ dono: string; colecao: string; id: string }>;
export type RegistroLocal = Readonly<{ chave: ChaveLocal; esquema: number; revisao: number; removido: boolean; dados: string | null }>;
export type ResultadoCAS = 'gravado' | 'conflito' | 'indisponivel';
export type LeituraBruta = { estado: 'encontrado'; registro: RegistroLocal } | { estado: 'ausente' | 'indisponivel' };
export interface AdaptadorLocal {
  ler(chave: ChaveLocal): Promise<LeituraBruta>;
  compararEGravar(chave: ChaveLocal, esperada: number | null, registro: RegistroLocal): Promise<ResultadoCAS>;
}
export type CodecLocal<T> = Readonly<{ versao: number; validar: (valor: unknown) => T | null }>;
export type LeituraLocal<T> =
  | { estado: 'encontrado'; revisao: number; dados: T }
  | { estado: 'removido'; revisao: number }
  | { estado: 'ausente' | 'invalido' | 'incompativel' | 'indisponivel' | 'fechado' };
export type EscritaLocal = { estado: 'gravado'; revisao: number } | { estado: 'conflito' | 'invalido' | 'indisponivel' | 'fechado' };

const idValido = (v: unknown): v is string => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(v);
const versaoValida = (v: number) => Number.isSafeInteger(v) && v > 0;
const mesmaChave = (a: ChaveLocal, b: ChaveLocal) => a.dono === b.dono && a.colecao === b.colecao && a.id === b.id;
const LIMITE = 256 * 1024; // caracteres JSON; limites de bytes serão definidos no adaptador durável.

export function abrirRepositorioLocal<T>(adaptador: AdaptadorLocal, dono: string, colecao: string, codec: CodecLocal<T>) {
  let aberto = true;
  const chaveDe = (id: string): ChaveLocal | null => [dono, colecao, id].every(idValido) && versaoValida(codec.versao) ? { dono, colecao, id } : null;
  async function ler(id: string): Promise<LeituraLocal<T>> {
    if (!aberto) return { estado: 'fechado' };
    const chave = chaveDe(id);
    if (!chave) return { estado: 'invalido' };
    try {
      const r = await adaptador.ler(chave);
      if (!aberto) return { estado: 'fechado' };
      if (r.estado !== 'encontrado') return { estado: r.estado };
      const x = r.registro;
      if (!mesmaChave(x.chave, chave) || !versaoValida(x.revisao) || !versaoValida(x.esquema) || typeof x.removido !== 'boolean') return { estado: 'invalido' };
      if (x.esquema !== codec.versao) return { estado: 'incompativel' };
      if (x.removido) return x.dados === null ? { estado: 'removido', revisao: x.revisao } : { estado: 'invalido' };
      if (typeof x.dados !== 'string' || x.dados.length > LIMITE) return { estado: 'invalido' };
      try {
        const dados = codec.validar(JSON.parse(x.dados));
        return dados === null ? { estado: 'invalido' } : { estado: 'encontrado', revisao: x.revisao, dados };
      } catch { return { estado: 'invalido' }; }
    } catch { return { estado: 'indisponivel' }; }
  }
  async function escrever(id: string, esperada: number | null, valor: T | null, removido: boolean): Promise<EscritaLocal> {
    if (!aberto) return { estado: 'fechado' };
    const chave = chaveDe(id);
    if (!chave || (esperada !== null && (!versaoValida(esperada) || esperada >= Number.MAX_SAFE_INTEGER)) || (removido && esperada === null)) return { estado: 'invalido' };
    let dados: string | null = null;
    if (!removido) {
      try {
        const normalizado = codec.validar(valor);
        if (normalizado === null) return { estado: 'invalido' };
        dados = JSON.stringify(normalizado);
        if (typeof dados !== 'string' || dados.length > LIMITE || codec.validar(JSON.parse(dados)) === null) return { estado: 'invalido' };
      } catch { return { estado: 'invalido' }; }
    }
    // Uma versão desconhecida não pode ser sobrescrita, mesmo se o chamador adivinhar a revisão.
    const anterior = await ler(id);
    if (!aberto) return { estado: 'fechado' };
    if (anterior.estado === 'indisponivel') return { estado: 'indisponivel' };
    if (anterior.estado === 'incompativel' || anterior.estado === 'invalido' || anterior.estado === 'fechado') return { estado: 'invalido' };
    if (anterior.estado === 'removido' || (anterior.estado === 'encontrado' ? anterior.revisao !== esperada : esperada !== null)) return { estado: 'conflito' };
    const revisao = (esperada ?? 0) + 1;
    try {
      const estado = await adaptador.compararEGravar(chave, esperada, { chave, esquema: codec.versao, revisao, removido, dados });
      // Fechar bloqueia novas operações, mas não cancela um commit já entregue ao adaptador.
      if (!aberto) return { estado: 'fechado' };
      return estado === 'gravado' ? { estado, revisao } : { estado };
    } catch { return { estado: 'indisponivel' }; }
  }
  return {
    ler,
    salvar: (id: string, esperada: number | null, dados: T) => escrever(id, esperada, dados, false),
    remover: (id: string, esperada: number) => escrever(id, esperada, null, true),
    fechar: () => { aberto = false; },
  };
}
