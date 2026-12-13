/* As linhas da Casa que a pessoa liga e desliga (CASA_LINHAS e casaLinesAll do PWA), sem tela e sem rede (testado em
   __tests__/linhas-casa.test.ts). As chaves são as do PWA, para a escolha (user_state.orders.telas.casa) valer nos dois apps. */
import type { Tela } from './telas';

export type ChaveDaCasa = 'notas' | 'pets' | 'pontos' | 'mural' | 'filmes' | 'analises';
export const CHAVES_DA_CASA: ChaveDaCasa[] = ['notas', 'pets', 'pontos', 'mural', 'filmes', 'analises'];

/* Anotações, Pets (v229) e Filmes ficam sempre (sem dado, abrem no vazio que ensina); Pontos com o placar ligado; Mural com quem mora junto; Quem fez o quê depois da primeira tarefa feita */
export function chavesDaCasa(o: { jogo: boolean; mural: boolean; quem: boolean }) {
  const tem: Record<ChaveDaCasa, boolean> = { notas: true, pets: true, pontos: o.jogo, mural: o.mural, filmes: true, analises: o.quem };
  return CHAVES_DA_CASA.filter(k => tem[k]);
}
/* a ordem que a pessoa escolheu (no PWA, arrastando); o que ela não ordenou fica no fim, na ordem padrão */
export function ordemNa<K extends string>(c: Tela, ids: K[]) {
  const o = c.order.filter((k): k is K => (ids as string[]).includes(k));
  return [...o, ...ids.filter(k => !o.includes(k))];
}
