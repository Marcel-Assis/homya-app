/* A câmera que lê o QR da nota e o código de barras. No celular, a do sistema (expo-camera), que já foca e lê bem.
   A versão da web está em CameraLeitora.web.tsx. */
import { CameraView } from 'expo-camera';

export type TipoDeCodigo = 'qr' | 'ean13' | 'ean8' | 'upc_a' | 'upc_e';

export function CameraLeitora({ tipos, aoLer }: { tipos: TipoDeCodigo[]; aoLer: (texto: string) => void }) {
  return <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: tipos }} onBarcodeScanned={r => aoLer(r.data)} />;
}
