/* Leva para a aba Você quem abre uma página do que era só da pessoa (DEC-M-228, regras/soCasa.ts ehDoNivo) */
import { useEffect } from 'react';
import { usePathname, useRouter } from 'expo-router';

import { ehDoNivo } from '@/dados/regras/soCasa';

export function ForaDoHomya() {
  const rota = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (ehDoNivo(rota)) router.replace('/eu');
  }, [rota, router]);
  return null;
}
