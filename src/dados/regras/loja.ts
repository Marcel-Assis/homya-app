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

/* o pacote +50 pedidos à Mya (compra avulsa, consumível, sem direito no RevenueCat): o webhook soma 50 pedidos no mês
   (supabase/functions/revenuecat, ia_somar_pacote). Gus 10/12/2026: o botão aparece no chat e no cartão Sua Mya quando o uso passa de 80% */
export const PACOTE_PEDIDOS = 'pedidos_50';

/* só o que o app lê de um pacote do RevenueCat */
export type PacoteLoja = {
  identifier: string;
  product: {
    priceString: string;
    introPrice?: { price: number; priceString?: string } | null;
    defaultOption?: { freePhase?: unknown | null } | null;
  };
};

export const pacoteDe = <P extends PacoteLoja>(pacotes: P[] | null | undefined, per: Periodo, tipo: 'plus' | 'eu' = 'plus') =>
  tipo === 'eu'
    ? (pacotes || []).find(p => p.identifier === PACOTE_EU(per)) || null
    : (pacotes || []).find(p => p.identifier === PACOTE(per)) || (pacotes || []).find(p => p.identifier === PACOTE_RC[per]) || null;

export const pacoteDePedidos = <P extends PacoteLoja>(pacotes: P[] | null | undefined) => (pacotes || []).find(p => p.identifier === PACOTE_PEDIDOS) || null;

/* mostrar "Mais 50 pedidos"? Só para quem paga o Plus (no presente de 14 dias e no Grátis, não), no mês guardado, a partir do aviso de 80% */
export const mostraMaisPedidos = (u: { usados: number; limite: number; plus: boolean; teste?: boolean; mes?: string } | null, mes: string, aviso = 80) =>
  !!u && u.plus && !u.teste && u.limite > 0 && (u.mes === undefined || u.mes === mes) && u.usados * 100 >= u.limite * aviso;

/* o pacote começa com dias grátis? (iPhone: oferta de entrada a R$ 0; Android: fase grátis na opção padrão) */
export const temTeste = (p: PacoteLoja | null) => !!p && (p.product.introPrice?.price === 0 || !!p.product.defaultOption?.freePhase);

/* o preço de entrada com desconto (C-04 da estratégia comercial, 11/12/2026; mostrado no fim do presente, DEC-M-163): só quando a loja
   tem uma oferta de entrada paga (o 1º ano mais barato) para este pacote; a loja decide quem pode usar (quem nunca assinou) */
export const precoDeEntrada = (p: PacoteLoja | null) => (p?.product.introPrice && p.product.introPrice.price > 0 && p.product.introPrice.priceString) || null;

/* o preço que a loja mostra (com o imposto e a moeda dela), senão o da tabela */
export const precoDaLoja = (p: PacoteLoja | null, tabela: string) => p?.product.priceString || tabela;

/* o plano que a loja liberou agora: o direito ativo (entitlement "plus" ou "plus_casa" no RevenueCat) ou qualquer assinatura ativa.
   A assinatura conta sozinha porque um produto sem o direito ligado no RevenueCat deixava a compra de teste sem aviso nenhum (12/12/2026);
   o pacote de pedidos é compra avulsa e não entra nas assinaturas */
export const nivelDaLoja = (ativos: Record<string, unknown> | null | undefined, assinaturas: readonly string[] = []): Nivel =>
  ativos?.plus || ativos?.plus_casa || assinaturas.length > 0 ? 'plus' : 'free';
