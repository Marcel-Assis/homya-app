/* O anúncio nativo de verdade (react-native-google-mobile-ads), na mesma linha de 64 px do exemplo (Anuncio.tsx): o ícone, o
   título, o selo "Anúncio" com o nome de quem anuncia e o botão. O SDK começa uma vez, na primeira linha que aparece, com o
   conteúdo "para todos" (G) e sem anúncio personalizado. No build de desenvolvimento vai o bloco de teste do Google (clicar no
   anúncio de verdade da própria conta pode suspender o AdMob). Sem anúncio para mostrar (sem estoque, erro, Android sem bloco),
   devolve o "reserva", para a linha não sumir nem pular. */
import { useEffect, useState, type ReactElement } from "react";
import { Image, Platform, View } from "react-native";
import mobileAds, {
  MaxAdContentRating,
  NativeAdChoicesPlacement,
  NativeAdView,
  NativeAsset,
  NativeAssetType,
  TestIds,
  useNativeAd,
} from "react-native-google-mobile-ads";

import { CaixaDoIcone, Texto } from "@/components/ui";
import {
  BLOCO_DO_TOPO,
  PALAVRAS_DO_LUGAR,
  type LugarDoAnuncio,
} from "@/dados/regras/anuncios";

let comecou: Promise<unknown> | null = null;
const comecar = () =>
  (comecou ??= mobileAds()
    .setRequestConfiguration({
      maxAdContentRating: MaxAdContentRating.G,
      tagForChildDirectedTreatment: false,
      tagForUnderAgeOfConsent: false,
    })
    .then(() => mobileAds().initialize())
    .catch(() => null));

const bloco = () => {
  const b = BLOCO_DO_TOPO[Platform.OS as "ios" | "android"];
  return b ? (__DEV__ ? TestIds.NATIVE : b) : null;
};

export function AnuncioNativo({
  lugar,
  reserva,
  fechar,
}: {
  lugar: LugarDoAnuncio;
  reserva: ReactElement;
  fechar: ReactElement;
}) {
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    let vivo = true;
    comecar().then(() => vivo && setPronto(true));
    return () => {
      vivo = false;
    };
  }, []);
  const { status, nativeAd } = useNativeAd({
    adUnitId: bloco(),
    autoLoad: pronto,
    requestOptions: {
      requestNonPersonalizedAdsOnly: true,
      keywords: PALAVRAS_DO_LUGAR[lugar],
      adChoicesPlacement: NativeAdChoicesPlacement.TOP_RIGHT,
    },
  });
  if (status === "no-fill" || status === "error" || !bloco()) return reserva;
  if (status !== "loaded" || !nativeAd)
    return (
      <View
        className="mb-4 rounded-[20px] bg-card"
        style={{ height: 64 }}
        accessibilityLabel="Carregando anúncio"
      />
    );
  const quem = nativeAd.advertiser || nativeAd.store || "";
  return (
    <NativeAdView nativeAd={nativeAd} style={{ marginBottom: 16 }}>
      {/* o NativeAdView é de fora (sem as classes do NativeWind): a linha mora numa View por dentro */}
      <View
        className="flex-row items-center gap-3 rounded-[20px] bg-card pl-2 pr-1"
        style={{ height: 64 }}
      >
        <CaixaDoIcone>
          {nativeAd.icon?.url ? (
            <NativeAsset assetType={NativeAssetType.ICON}>
              <Image
                source={{ uri: nativeAd.icon.url }}
                className="h-10 w-10 rounded-[12px]"
                accessibilityIgnoresInvertColors
              />
            </NativeAsset>
          ) : (
            <View className="h-10 w-10 items-center justify-center rounded-[12px] bg-secondary">
              <Texto className="font-semi text-secondary-foreground">
                {(nativeAd.headline || "A")[0]}
              </Texto>
            </View>
          )}
        </CaixaDoIcone>
        <View className="flex-1">
          <NativeAsset assetType={NativeAssetType.HEADLINE}>
            <Texto numberOfLines={1} className="font-media">
              {nativeAd.headline}
            </Texto>
          </NativeAsset>
          <View className="flex-row items-center gap-1.5">
            <View className="rounded-[6px] border border-input px-1">
              <Texto estilo="detalhe" tom="suave" className="text-micro">
                Anúncio
              </Texto>
            </View>
            {quem ? (
              <NativeAsset
                assetType={
                  nativeAd.advertiser
                    ? NativeAssetType.ADVERTISER
                    : NativeAssetType.STORE
                }
              >
                <Texto
                  estilo="detalhe"
                  tom="suave"
                  numberOfLines={1}
                  className="flex-1"
                >
                  {quem}
                </Texto>
              </NativeAsset>
            ) : null}
          </View>
        </View>
        {nativeAd.callToAction ? (
          <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
            <Texto
              estilo="detalhe"
              numberOfLines={1}
              className="rounded-full border border-input px-3 py-1.5 font-semi"
            >
              {nativeAd.callToAction}
            </Texto>
          </NativeAsset>
        ) : null}
        {fechar}
      </View>
    </NativeAdView>
  );
}
