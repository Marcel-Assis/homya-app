/* Quanto a abertura leva na web, por etapa (ms desde que a página começou a abrir): vai uma vez por abertura no evento
   "abertura" do painel (usage_events), só com tempos e o código da versão, nunca com dados da pessoa.
   Serve para achar o que segura a tela no celular de verdade (no computador ela abre em menos de 1 s). */
import { Platform } from 'react-native';

import { medir } from './uso';

const web = Platform.OS === 'web' && typeof performance !== 'undefined' && typeof document !== 'undefined';
const marcas: Record<string, number | string> = {};
let enviada = false;

/* a primeira vez de cada etapa */
export function marcar(etapa: string) {
  if (!web || marcas[etapa] != null) return;
  marcas[etapa] = Math.round(performance.now());
}

/* o código da versão: o fim do nome do arquivo principal (muda a cada publicação) */
function versao() {
  const s = document.querySelector<HTMLScriptElement>('script[src*="/_expo/static/js/web/entry-"]');
  const m = s?.src.match(/-([0-9a-f]{8})[0-9a-f]*\.js$/);
  return m ? m[1] : null;
}

/* os dados do banco chegaram: manda o que foi medido até aqui */
export function enviarAbertura() {
  if (!web || enviada) return;
  enviada = true;
  marcar('dados');
  /* recarregou sozinho há pouco (a cópia velha da página, ver public/index.html) */
  let recarregou = false;
  try {
    recarregou = Date.now() - (Number(localStorage.getItem('homya-recarregou')) || 0) < 60000;
  } catch {}
  medir('abertura', { ...marcas, v: versao(), sw: !!navigator.serviceWorker?.controller, recarregou });
}
