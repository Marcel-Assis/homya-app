/* O AdMob no celular (react-native-google-mobile-ads): começa uma vez, com o conteúdo "para todos" (G) e sem anúncio
   personalizado, e o vídeo premiado (bloco video-premio). No build de desenvolvimento vão os blocos de teste do Google: clicar no
   anúncio de verdade da própria conta pode suspender o AdMob. A web usa admob.web.ts (sem AdMob). */
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import mobileAds, { MaxAdContentRating, TestIds, useRewardedAd } from 'react-native-google-mobile-ads';

import { BLOCO_DO_TOPO, BLOCO_PREMIADO } from './regras/anuncios';

let comecou: Promise<unknown> | null = null;
export const comecarAdmob = () =>
  (comecou ??= mobileAds()
    .setRequestConfiguration({ maxAdContentRating: MaxAdContentRating.G, tagForChildDirectedTreatment: false, tagForUnderAgeOfConsent: false })
    .then(() => mobileAds().initialize())
    .catch(() => null));

const so = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : null;
export const blocoDoTopo = () => (so && BLOCO_DO_TOPO[so] ? (__DEV__ ? TestIds.NATIVE : BLOCO_DO_TOPO[so]!) : null);
const blocoPremiado = () => (so && BLOCO_PREMIADO[so] ? (__DEV__ ? TestIds.REWARDED : BLOCO_PREMIADO[so]!) : null);

/* o vídeo premiado: carrega quando ativo e assistir() devolve se a pessoa ganhou (viu até o fim) */
export function useVideoPremiado(ativo: boolean): { assistir: () => Promise<'ganhou' | 'saiu' | 'sem-video'> } {
  useEffect(() => {
    if (ativo) void comecarAdmob();
  }, [ativo]);
  const v = useRewardedAd({ adUnitId: ativo ? blocoPremiado() : null, requestOptions: { requestNonPersonalizedAdsOnly: true } });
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
      if (v.status === 'no-fill' || v.status === 'error' || v.status === 'idle') v.retry();
      return 'sem-video' as const;
    }
    ganhou.current = false;
    return new Promise<'ganhou' | 'saiu'>(res => {
      espera.current = res;
      v.show();
    });
  }, [v]);
  return { assistir };
}
