import { concluirLab, inicialLab, iniciarLab, podeAbrirLab, type AutorizacaoLab, type EstadoLab } from '../core/acesso';

const ANTECEDENCIA_MS = 10_000;
type Timer = ReturnType<typeof setTimeout>;

/** Controla somente a concessão de interface. Não substitui autorização de recursos no servidor. */
export function criarPortaoLab(conta: string, consultar: () => Promise<AutorizacaoLab | null>, publicar: (estado: EstadoLab) => void, agora = Date.now) {
  let estado = inicialLab();
  let geracao = 0;
  let renovacao: Timer | undefined;
  let expiracao: Timer | undefined;
  function limparTimers() {
    if (renovacao !== undefined) clearTimeout(renovacao);
    if (expiracao !== undefined) clearTimeout(expiracao);
    renovacao = expiracao = undefined;
  }
  function suspender() {
    geracao++;
    limparTimers();
    estado = iniciarLab(estado, null);
    publicar(estado);
  }
  async function verificar(primeira: boolean) {
    const atual = ++geracao;
    const tentativa = iniciarLab(estado, conta);
    if (primeira) {
      estado = tentativa;
      publicar(estado);
    }
    let resposta: AutorizacaoLab | null = null;
    try { resposta = await consultar(); } catch { /* nega falha */ }
    if (atual !== geracao) return;
    const instante = agora();
    const resultado = concluirLab(tentativa, tentativa.tentativa, resposta, instante);
    if (!podeAbrirLab(resultado, conta, instante) || (!primeira && !podeAbrirLab(estado, conta, instante))) {
      suspender();
      return;
    }
    limparTimers();
    estado = resultado;
    const restante = estado.expiraEm - instante;
    expiracao = setTimeout(suspender, restante);
    if (restante > ANTECEDENCIA_MS) renovacao = setTimeout(() => { void verificar(false); }, restante - ANTECEDENCIA_MS);
    publicar(estado);
  }
  return {
    iniciar: () => { suspender(); if (conta) void verificar(true); },
    suspender,
  };
}
