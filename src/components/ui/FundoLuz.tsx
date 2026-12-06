/* O fundo da identidade Homya Seda. No escuro, a pessoa pode trocar a Luz por um papel de parede "dobras" (Curva ou Dobra, Gus 06/12/2026,
   imagens em src/tema/papeis.ts), escolhido em Aparência; desenho="luz" força a Luz (as prévias da cor da casa).
   A Luz: duas dobras grandes quase pretas e um trecho curto de brilho que vaza pela borda de um cartão,
   como uma luz que escapou sem querer (Gus, 04/12/2026). Fica atrás do conteúdo da aba, alinhado ao topo, e some antes da lista.
   Sem filtro de desfoque (o Android e o iOS não desenham igual): o brilho e a sombra são traços empilhados, cada vez mais largos e mais
   fracos, o que dá a mesma luz macia em todo aparelho e esconde as imperfeições do traço. As cores vêm de luzDoFundo (src/tema/seda.ts). */
import { useId, useMemo } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { papelDoFundo } from '@/tema/papeis';
import { useTemaOpcional } from '@/tema/TemaProvider';
import { COR_DA_CASA_PADRAO, DOBRA_DE_CIMA, DOBRA_PRINCIPAL, MASCARA_DO_FUNDO, luzDoFundo, type CorDaCasa, type FundoSeda, type ModoSeda } from '@/tema/seda';

const REGIAO_PRINCIPAL = `${DOBRA_PRINCIPAL} L 470 -60 L -60 -60 Z`;
const FORA_DA_PRINCIPAL = `${DOBRA_PRINCIPAL} L 470 900 L -60 900 Z`;
const REGIAO_DE_CIMA = `${DOBRA_DE_CIMA} L 470 -60 Z`;
/* quantos traços fazem a luz e a sombra: mais que isso não muda nada à vista e pesa no celular */
const CAMADAS = 12;

export function FundoLuz({ modo, cor, desenho }: { modo: ModoSeda; cor?: CorDaCasa; desenho?: FundoSeda }) {
  const id = useId().replace(/:/g, '');
  const l = useMemo(() => luzDoFundo(modo, cor), [modo, cor]);
  const fundo = useTemaOpcional()?.fundo ?? 'luz';
  const papel = papelDoFundo(desenho ?? fundo, modo, cor ?? COR_DA_CASA_PADRAO);
  if (papel)
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: l.fundo }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {/* largura e altura explícitas: na web, sem elas a Image toma o tamanho da própria foto (1170 × 2532) */}
        <Image source={papel} style={s.papel} resizeMode="cover" accessibilityIgnoresInvertColors />
      </View>
    );
  const b = l.brilho;
  const camadas = Array.from({ length: CAMADAS }, (_, i) => CAMADAS - i);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 390 844" preserveAspectRatio="xMidYMin slice">
        <Defs>
          <LinearGradient id={`${id}d1`} x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0" stopColor={l.media} />
            <Stop offset="0.25" stopColor={l.profunda} />
            <Stop offset="1" stopColor={l.profunda} />
          </LinearGradient>
          <LinearGradient id={`${id}d2`} x1="0" y1="1" x2="0.6" y2="0">
            <Stop offset="0" stopColor={l.media} />
            <Stop offset="0.5" stopColor={l.profunda} />
          </LinearGradient>
          <LinearGradient id={`${id}luz`} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={l.viva} stopOpacity={0} />
            <Stop offset={b.inicio} stopColor={l.viva} stopOpacity={0} />
            <Stop offset={b.pico} stopColor={l.viva} stopOpacity={1} />
            <Stop offset={b.fim} stopColor={l.viva} stopOpacity={0} />
            <Stop offset="1" stopColor={l.viva} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id={`${id}vela`} x1="0" y1="0" x2="0" y2="1">
            {MASCARA_DO_FUNDO.map(m => (
              <Stop key={m.ate} offset={m.ate} stopColor={l.fundo} stopOpacity={1 - m.opacidade} />
            ))}
          </LinearGradient>
          <ClipPath id={`${id}fora`}>
            <Path d={FORA_DA_PRINCIPAL} />
          </ClipPath>
        </Defs>
        <Rect x="0" y="0" width="390" height="844" fill={l.fundo} />
        <Path d={REGIAO_PRINCIPAL} fill={`url(#${id}d1)`} />
        {/* a sombra que a dobra joga embaixo dela */}
        <G clipPath={`url(#${id}fora)`}>
          {camadas.map(i => (
            <Path key={`s${i}`} d={DOBRA_PRINCIPAL} fill="none" stroke={l.corDaSombra} strokeWidth={(44 * i) / CAMADAS} strokeOpacity={l.sombra / CAMADAS} />
          ))}
        </G>
        {/* o brilho que vaza: traços empilhados, só no trecho do degradê */}
        <G opacity={b.opacidade}>
          {camadas.map(i => (
            <Path key={`l${i}`} d={DOBRA_PRINCIPAL} fill="none" stroke={`url(#${id}luz)`} strokeWidth={(b.largura * 1.6 * i) / CAMADAS} strokeOpacity={1.6 / CAMADAS} />
          ))}
        </G>
        <Path d={REGIAO_DE_CIMA} fill={`url(#${id}d2)`} opacity={l.opacidadeDeCima} />
        <Rect x="0" y="0" width="390" height="844" fill={`url(#${id}vela)`} />
      </Svg>
    </View>
  );
}

const s = StyleSheet.create({ papel: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' } });
