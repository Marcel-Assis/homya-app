/* Onde a Mya flutuante fica nas 5 abas (Gus 12/12/2026, DEC-M-098): a pessoa arrasta a Mya pela tela e, ao soltar, ela gruda no
   canto (esquerdo ou direito) mais perto, na altura em que foi solta. Antes de arrastar, ela fica em cima à direita (Gus 10:36Z).
   O lugar vale para as 5 abas e fica guardado no aparelho. A altura é guardada como fração da faixa livre (0 = o alto, logo abaixo
   do sino; 1 = o pé, logo acima do +), para valer em qualquer tamanho de tela. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type LadoDaMya = 'dir' | 'esq';
export type LugarDaMya = { lado: LadoDaMya; alto: number };
export const LUGAR_PADRAO_DA_MYA: LugarDaMya = { lado: 'dir', alto: 0 };
/* a distância da Mya até a borda da tela */
export const MARGEM_DA_MYA = 16;
const CHAVE = 'homya.mya.lugar';

const limitar = (n: number) => Math.min(1, Math.max(0, n));

/* lê o que foi guardado; qualquer coisa fora do formato volta ao lugar padrão */
export function lugarGuardado(txt: string | null): LugarDaMya | null {
  if (!txt) return null;
  try {
    const v = JSON.parse(txt) as Partial<LugarDaMya>;
    if ((v.lado !== 'dir' && v.lado !== 'esq') || typeof v.alto !== 'number' || !Number.isFinite(v.alto)) return null;
    return { lado: v.lado, alto: limitar(v.alto) };
  } catch {
    return null;
  }
}

/* a faixa de cima a baixo onde o alto da Mya pode ficar: abaixo da linha do sino e acima do + */
export type FaixaDaMya = { min: number; max: number };
export function faixaDaMya(alturaDaTela: number, topo: number, pe: number, tamanho: number): FaixaDaMya {
  const min = topo;
  const max = Math.max(min, alturaDaTela - pe - tamanho);
  return { min, max };
}

/* onde a Mya está, em px, para um lugar guardado */
export function posicaoDaMya(l: LugarDaMya, largura: number, faixa: FaixaDaMya, tamanho: number) {
  return {
    x: l.lado === 'esq' ? MARGEM_DA_MYA : largura - MARGEM_DA_MYA - tamanho,
    y: faixa.min + limitar(l.alto) * (faixa.max - faixa.min),
  };
}

/* ao soltar: o lado pelo meio da Mya e a altura dentro da faixa */
export function lugarAoSoltar(x: number, y: number, largura: number, faixa: FaixaDaMya, tamanho: number): LugarDaMya {
  'worklet';
  const lado: LadoDaMya = x + tamanho / 2 < largura / 2 ? 'esq' : 'dir';
  const vao = faixa.max - faixa.min;
  const alto = vao > 0 ? Math.min(1, Math.max(0, (y - faixa.min) / vao)) : 0;
  return { lado, alto };
}

let atual: LugarDaMya = LUGAR_PADRAO_DA_MYA;
let lido = false;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());

function lerUmaVez() {
  if (lido) return;
  lido = true;
  AsyncStorage.getItem(CHAVE)
    .then(txt => {
      const l = lugarGuardado(txt);
      if (l) {
        atual = l;
        avisar();
      }
    })
    .catch(() => {});
}

export function guardarLugarDaMya(l: LugarDaMya) {
  atual = { lado: l.lado, alto: limitar(l.alto) };
  avisar();
  AsyncStorage.setItem(CHAVE, JSON.stringify(atual)).catch(() => {});
}

const inscrever = (f: () => void) => {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
};
const ler = () => atual;

export function useLugarDaMya(): LugarDaMya {
  lerUmaVez();
  return useSyncExternalStore(inscrever, ler, ler);
}
