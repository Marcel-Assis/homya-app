/* O AdMob no celular (react-native-google-mobile-ads): começa uma vez, com o conteúdo "para todos" (G) e sem anúncio
   personalizado, e o vídeo premiado (bloco video-premio). No build de desenvolvimento vão os blocos de teste do Google: clicar no
   anúncio de verdade da própria conta pode suspender o AdMob. A web usa admob.web.ts (sem AdMob). */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import mobileAds, { MaxAdContentRating, TestIds, useRewardedAd } from 'react-native-google-mobile-ads';

import { testeDoAdminLigado } from './anuncios';
import { BLOCO_DO_TOPO, BLOCO_PREMIADO } from './regras/anuncios';

let comecou: Promise<unknown> | null = null;
export const comecarAdmob = () =>
  (comecou ??= mobileAds()
    .setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.G, tagForChildDirectedTreatment: false, tagForUnderAgeOfConsent: false })
    .then(() => mobileAds().initialize())
    .catch(() => null));

const so = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : null;
/* os blocos de teste do Google no desenvolvimento e com o teste do admin ligado (TestFlight): a conta nova e o app fora da loja não
   recebem anúncio de verdade, e o anúncio de teste aparece sempre. No Android de teste também (sem bloco de verdade ainda). */
const deTeste = () => __DEV__ || testeDoAdminLigado();
export const blocoDoTopo = () => (deTeste() && so ? TestIds.NATIVE : so && BLOCO_DO_TOPO[so] ? BLOCO_DO_TOPO[so]! : null);
const blocoPremiado = () => (deTeste() && so ? TestIds.REWARDED : so && BLOCO_PREMIADO[so] ? BLOCO_PREMIADO[so]! : null);

export type SemVideo = 'carregando' | 'sem-estoque' | 'erro';

/* o vídeo premiado: carrega quando ativo e assistir() devolve se a pessoa ganhou (viu até o fim) */
export function useVideoPremiado(ativo: boolean): { assistir: () => Promise<'ganhou' | 'saiu' | SemVideo> } {
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    if (!ativo) return;
    let vivo = true;
    comecarAdmob().then(() => vivo && setPronto(true));
    return () => {
      vivo = false;
    };
  }, [ativo]);
  const v = useRewardedAd({ adUnitId: ativo ? blocoPremiado() : null, autoLoad: pronto, requestOptions: { requestNonPersonalizedAdsOnly: true } });
  const espera = useRef<((r: 'ganhou' | 'saiu') => void) | null>(null);
  const ganhou = useRef(false);
  useEffect(() => {
    if (v.earnedReward) ganhou.current = true;
  }, [v.earnedReward]);
  useEffect(() => {
    if (v.status !== 'closed') return;
    espera.current?.(ganhou.current ? 'ganhou' : 'saiu');
    espera.current = null;
    ganhou.current = false;
    v.load();
  }, [v.status]); // eslint-disable-line react-hooks/exhaustive-deps
  const assistir = useCallback(async () => {
    if (v.status !== 'loaded') {
      /* tenta de novo para o próximo toque e diz o que houve */
      if (v.status === 'no-fill' || v.status === 'error' || v.status === 'idle' || v.status === 'closed') v.retry();
      return v.status === 'no-fill' ? 'sem-estoque' : v.status === 'error' ? 'erro' : 'carregando';
    }
    ganhou.current = false;
    return new Promise<'ganhou' | 'saiu'>(res => {
      espera.current = res;
      v.show();
    });
  }, [v]);
  return { assistir };
}
