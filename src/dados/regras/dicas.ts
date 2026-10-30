/* As dicas de uma vez (DicaUmaVez) e o "O que mudou" de quem vem do site (homya.app), sem tela e sem rede (testado em
   __tests__/dicas.test.ts). O visto fica na conta, na mesma lista dos passos do Próximo passo (user_state.guide_done, pelo
   mark_guide_done), então vale nos dois apps e em todo aparelho. O banco só aceita chave de 1 a 20 letras minúsculas e no máximo
   40 por pessoa: use chaves curtas, como "dicacompras".
   Quem fez as boas-vindas no app novo ganha a chave "novato" e nunca vê o que é só de quem já usava o site ("veterano"). */
export const NOVATO = 'novato';
export const O_QUE_MUDOU = 'novoapp';
export const CHAVE_DICA = /^[a-z]{1,20}$/;

/* a quem a dica aparece: todos, ou só quem já usava o site antes do app novo */
export type ParaQuem = 'todos' | 'veterano';

export const ehVeterano = (guias: string[]) => !guias.includes(NOVATO);

/* a dica aparece quando a conta já foi lida do banco (sem isso, a lista vazia faria o novato ver tudo por um instante),
   a chave é válida, ainda não foi vista e a pessoa é de quem ela fala */
export function mostraDica(chave: string, guias: string[], doBanco: boolean, so: ParaQuem = 'todos') {
  if (!doBanco || !CHAVE_DICA.test(chave) || guias.includes(chave)) return false;
  return so === 'todos' || ehVeterano(guias);
}

/* o que mudou de lugar do site para o app novo: [o nome no site, onde ficou, a rota que leva até lá] */
export const MUDOU_DE_LUGAR: [string, string, string][] = [
  ['Tarefas', 'Na linha "Suas tarefas" do Hoje e no alto da Casa', '/tarefas'],
  ['Compras', 'Na Casa, em Lista de compras', '/compras'],
  ['Hábitos', 'No Eu, logo no alto', '/eu'],
  ['O campo Anotar', 'No botão +, sempre à vista', ''],
  ['Perfil, ajustes e ajuda', 'Na sua foto, no alto de toda tela', '/voce'],
];
