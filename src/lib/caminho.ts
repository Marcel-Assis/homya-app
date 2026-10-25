/* O caminho que a pessoa fez entre as páginas, sem tela: o menu de baixo guarda o histórico (backBehavior="history" nas abas),
   e a Tela usa isto para abrir a página no alto quando a pessoa chega e guardar a rolagem quando ela volta, e para o voltar
   dizer de onde ela veio. */
export type Caminho = { history?: { type: string; key: string }[] };
/* as chaves das rotas no caminho, a mais nova no fim */
export const chavesDo = (st: Caminho | undefined) => (st?.history ?? []).filter(h => h.type === 'route').map(h => h.key);
/* chegou voltando? O voltar tira a página de cima do caminho; abrir uma página (mesmo uma que já estava nele) o mantém ou aumenta */
export const chegouVoltando = (antes: string[], agora: string[]) => agora.length < antes.length && agora.every((k, i) => antes[i] === k);
/* o nome do voltar: a página de antes no caminho, senão o nome do endereço de voltar (a página abriu direto) */
export const nomeDoVoltar = (caminho: string[], nomes: Map<string, string>, padrao: string) =>
  (caminho.length > 1 ? nomes.get(caminho[caminho.length - 2]) : undefined) ?? padrao;
