/* A assinatura pelas lojas, sem tela: a Apple e a Play cobram, o RevenueCat confirma e avisa o servidor, que grava o plano em
   user_plans (função revenuecat no casa-em-dia). No painel do RevenueCat, a oferta atual tem um pacote por plano e período,
   com estes nomes; o teste de 7 dias é a oferta de entrada do produto na loja. */
import type { Nivel } from './planos';

export type Periodo = 'mes' | 'ano';
export const PACOTE = (t: Exclude<Nivel, 'free'>, per: Periodo) => `${t}_${per}`;

/* só o que o app lê de um pacote do RevenueCat */
export type PacoteLoja = {
  identifier: string;
  product: {
    priceString: string;
    introPrice?: { price: number } | null;
    defaultOption?: { freePhase?: unknown | null } | null;
  };
};

export const pacoteDe = <P extends PacoteLoja>(pacotes: P[] | null | undefined, t: Exclude<Nivel, 'free'>, per: Periodo) =>
  (pacotes || []).find(p => p.identifier === PACOTE(t, per)) || null;

/* o pacote começa com dias grátis? (iPhone: oferta de entrada a R$ 0; Android: fase grátis na opção padrão) */
export const temTeste = (p: PacoteLoja | null) => !!p && (p.product.introPrice?.price === 0 || !!p.product.defaultOption?.freePhase);

/* o preço que a loja mostra (com o imposto e a moeda dela), senão o da tabela */
export const precoDaLoja = (p: PacoteLoja | null, tabela: string) => p?.product.priceString || tabela;

/* o plano que a loja liberou agora, pelos direitos ativos (entitlements "plus" e "max" no RevenueCat) */
export const nivelDaLoja = (ativos: Record<string, unknown> | null | undefined): Nivel =>
  ativos?.max ? 'max' : ativos?.plus ? 'plus' : 'free';
