/* Os atalhos do alto da Casa (as pílulas Compras, Tarefas, Faxina; Gus 01/11): cada pessoa escolhe quais aparecem e em que ordem,
   sem tela e sem rede (testado em __tests__/atalhos-casa.test.ts). Sem migração: a escolha mora na mesma tela "casa" de set_tela
   (user_state.orders.telas.casa, v110), com as chaves começando por "a_" para não se misturar com as linhas da Casa
   (notas, pontos…). O banco aceita até 30 chaves de [a-z0-9_], então a chave do atalho é curta. */
import { ordemNa, type ChaveDaCasa } from './linhasDaCasa';
import type { Tela } from './telas';

export type ChaveDoAtalho =
  | 'compras'
  | 'tarefas'
  | 'faxina'
  | 'notas'
  | 'mural'
  | 'filmes'
  | 'pontos'
  | 'liga'
  | 'quemfez'
  | 'atividade'
  | 'moradores'
  | 'mercado'
  | 'historico'
  | 'gastos';

/* [chave, nome, ligado por padrão], na ordem padrão. Tarefas, Faxina e Quem mora à vista (Gus 16/11: Compras virou aba do menu e
   saiu do padrão daqui); o resto a pessoa acrescenta */
export const ATALHOS_DA_CASA: [ChaveDoAtalho, string, boolean][] = [
  ['tarefas', 'Tarefas', true],
  ['faxina', 'Faxina', true],
  ['moradores', 'Quem mora', true],
  ['compras', 'Compras', false],
  ['notas', 'Anotações', false],
  ['mural', 'Mural', false],
  ['filmes', 'Para assistir', false],
  ['pontos', 'Pontos e prêmios', false],
  ['liga', 'Liga', false],
  ['quemfez', 'Quem fez o quê', false],
  ['atividade', 'Na casa', false],
  ['mercado', 'Mercado da casa', false],
  ['historico', 'Histórico de compras', false],
  ['gastos', 'Gastos', false],
];

export const PREFIXO_ATALHO = 'a_';
export const chaveNaTela = (k: ChaveDoAtalho) => `${PREFIXO_ATALHO}${k}`;
const padraoDe = (k: ChaveDoAtalho) => ATALHOS_DA_CASA.find(a => a[0] === k)?.[2] ?? false;

/* os que fazem sentido agora: Pontos só com o placar, Mural só com quem mora junto (as mesmas regras das linhas da Casa) */
export function atalhosQueExistem(o: { jogo: boolean; mural: boolean; liga?: boolean }): ChaveDoAtalho[] {
  const fora = new Set<ChaveDoAtalho>([...(o.jogo ? [] : (['pontos'] as const)), ...(o.liga ? [] : (['liga'] as const)), ...(o.mural ? [] : (['mural'] as const))]);
  return ATALHOS_DA_CASA.map(a => a[0]).filter(k => !fora.has(k));
}

export const atalhoLigado = (c: Tela, k: ChaveDoAtalho) => {
  const id = chaveNaTela(k);
  return c.on.includes(id) ? true : c.off.includes(id) ? false : padraoDe(k);
};

/* todos os que existem, na ordem da pessoa (o que ela não ordenou fica no fim, na ordem padrão) */
export function atalhosNaOrdem(c: Tela, existem: ChaveDoAtalho[]): ChaveDoAtalho[] {
  return ordemNa(c, existem.map(chaveNaTela)).map(id => id.slice(PREFIXO_ATALHO.length) as ChaveDoAtalho);
}

/* os que aparecem na Casa: ligados, na ordem da pessoa */
export const atalhosAVista = (c: Tela, existem: ChaveDoAtalho[]) => atalhosNaOrdem(c, existem).filter(k => atalhoLigado(c, k));

/* a ordem nova dos atalhos, sem perder a ordem das linhas da Casa que mora na mesma lista */
export function comOrdemDosAtalhos(c: Tela, ks: ChaveDoAtalho[], agora = Date.now()): Tela {
  const outras = c.order.filter(id => !id.startsWith(PREFIXO_ATALHO));
  return { ...c, order: [...outras, ...ks.map(chaveNaTela)].slice(0, 30), at: agora };
}

/* um atalho que é também uma linha da Casa (para o valor ao lado do nome sair do mesmo lugar) */
export const LINHA_DO_ATALHO: Partial<Record<ChaveDoAtalho, ChaveDaCasa>> = { notas: 'notas', mural: 'mural', filmes: 'filmes', pontos: 'pontos', quemfez: 'analises' };
