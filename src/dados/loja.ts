/* A compra dentro do app (RevenueCat, sobre o StoreKit e o Play Billing). Liga só no celular e com a chave pública da loja no
   .env; sem ela (web, Expo Go, testes), a tela dos planos continua anotando o interesse. A compra é da conta da pessoa: o
   RevenueCat recebe o id do cadastro, e o plano vale no site e no outro celular. */
import { Linking, Platform } from 'react-native';

import type { PacoteLoja } from './regras/loja';

type SDK = typeof import('react-native-purchases').default;
export type Pacote = import('react-native-purchases').PurchasesPackage;

const CHAVE = Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_REVENUECAT_IOS : Platform.OS === 'android' ? process.env.EXPO_PUBLIC_REVENUECAT_ANDROID : '';
let sdk: SDK | null = null;
let ligado = false;
let quem: string | null = null;

function carregar(): SDK | null {
  if (!CHAVE) return null;
  if (!sdk) {
    try {
      sdk = require('react-native-purchases').default as SDK;
    } catch {
      return null;
    }
  }
  return sdk;
}

export const lojaDisponivel = () => !!CHAVE && Platform.OS !== 'web';

/* entrar e sair do cadastro: o RevenueCat acompanha a mesma pessoa */
export async function lojaEntrar(uid: string | null) {
  const P = carregar();
  if (!P || uid === quem) return;
  try {
    if (!ligado && uid) {
      P.configure({ apiKey: CHAVE as string, appUserID: uid });
      ligado = true;
    } else if (ligado && uid) await P.logIn(uid);
    else if (ligado && !uid) await P.logOut();
    quem = uid;
  } catch {
    /* sem a loja (sem internet, conta da loja fora): a tela mostra o erro na hora de comprar */
  }
}

/* os pacotes da oferta atual, com o preço da loja */
export async function lojaPacotes(): Promise<Pacote[]> {
  const P = carregar();
  if (!P || !ligado) return [];
  try {
    return (await P.getOfferings()).current?.availablePackages ?? [];
  } catch {
    return [];
  }
}

export type Resultado = { ok: true; ativos: Record<string, unknown>; assinaturas: string[] } | { ok: false; cancelou: boolean; erro?: string };

type Cliente = { entitlements: { active: Record<string, unknown> }; activeSubscriptions?: string[] };
/* os direitos ativos e as assinaturas ativas (os produtos): o Plus vale por qualquer um dos dois (nivelDaLoja) */
const doCliente = (c: Cliente) => ({ ativos: c.entitlements.active, assinaturas: c.activeSubscriptions ?? [] });

export async function lojaComprar(p: PacoteLoja): Promise<Resultado> {
  const P = carregar();
  if (!P || !ligado) return { ok: false, cancelou: false, erro: 'A loja não respondeu. Confira a internet e tente de novo.' };
  try {
    const r = await P.purchasePackage(p as Pacote);
    return { ok: true, ...doCliente(r.customerInfo) };
  } catch (e) {
    const x = e as { userCancelled?: boolean | null; message?: string };
    return x.userCancelled ? { ok: false, cancelou: true } : { ok: false, cancelou: false, erro: 'A compra não foi concluída. Nada foi cobrado; tente de novo.' };
  }
}

/* "Restaurar compras" (a Apple pede): traz de volta a assinatura feita com a mesma conta da loja */
export async function lojaRestaurar(): Promise<Resultado> {
  const P = carregar();
  if (!P || !ligado) return { ok: false, cancelou: false, erro: 'A loja não respondeu. Confira a internet e tente de novo.' };
  try {
    return { ok: true, ...doCliente(await P.restorePurchases()) };
  } catch {
    return { ok: false, cancelou: false, erro: 'Não deu para falar com a loja. Tente de novo em instantes.' };
  }
}

/* cancelar ou trocar: a página de assinaturas da loja */
export async function lojaGerenciar() {
  const P = carregar();
  const loja = Platform.OS === 'ios' ? 'https://apps.apple.com/account/subscriptions' : 'https://play.google.com/store/account/subscriptions';
  try {
    const url = P && ligado ? (await P.getCustomerInfo()).managementURL : null;
    await Linking.openURL(url || loja);
  } catch {
    await Linking.openURL(loja);
  }
}
