/* Leva para a aba Você quem abre uma página do que era só da pessoa (DEC-M-228) e para a aba certa quem abre uma página que saiu no
   enxugamento (DEC-M-249); as listas em regras/soCasa.ts */
import { useEffect } from 'react';
import { usePathname, useRouter } from 'expo-router';

import { destinoDoQueSaiu } from '@/dados/regras/soCasa';

export function ForaDoHomya() {
  const rota = usePathname();
  const router = useRouter();
  useEffect(() => {
    const ir = destinoDoQueSaiu(rota);
    if (ir) router.replace(ir);
  }, [rota, router]);
  return null;
}
