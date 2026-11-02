/* A câmera que lê o QR da nota e o código de barras, na web (como o leitor do PWA, que lia bem no iPhone).
   O CameraView do expo-camera na web abre a câmera sem pedir resolução: o iPhone dá 640×480, e o QR da nota, pequeno e denso,
   fica com 2 ou 3 pontos por quadradinho e não lê ("fica desfocado"). Aqui:
   - a câmera de trás é pedida em 1920×1080 (se o aparelho não der, a que ele der);
   - lê só o quadrado do meio (o que a pessoa vê), sem reduzir até 960 px, e um quadro sim, outro não, o meio mais de perto (60%);
   - o leitor é o do navegador (BarcodeDetector) quando ele lê o formato; senão o zxing (barcode-detector), com o arquivo do próprio
     site (leitorDeCodigos.web.ts). */
import { createElement, useEffect, useRef } from 'react';
import { View } from 'react-native';
import { BarcodeDetector as Ponyfill, type BarcodeFormat } from 'barcode-detector/ponyfill';

import { prepararLeitorDeCodigos } from '@/lib/leitorDeCodigos';

export type TipoDeCodigo = 'qr' | 'ean13' | 'ean8' | 'upc_a' | 'upc_e';

const FORMATO: Record<TipoDeCodigo, BarcodeFormat> = { qr: 'qr_code', ean13: 'ean_13', ean8: 'ean_8', upc_a: 'upc_a', upc_e: 'upc_e' };
type Detector = { detect: (img: CanvasImageSource) => Promise<{ rawValue: string }[]> };
type DoNavegador = { new (o: { formats: string[] }): Detector; getSupportedFormats?: () => Promise<string[]> };

async function detector(formatos: BarcodeFormat[]): Promise<Detector> {
  const Nativo = (globalThis as { BarcodeDetector?: DoNavegador }).BarcodeDetector;
  if (Nativo?.getSupportedFormats) {
    try {
      const tem = await Nativo.getSupportedFormats();
      if (formatos.every(f => tem.includes(f))) return new Nativo({ formats: formatos });
    } catch {
      /* segue para o zxing */
    }
  }
  prepararLeitorDeCodigos();
  return new Ponyfill({ formats: formatos }) as unknown as Detector;
}

const HD = { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } };

export function CameraLeitora({ tipos, aoLer }: { tipos: TipoDeCodigo[]; aoLer: (texto: string) => void }) {
  const video = useRef<HTMLVideoElement | null>(null);
  const ler = useRef(aoLer);
  ler.current = aoLer;
  const chave = tipos.join(',');

  useEffect(() => {
    let parado = false, fluxo: MediaStream | null = null, espera: ReturnType<typeof setTimeout> | undefined;
    const canvas = document.createElement('canvas');
    const cx = canvas.getContext('2d', { willReadFrequently: true });
    let n = 0;
    (async () => {
      const md = navigator.mediaDevices;
      if (!md?.getUserMedia || !cx) return;
      try {
        fluxo = await md.getUserMedia({ video: HD }).catch(() => md.getUserMedia({ video: { facingMode: 'environment' } }));
      } catch {
        return;
      }
      if (parado) return fluxo.getTracks().forEach(t => t.stop());
      const v = video.current;
      if (!v) return;
      v.srcObject = fluxo;
      v.play?.()?.catch?.(() => {});
      const det = await detector(chave.split(',').map(t => FORMATO[t as TipoDeCodigo]));
      const passo = async () => {
        if (parado) return;
        try {
          const w = v.videoWidth, h = v.videoHeight;
          if (w && h) {
            const s = Math.min(w, h) * (n++ % 2 ? 0.6 : 1), o = Math.round(Math.min(960, s));
            canvas.width = canvas.height = o;
            cx.drawImage(v, (w - s) / 2, (h - s) / 2, s, s, 0, 0, o, o);
            const achou = (await det.detect(canvas))[0]?.rawValue;
            if (achou && !parado) ler.current(achou);
          }
        } catch {
          /* quadro ruim: tenta o próximo */
        }
        if (!parado) espera = setTimeout(passo, 250);
      };
      void passo();
    })();
    return () => {
      parado = true;
      clearTimeout(espera);
      fluxo?.getTracks().forEach(t => t.stop());
    };
  }, [chave]);

  return (
    <View style={{ flex: 1 }}>
      {createElement('video', {
        ref: video,
        playsInline: true,
        muted: true,
        autoPlay: true,
        'aria-label': 'Câmera',
        style: { width: '100%', height: '100%', objectFit: 'cover' },
      })}
    </View>
  );
}
