/* Abre, uma vez, o destino que as boas-vindas deixaram (src/dados/destinoDepois.ts): o check-up do dinheiro de quem escolheu
   "O dinheiro do mês". Montado uma vez no layout das abas; espera o Hoje montar antes de empurrar a página. */
import { useEffect } from 'react';
import { useRouter, type Href } from 'expo-router';

import { tomarDestino } from '@/dados/destinoDepois';

export function DestinoDepois() {
  const router = useRouter();
  useEffect(() => {
    const d = tomarDestino();
    if (!d) return;
    const t = setTimeout(() => router.push(d as Href), 50);
    return () => clearTimeout(t);
  }, [router]);
  return null;
}
