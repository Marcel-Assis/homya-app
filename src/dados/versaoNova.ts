/* Versão nova publicada com o app já aberto (na web): cada página do app é um pedaço (o expo export separa as rotas) e o
   pedaço de uma página que a pessoa ainda não abriu tem o nome da versão de antes. Depois da publicação, ele já saiu do site,
   e a tela inteira sumia (sem menu e sem voltar; só fechando o app, Gus 02/11). Aqui o app reconhece esse erro e recarrega
   no endereço da tela, já na versão nova: tira do service worker a cópia guardada da página (public/sw.js), senão o recarregar
   abriria a cópia velha, que pede os mesmos pedaços que sumiram. */
import { Platform } from 'react-native';

/* as frases do navegador quando um pedaço do app não vem (Metro, Chrome, Safari, Firefox e o webpack de antes) */
const PEDACO = /Loading module .* failed|Loading chunk|ChunkLoadError|dynamically imported module|Importing a module script failed|error loading dynamically imported/i;

export const faltouPedaco = (e: unknown) => PEDACO.test(String((e as { message?: string })?.message ?? e ?? ''));

/* a mesma marca do index.html (public/index.html): no máximo um recarregar por minuto, para nunca ficar num laço */
const MARCA = 'homya-recarregou';
const UM_MINUTO = 60000;

export function podeRecarregarSozinho(agora = Date.now(), antes = lerMarca()) {
  return agora - antes >= UM_MINUTO;
}

function lerMarca() {
  try {
    return Number(globalThis.localStorage?.getItem(MARCA)) || 0;
  } catch {
    return 0;
  }
}

/* o endereço da tela que quebrou: lido na hora do erro, porque logo depois o roteador troca o endereço pelo do Hoje */
export const enderecoAgora = () => (typeof location === 'undefined' ? '/' : location.pathname + location.search);

/* recarrega na versão nova, no endereço da tela que a pessoa abriu. `sozinho`: respeita o minuto (o toque em "Atualizar" recarrega sempre) */
export async function recarregarNaVersaoNova(alvo: string, sozinho = true) {
  if (Platform.OS !== 'web' || typeof location === 'undefined') return false;
  if (sozinho && !podeRecarregarSozinho()) return false;
  try {
    globalThis.localStorage?.setItem(MARCA, String(Date.now()));
  } catch {}
  try {
    if (typeof caches !== 'undefined') {
      const ks = await caches.keys();
      await Promise.all(ks.map(k => caches.open(k).then(c => c.delete('/'))));
    }
  } catch {}
  if (alvo === enderecoAgora()) location.reload();
  else location.replace(alvo);
  return true;
}
