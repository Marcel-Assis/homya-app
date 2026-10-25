/* Quem não abre o app há 2 dias (house_parados, v153): chamar de volta pelo WhatsApp (a folha de compartilhar do aparelho; sem
   ela, o recado vai para a área de transferência) e guardar que você já respondeu ao pedido do Hoje (focovisto, o mesmo do PWA).
   As regras ficam em regras/casa.ts. */
import { useCallback, useEffect, useState } from 'react';
import { Share } from 'react-native';
import * as Clipboard from 'expo-clipboard';

import { useAviso } from '@/components/ui';
import { gravar, ler } from '@/lib/guardado';
import { useDados } from './dados';
import { recadoDeVolta } from './regras/casa';
import { useSessao } from './sessao';
import { useTela } from './telas';

export function useParados() {
  const { dados, eu } = useDados();
  const { casa } = useSessao();
  const { trocar } = useTela('hoje');
  const aviso = useAviso();
  const parados = (dados.perfil.parados ?? []).filter(u => u !== eu);
  const dispensar = useCallback(() => trocar('focovisto', true, false), [trocar]);
  const chamar = useCallback(
    async (nome: string | null) => {
      dispensar();
      const texto = recadoDeVolta(nome, dados.casa.nome || casa?.name || '');
      try {
        await Share.share({ message: texto, title: 'Homya' });
      } catch {
        await Clipboard.setStringAsync(texto);
        aviso('Recado copiado. Cole no WhatsApp.');
      }
    },
    [dispensar, dados.casa.nome, casa?.name, aviso],
  );
  return { parados, chamar, dispensar };
}

/* as tarefas do parado que você já deixou com a pessoa (só neste aparelho, como o PWA) */
const DEIXADAS = 'casa-parado-deixar';
let deixadasAgora: string[] | null = null;
export function useDeixadas() {
  const [xs, setXs] = useState<string[]>(deixadasAgora ?? []);
  useEffect(() => {
    if (deixadasAgora == null) ler<string[]>(DEIXADAS, []).then(v => setXs((deixadasAgora = v)));
  }, []);
  const deixar = useCallback((ids: string[]) => {
    const novo = [...(deixadasAgora ?? []), ...ids].slice(-200);
    deixadasAgora = novo;
    setXs(novo);
    gravar(DEIXADAS, novo);
  }, []);
  return { deixadas: xs, deixar };
}
