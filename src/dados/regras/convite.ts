/* O convite na hora certa (Marcel 01/01/2027, DEC-M-268): quem disse que mora com alguém e ainda está sozinho(a) na casa recebe a
   oferta de chamar a outra pessoa ao criar uma conta ou uma tarefa que se repete. No máximo 3 vezes por aparelho, com 7 dias entre
   elas. E quem estava sozinho(a) e passa a ter companhia recebe uma vez a oferta de ligar os avisos. */
export type OfertaDoConvite = { tipo: 'conta' | 'tarefa'; titulo: string };
export type JaOferecido = { n: number; em: number };
export const NUNCA_OFERECIDO: JaOferecido = { n: 0, em: 0 };
export const MAX_OFERTAS = 3;
export const ENTRE_OFERTAS_MS = 7 * 864e5;

export const podeOferecerDeNovo = (x: JaOferecido, agora: number) => x.n < MAX_OFERTAS && agora - x.em >= ENTRE_OFERTAS_MS;

export const casaEsperaAlguem = (membros: { user_id: string; role?: string | null }[], sozinho: boolean, eu: string | null) =>
  !sozinho && membros.length === 1 && membros[0].user_id === eu && membros[0].role !== 'dependent';

export function textoDaOferta(o: OfertaDoConvite): { titulo: string; texto: string } {
  const nome = o.titulo.trim();
  return o.tipo === 'conta'
    ? { titulo: 'Quem divide com você?', texto: `${nome} já está anotada. Chame quem mora com você: a conta aparece para todos, e a casa sabe quando alguém pagar.` }
    : { titulo: 'Vamos revezar?', texto: `“${nome}” já está criada. Chame quem mora com você, e o Homya avisa de quem é a vez.` };
}

/* estavaSo: o que este aparelho lembra da casa. Devolve se alguém chegou agora e o que lembrar daqui para a frente */
export const chegada = (estavaSo: boolean, temOutros: boolean) => ({ chegou: estavaSo && temOutros, lembrar: !temOutros });
