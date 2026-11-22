/* Na web: o aviso de instalar no alto do Hoje (as regras em regras/instalar.ts). Lê o aparelho (navegador, tela inicial, a marca
   do ícone novo) e guarda o "Agora não" neste aparelho. No celular (app das lojas) não existe. */
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { casoDeInstalar, MARCA_DO_ICONE, plataformaDe, type CasoDeInstalar, type Plataforma } from './regras/instalar';

/* localStorage: este ícone já abriu pela marca do ícone novo. No iPhone, cada ícone da Tela de Início tem o próprio guardado,
   então o antigo nunca fica com a marca; e o ícone novo continua novo quando abre por uma notificação (que abre sem a marca) */
const CHAVE_ICONE = 'homya-icone-novo';
const CHAVE_DISPENSA = 'homya-instalar-dispensa'; // localStorage: { caso: quando }

type Pedido = { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };
let pedido: Pedido | null = null; // o "Instalar app" do Chrome, guardado quando ele oferece
let instalouAgora = false;
const ouvintes = new Set<() => void>();
/* sobe a cada mudança: a tela lê o aviso por ela (o React Compiler guarda o que a função leu enquanto os argumentos não mudam) */
let versao = 0;
const avisar = () => {
  versao++;
  ouvintes.forEach(f => f());
};
const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => void ouvintes.delete(f);
};
const lerVersao = () => versao;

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
      localStorage.setItem(CHAVE_ICONE, '1');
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
    /* sessionStorage: a marca de antes desta correção, que só valia para a abertura */
    iconeNovo: ler<number>(globalThis.localStorage, CHAVE_ICONE, 0) === 1 || ler<number>(globalThis.sessionStorage, CHAVE_ICONE, 0) === 1,
  };
}

type Dispensado = Partial<Record<'icone-antigo' | 'instalar', number>>;

/* o aviso como está agora; `_v` (a versão) faz a tela ler de novo depois do X, do Chrome ou da instalação */
function fotoDoInstalar(_v: number) {
  const ap = lerAparelho();
  const dispensado = ler<Dispensado>(globalThis.localStorage, CHAVE_DISPENSA, {});
  const caso = instalouAgora ? null : casoDeInstalar({ web: Platform.OS === 'web', ...ap, dispensado, agora: Date.now() });
  return { caso, plataforma: ap.plataforma, podeNoToque: !!pedido, dispensado };
}

/* "Agora não": guarda a data neste aparelho e o aviso some na hora */
function dispensar(caso: CasoDeInstalar, dispensado: Dispensado) {
  if (!caso) return;
  try {
    localStorage.setItem(CHAVE_DISPENSA, JSON.stringify({ ...dispensado, [caso]: Date.now() }));
  } catch {}
  avisar();
}

async function instalarNoToque() {
  if (!pedido) return false;
  const p = pedido;
  await p.prompt();
  const { outcome } = await p.userChoice;
  pedido = null;
  if (outcome === 'accepted') instalouAgora = true;
  avisar();
  return true;
}

export function useInstalar(): {
  caso: CasoDeInstalar;
  plataforma: Plataforma;
  /* o Chrome deixa instalar num toque */
  podeNoToque: boolean;
  instalarNoToque: () => Promise<boolean>;
  agoraNao: () => void;
} {
  const v = useSyncExternalStore(assinar, lerVersao, lerVersao);
  const { caso, plataforma, podeNoToque, dispensado } = fotoDoInstalar(v);
  return { caso, plataforma, podeNoToque, instalarNoToque, agoraNao: () => dispensar(caso, dispensado) };
}
