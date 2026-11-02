/* A página de um item (/habito/[id], /conta/[id]…) é uma rota só no menu de baixo, que troca de item pelo endereço. Sem o
   getId do menu (ele dava uma chave nova à rota a cada item e o caminho guardava a chave que já tinha saído: o voltar do
   Android saía de todas as páginas de uma vez, Gus 02/11), o estado de uma página não pode passar para a outra: porItem
   monta a página de novo quando o item muda, como uma página nova. */
import { createElement, type ComponentType } from 'react';
import { useLocalSearchParams } from 'expo-router';

export const chaveDoItem = (params: Record<string, string | string[] | undefined>, nomes: string[]) =>
  nomes.map(n => [params[n]].flat().join(',')).join('/');

export function porItem(Pagina: ComponentType, ...nomes: string[]) {
  function PorItem() {
    const params = useLocalSearchParams();
    return createElement(Pagina, { key: chaveDoItem(params, nomes) });
  }
  PorItem.displayName = `porItem(${Pagina.displayName || Pagina.name || 'Pagina'})`;
  return PorItem;
}
