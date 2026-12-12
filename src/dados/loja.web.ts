/* Na web não há loja (a assinatura é feita no celular e vale no site pelo login): esta versão não carrega o SDK do RevenueCat,
   que pesava cerca de 1 MB no que o navegador baixa ao abrir. Mesmas funções de loja.ts. */
import { Linking } from 'react-native';

import type { PacoteLoja } from './regras/loja';
import { FRASE_ASSINAR_NO_APP } from './regras/planos';

export type Pacote = import('react-native-purchases').PurchasesPackage;
export type Resultado = { ok: true; ativos: Record<string, unknown> } | { ok: false; cancelou: boolean; erro?: string };

const SEM_LOJA: Resultado = { ok: false, cancelou: false, erro: FRASE_ASSINAR_NO_APP };

export const lojaDisponivel = () => false;
export async function lojaEntrar(_uid: string | null) {}
export async function lojaPacotes(): Promise<Pacote[]> {
  return [];
}
export async function lojaComprar(_p: PacoteLoja): Promise<Resultado> {
  return SEM_LOJA;
}
export async function lojaRestaurar(): Promise<Resultado> {
  return SEM_LOJA;
}
export async function lojaGerenciar() {
  await Linking.openURL('https://apps.apple.com/account/subscriptions');
}
