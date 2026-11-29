/** Fronteira de telemetria do protótipo: não envia eventos de navegação ou erros
 * enquanto a rota Lab está ativa. Não é autorização de servidor.
 */
let rotaLabAtiva = false;
export const rotaDoLab = (rota: string) => /^\/*lab(?:\/|$)/.test(rota);
export function definirRotaDaTelemetria(rota: string) {
  rotaLabAtiva = rotaDoLab(rota);
}
export const telemetriaLabBloqueada = () => rotaLabAtiva;
