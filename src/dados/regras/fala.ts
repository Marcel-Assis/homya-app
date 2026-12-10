/* As regras da fala transcrita (src/dados/fala.ts): juntar os pedaços do que a pessoa fala e as mensagens de erro em linguagem simples */
export const LINGUA_DA_FALA = 'pt-BR';

/* junta o que já estava no campo com o pedaço novo, com um espaço só entre eles */
export function juntarFala(antes: string, novo: string): string {
  const a = antes.replace(/\s+$/, '');
  const b = novo.replace(/^\s+/, '');
  if (!a) return b;
  if (!b) return a;
  return `${a} ${b}`;
}

/* o erro do reconhecimento em linguagem simples; '' = não avisa (a pessoa parou ou não falou nada, o que não é erro) */
export function mensagemDoErroDaFala(codigo: string): string {
  switch (codigo) {
    case 'aborted':
    case 'no-speech':
    case 'speech-timeout':
      return '';
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Para falar com a Mya, permita o microfone nos ajustes do celular.';
    case 'network':
      return 'Sem internet para entender a fala agora. Tente de novo ou escreva.';
    case 'audio-capture':
      return 'Não deu para usar o microfone. Confira se outro app está usando.';
    case 'language-not-supported':
      return 'Este aparelho ainda não entende português pela fala. Escreva o pedido.';
    default:
      return 'Não deu para entender a fala. Tente de novo ou escreva.';
  }
}
