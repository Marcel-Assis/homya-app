/* Pedir a avaliação nas lojas (Gus, 01/11: "seria bom ter como recomendar pro usuario avaliar o app rapidamente"): a janela de
   estrelas do próprio iPhone ou Android (expo-store-review), sem sair do app, só num momento bom e com pouca frequência.
   O momento bom é logo depois de marcar uma tarefa como feita; antes, a pessoa precisa ter usado o Homya alguns dias e feito
   algumas tarefas, para avaliar o que conhece. As regras moram aqui (sem tela nem aparelho); quem guarda e pede é dados/avaliar.ts. */

/* dias desde a primeira abertura neste aparelho (homya-primeiro-uso, o mesmo dos anúncios) */
export const DIAS_ANTES_DE_PEDIR = 3;
/* tarefas marcadas como feitas neste aparelho desde o último pedido (ou desde o começo) */
export const FEITAS_ANTES_DE_PEDIR = 5;
/* entre um pedido e outro, e no máximo quantos num ano (a Apple também mostra no máximo 3 por ano) */
export const DIAS_ENTRE_PEDIDOS = 120;
export const PEDIDOS_POR_ANO = 3;
/* espera depois do toque: o círculo marca e o aviso "Feita" aparece antes da janela de estrelas */
export const ESPERA_DO_PEDIDO_MS = 2000;

export type EstadoDaAvaliacao = { feitas: number; pedidos: string[] };
export const ESTADO_INICIAL: EstadoDaAvaliacao = { feitas: 0, pedidos: [] };

export function podePedirAvaliacao(
  e: EstadoDaAvaliacao,
  o: { primeiroUso: string | null; agora: Date; web: boolean; dependente: boolean },
): boolean {
  if (o.web || o.dependente || !o.primeiroUso) return false;
  const dia = 864e5;
  const agora = o.agora.getTime();
  if ((agora - new Date(o.primeiroUso).getTime()) / dia < DIAS_ANTES_DE_PEDIR) return false;
  if (e.feitas < FEITAS_ANTES_DE_PEDIR) return false;
  const datas = e.pedidos.map(p => new Date(p).getTime()).filter(t => !Number.isNaN(t));
  if (datas.filter(t => agora - t < 365 * dia).length >= PEDIDOS_POR_ANO) return false;
  const ultimo = datas.length ? Math.max(...datas) : null;
  return ultimo == null || (agora - ultimo) / dia >= DIAS_ENTRE_PEDIDOS;
}

/* mais uma tarefa feita */
export function contarFeita(e: EstadoDaAvaliacao): EstadoDaAvaliacao {
  return { ...e, feitas: e.feitas + 1 };
}

/* pediu (ou a pessoa tocou em Avaliar o Homya): zera as feitas e guarda a data; só as do último ano ficam */
export function marcarPedido(e: EstadoDaAvaliacao, agora: Date): EstadoDaAvaliacao {
  const ano = agora.getTime() - 365 * 864e5;
  return { feitas: 0, pedidos: [...e.pedidos.filter(p => new Date(p).getTime() >= ano), agora.toISOString()] };
}

/* o endereço da loja que abre direto em escrever a avaliação (na App Store, o action=write-review) */
export function linkDeAvaliar(url: string | null, os: string): string | null {
  if (!url) return null;
  if (os !== 'ios') return url;
  return url + (url.includes('?') ? '&' : '?') + 'action=write-review';
}
