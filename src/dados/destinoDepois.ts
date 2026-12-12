/* Para onde ir quando as abas abrirem (Gus 12/12/2026, "O dinheiro do mês" nas boas-vindas): a 3ª tela das boas-vindas mora fora das
   abas (casas.tsx), e as abas só existem depois de a casa ser escolhida. O destino fica guardado aqui, em memória, e as abas o usam
   uma vez ao abrir (DestinoDepois). Nada vai para o aparelho: se o app fechar no meio, a pessoa cai no Hoje, como antes. */
let destino: string | null = null;

export const guardarDestino = (d: string | null) => {
  destino = d;
};

export function tomarDestino(): string | null {
  const d = destino;
  destino = null;
  return d;
}
