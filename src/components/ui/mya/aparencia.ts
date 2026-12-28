/* A aparência que a pessoa escolheu em Sua Mya (Pessoal › Aparência › Sua Mya), guardada neste aparelho como o resto da Aparência.
   Um guardado só para o app inteiro (useSyncExternalStore): trocar em Sua Mya muda na hora todas as Myas à vista. */
import { useSyncExternalStore } from 'react';

import { gravar } from '@/lib/guardado';
import { aparenciaValida, MYA_PADRAO, type AparenciaMya, type FalarMya } from './partes';
import type { HumorMya } from './pose';

const CHAVE = 'homya-mya';
let atual: AparenciaMya = MYA_PADRAO;
const ouvintes = new Set<() => void>();

function avisar() {
  for (const f of ouvintes) f();
}
/* a Mya é uma só desde o enxugamento (Gus 27/12/2026, DEC-M-249): a aparência guardada de antes não vale mais, e todos veem a Mya
   padrão. Nada é apagado do aparelho. */
function carregar() {
  /* nada a ler */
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

/* o jeito de falar escolhido em Sua Mya, para o chat mandar à IA junto com o pedido (lote 2, Gus 10/12/2026) */
export function jeitoDeFalarDaMya(): FalarMya {
  carregar();
  return atual.falar;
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

/* O humor do dia da Mya (a energia, DEC-M-172): quem diz é <EnergiaDaMya /> (components/eu/EnergiaDaMya.tsx), montado uma vez no layout
   das abas. Sem ele (a entrada, os testes), ela fica como sempre foi (null). Vale em toda Mya que está esperando e não está parada. */
let humor: HumorMya | null = null;
const ouvintesDoHumor = new Set<() => void>();
export function definirHumorMya(v: HumorMya | null) {
  if (v === humor) return;
  humor = v;
  for (const f of ouvintesDoHumor) f();
}
export function useHumorMya(): HumorMya | null {
  return useSyncExternalStore(
    f => {
      ouvintesDoHumor.add(f);
      return () => {
        ouvintesDoHumor.delete(f);
      };
    },
    () => humor,
    () => humor,
  );
}

/* o pulinho: cada coisa feita que dá energia faz toda Mya à vista dar o pulinho do Pronto (sem aviso por cima do "Desfazer") */
let pulos = 0;
const ouvintesDoPulo = new Set<() => void>();
export function pularMya() {
  pulos++;
  for (const f of ouvintesDoPulo) f();
}
export function usePulosMya(): number {
  return useSyncExternalStore(
    f => {
      ouvintesDoPulo.add(f);
      return () => {
        ouvintesDoPulo.delete(f);
      };
    },
    () => pulos,
    () => pulos,
  );
}
