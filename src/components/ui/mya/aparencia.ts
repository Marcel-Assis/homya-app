/* A aparência que a pessoa escolheu em Sua Mya (Pessoal › Aparência › Sua Mya), guardada neste aparelho como o resto da Aparência.
   Um guardado só para o app inteiro (useSyncExternalStore): trocar em Sua Mya muda na hora todas as Myas à vista. */
import { useSyncExternalStore } from 'react';

import { gravar, ler } from '@/lib/guardado';
import { aparenciaValida, MYA_PADRAO, type AparenciaMya } from './partes';

const CHAVE = 'homya-mya';
let atual: AparenciaMya = MYA_PADRAO;
let lido = false;
const ouvintes = new Set<() => void>();

function avisar() {
  for (const f of ouvintes) f();
}
function carregar() {
  if (lido) return;
  lido = true;
  ler<unknown>(CHAVE, null).then(v => {
    if (v) {
      atual = aparenciaValida(v);
      avisar();
    }
  });
}
function assinar(f: () => void) {
  carregar();
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
}

export function useAparenciaMya(): AparenciaMya {
  return useSyncExternalStore(assinar, () => atual, () => atual);
}

export function trocarAparenciaMya(a: AparenciaMya) {
  atual = aparenciaValida(a);
  gravar(CHAVE, atual);
  avisar();
}

/* A Mya acesa (com o brilho) é do Plus; no Grátis ela aparece apagada, sem o brilho (Gus 10/12/2026). Quem diz o plano é
   <BrilhoPeloPlano /> (components/eu/Plus.tsx), montado uma vez no layout das abas; sem ele (a entrada, os testes), ela fica acesa. */
let acesa = true;
const ouvintesDoBrilho = new Set<() => void>();
export function definirMyaAcesa(v: boolean) {
  if (v === acesa) return;
  acesa = v;
  for (const f of ouvintesDoBrilho) f();
}
export function useMyaAcesa(): boolean {
  return useSyncExternalStore(
    f => {
      ouvintesDoBrilho.add(f);
      return () => {
        ouvintesDoBrilho.delete(f);
      };
    },
    () => acesa,
    () => acesa,
  );
}
