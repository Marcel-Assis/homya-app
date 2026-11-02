/* Na web, o expo-camera lê o QR da nota e o código de barras pelo BarcodeDetector do navegador. O iPhone (Safari) e o Firefox
   não têm: aí ele usa o barcode-detector, que baixa o leitor (zxing_reader.wasm) do jsDelivr. A CSP do site (public/_headers)
   não deixa conectar fora do Supabase, então o leitor nunca chegava e a câmera abria sem reconhecer nada.
   O leitor mora no próprio site (public/zxing, a cópia do node_modules; __tests__/leitorDeCodigos.test.ts confere a versão),
   e a CSP libera só o WebAssembly ('wasm-unsafe-eval'). */
import { prepareZXingModule } from 'barcode-detector/ponyfill';

export const ENDERECO_DO_LEITOR = '/zxing/zxing_reader.wasm';

let pronto = false;
export function prepararLeitorDeCodigos() {
  if (pronto) return;
  pronto = true;
  // o mesmo que o setZXingModuleOverrides (obsoleto) fazia
  prepareZXingModule({
    overrides: { locateFile: (caminho: string, prefixo: string) => (caminho.endsWith('.wasm') ? ENDERECO_DO_LEITOR : prefixo + caminho) },
    equalityFn: Object.is,
    fireImmediately: false,
  });
}
