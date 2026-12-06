/* O último uso da IA que o servidor mandou, guardado no aparelho para o contador do campo das abas (regras em regras/usoIA.ts) */
import { useSyncExternalStore } from 'react';

import { gravar, ler } from '@/lib/guardado';
import { mesChave } from '@/lib/datas';
import type { UsoIA } from './chatH2';
import type { UsoGuardado } from './regras/usoIA';

const CHAVE = 'homya-uso-ia';
let atual: UsoGuardado | null = null;
let lido = false;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());

export function guardarUso(u: UsoIA & { teste?: boolean }) {
  atual = { mes: mesChave(), usados: u.usados, limite: u.limite, plus: u.plus, teste: !!u.teste };
  gravar(CHAVE, atual);
  avisar();
}

export function useUsoGuardado(): UsoGuardado | null {
  if (!lido) {
    lido = true;
    ler<UsoGuardado | null>(CHAVE, null).then(v => {
      if (v && !atual) {
        atual = v;
        avisar();
      }
    });
  }
  return useSyncExternalStore(
    f => (ouvintes.add(f), () => ouvintes.delete(f)),
    () => atual,
    () => atual,
  );
}
