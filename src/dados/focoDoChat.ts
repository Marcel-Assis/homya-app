/* O campo da Mya das abas abre o chat já pronto para escrever (Gus 10/12/2026: "tenho que clicar novamente").
   O toque no campo guarda o pedido de foco; o chat (pedir.tsx) pega o pedido ao abrir e põe o cursor no campo dele.
   No navegador do iPhone o teclado só sobe se o foco nasce no próprio toque: por isso, na web, o toque já põe o foco num
   campo invisível de passagem, e o chat troca o foco para o campo dele (trocar de um campo para outro mantém o teclado aberto).
   Se o chat não pegar o foco (falta o ok da IA, acabou o uso), o campo de passagem some sozinho e o teclado desce. */
import { Platform } from 'react-native';

const VALE_MS = 2500;
let pedidoEm = 0;
let passagem: HTMLInputElement | null = null;
let sumir: ReturnType<typeof setTimeout> | null = null;

export function soltarCampoDePassagem() {
  if (sumir) clearTimeout(sumir);
  sumir = null;
  if (!passagem) return;
  const p = passagem;
  passagem = null;
  if (typeof document !== 'undefined' && document.activeElement === p) p.blur();
  p.remove();
}

/** Chame no próprio toque, antes de navegar para o chat. */
export function pedirFocoNoChat(agora = Date.now()) {
  pedidoEm = agora;
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  soltarCampoDePassagem();
  const p = document.createElement('input');
  p.setAttribute('aria-hidden', 'true');
  p.tabIndex = -1;
  /* 16 px: com menos, o Safari dá zoom na tela ao focar */
  p.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;pointer-events:none;';
  document.body.appendChild(p);
  p.focus();
  passagem = p;
  sumir = setTimeout(soltarCampoDePassagem, VALE_MS);
}

/** O chat pergunta se veio de um toque no campo, e o pedido vale uma vez só. */
export function tomarFocoDoChat(agora = Date.now()) {
  const vale = pedidoEm > 0 && agora - pedidoEm <= VALE_MS;
  pedidoEm = 0;
  return vale;
}

/* Ao abrir o chat (Gus 10/12/2026): a última conversa continua se a última mensagem foi há menos de 1 hora (a pessoa ainda está no
   assunto); depois disso, começa uma conversa nova, e a antiga fica em Conversas. */
export const CONTINUA_A_CONVERSA_MS = 60 * 60 * 1000;
export function continuaAConversa(ultimaEm: string | undefined, agora = Date.now()): boolean {
  if (!ultimaEm) return false;
  const t = Date.parse(ultimaEm);
  return Number.isFinite(t) && agora - t < CONTINUA_A_CONVERSA_MS;
}

/* O microfone do campo da Mya no alto das abas (Gus 13/12/2026, DEC-M-171): abre o chat já ouvindo. Como o foco, o pedido vale uma
   vez só e por pouco tempo; se o aparelho não transcrever a fala (ou faltar o ok da IA), o chat só põe o cursor no campo. */
let falaPedidaEm = 0;
/** Chame no toque do microfone, antes de navegar para o chat. */
export function pedirFalaNoChat(agora = Date.now()) {
  falaPedidaEm = agora;
}
/** O chat pergunta se veio do microfone de uma aba. */
export function tomarFalaDoChat(agora = Date.now()) {
  const vale = falaPedidaEm > 0 && agora - falaPedidaEm <= VALE_MS;
  falaPedidaEm = 0;
  return vale;
}
