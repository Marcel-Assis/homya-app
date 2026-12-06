/* De onde a pessoa está criando: no Pessoal, o que nasce é "Só eu" (regras/visibilidade.ts). O + do menu, as janelas e o chat
   leem a rota de agora, então vale para todo jeito de criar sem cada botão ter de avisar. */
import { usePathname } from 'expo-router';

import { ehDoPessoal } from '@/dados/regras/visibilidade';

export const useNasceSoMeu = () => ehDoPessoal(usePathname());
