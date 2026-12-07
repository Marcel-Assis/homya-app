/* A assinatura pelas lojas, sem tela: a Apple e a Play cobram, o RevenueCat confirma e avisa o servidor, que grava o plano em
   user_plans (função revenuecat no casa-em-dia). Um plano pago só, o Homya Plus, de cada pessoa e em todas as casas dela
   (Gus, 25/10): no RevenueCat, o direito "plus" e a oferta atual com dois pacotes, os padrões dele ($rc_monthly e $rc_annual)
   ou os nossos (plus_mes e plus_ano); o teste de 7 dias é a oferta de entrada do produto na loja. */
import type { Nivel } from './planos';

export type Periodo = 'mes' | 'ano';
export const PACOTE = (per: Periodo) => `plus_${per}`;
/* o Plus Só Eu (Gus, 06/12/2026): pacotes do tipo Custom na oferta padrão (thread "Configurar os planos novos nas lojas") */
export const PACOTE_EU = (per: Periodo) => `eu_${per}`;
/* o pacote padrão que o RevenueCat cria para cada período */
export const PACOTE_RC: Record<Periodo, string> = { mes: '$rc_monthly', ano: '$rc_annual' };

/* só o que o app lê de um pacote do RevenueCat */
export type PacoteLoja = {
  identifier: string;
  product: {
    priceString: string;
    introPrice?: { price: number } | null;
    defaultOption?: { freePhase?: unknown | null } | null;
  };
};

export const pacoteDe = <P extends PacoteLoja>(pacotes: P[] | null | undefined, per: Periodo, tipo: 'plus' | 'eu' = 'plus') =>
  tipo === 'eu'
    ? (pacotes || []).find(p => p.identifier === PACOTE_EU(per)) || null
    : (pacotes || []).find(p => p.identifier === PACOTE(per)) || (pacotes || []).find(p => p.identifier === PACOTE_RC[per]) || null;

/* o pacote começa com dias grátis? (iPhone: oferta de entrada a R$ 0; Android: fase grátis na opção padrão) */
export const temTeste = (p: PacoteLoja | null) => !!p && (p.product.introPrice?.price === 0 || !!p.product.defaultOption?.freePhase);

/* o preço que a loja mostra (com o imposto e a moeda dela), senão o da tabela */
export const precoDaLoja = (p: PacoteLoja | null, tabela: string) => p?.product.priceString || tabela;

/* o plano que a loja liberou agora, pelo direito ativo (entitlement "plus" no RevenueCat) */
export const nivelDaLoja = (ativos: Record<string, unknown> | null | undefined): Nivel => (ativos?.plus ? 'plus' : 'free');
