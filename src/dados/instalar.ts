/* Na web: o aviso de instalar no alto do Hoje (as regras em regras/instalar.ts). Lê o aparelho (navegador, tela inicial, a marca
   do ícone novo) e guarda o "Agora não" neste aparelho. No celular (app das lojas) não existe. */
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { casoDeInstalar, MARCA_DO_ICONE, plataformaDe, type CasoDeInstalar, type Plataforma } from './regras/instalar';

const CHAVE_ICONE = 'homya-icone-novo'; // sessionStorage: esta abertura veio do ícone novo
const CHAVE_DISPENSA = 'homya-instalar-dispensa'; // localStorage: { caso: quando }

type Pedido = { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
let pedido: Pedido | null = null; // o "Instalar app" do Chrome, guardado quando ele oferece
let instalouAgora = false;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());

function ler<T>(guarda: Storage | undefined, chave: string, padrao: T): T {
  try {
    const v = guarda?.getItem(chave);
    return v ? (JSON.parse(v) as T) : padrao;
  } catch {
    return padrao;
  }
}

/* chamada uma vez ao abrir (registrarPwa): guarda se a abertura veio do ícone novo e tira a marca do endereço; ouve o Chrome */
export function marcarAbertura() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get(MARCA_DO_ICONE) === 'novo') {
      sessionStorage.setItem(CHAVE_ICONE, '1');
      url.searchParams.delete(MARCA_DO_ICONE);
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    }
  } catch {}
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); // nada abre sozinho: o toque no aviso abre
    pedido = e as unknown as Pedido;
    avisar();
  });
  window.addEventListener('appinstalled', () => {
    instalouAgora = true;
    pedido = null;
    avisar();
  });
}

export function lerAparelho(): { plataforma: Plataforma; instalado: boolean; iconeNovo: boolean } {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return { plataforma: 'outro', instalado: false, iconeNovo: false };
  const nav = navigator as Navigator & { standalone?: boolean };
  return {
    plataforma: plataformaDe(nav.userAgent, nav.maxTouchPoints),
    instalado: nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true,
    iconeNovo: ler<number>(globalThis.sessionStorage, CHAVE_ICONE, 0) === 1,
  };
}

export function useInstalar(): {
  caso: CasoDeInstalar;
  plataforma: Plataforma;
  /* o Chrome deixa instalar num toque */
  podeNoToque: boolean;
  instalarNoToque: () => Promise<boolean>;
  agoraNao: () => void;
} {
  const [, setVez] = useState(0);
  useEffect(() => {
    const f = () => setVez(v => v + 1);
    ouvintes.add(f);
    return () => void ouvintes.delete(f);
  }, []);
  const ap = lerAparelho();
  const dispensado = ler<Partial<Record<'icone-antigo' | 'instalar', number>>>(globalThis.localStorage, CHAVE_DISPENSA, {});
  const caso = instalouAgora ? null : casoDeInstalar({ web: Platform.OS === 'web', ...ap, dispensado, agora: Date.now() });
  const agoraNao = useCallback(() => {
    if (!caso) return;
    try {
      localStorage.setItem(CHAVE_DISPENSA, JSON.stringify({ ...dispensado, [caso]: Date.now() }));
    } catch {}
    avisar();
  }, [caso, dispensado]);
  const instalarNoToque = useCallback(async () => {
    if (!pedido) return false;
    const p = pedido;
    await p.prompt();
    const { outcome } = await p.userChoice;
    pedido = null;
    if (outcome === 'accepted') instalouAgora = true;
    avisar();
    return true;
  }, []);
  return { caso, plataforma: ap.plataforma, podeNoToque: !!pedido, instalarNoToque, agoraNao };
}
