/* O Plus no acompanhamento de Compras (Gus, 25/10): tudo o que se faz é livre, e as compras dos últimos 3 meses também; gráficos,
   médias, comparações e o histórico mais antigo ficam no Plus, com "Ver com o Plus" no lugar, nunca escondidos.
   É a mesma regra de useTravas (frente Eu, src/components/eu/Plus.tsx): quando ela chegar na main, estas duas viram aquelas. */
import { useState } from 'react';
import { Gem } from 'lucide-react-native';

import { JanelaPlanos } from '@/components/eu/Planos';
import { Grupo, Linha } from '@/components/ui';
import { usePerfil } from '@/dados/perfil';
import { mesChave, somarMeses } from '@/lib/datas';

export const MESES_GRATIS = 3;

/* graficos: no Grátis (com os planos ligados), gráficos e comparações trancados; desde: o primeiro dia que o Grátis vê, ou null */
export function useTravaCompras() {
  const { ligados, plano } = usePerfil();
  const gratis = ligados && plano === 'free';
  return { graficos: gratis, desde: gratis ? somarMeses(mesChave(), -MESES_GRATIS) : null };
}

/* no lugar de um gráfico ou de compras antigas: uma linha com o que o Plus mostra, que abre os planos */
export function VerComPlus({ titulo, motivo, rotulo }: { titulo: string; motivo: string; rotulo?: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Grupo rotulo={rotulo}>
        <Linha icone={Gem} titulo={titulo} detalhe="Ver com o Homya Plus" aoTocar={() => setAberta(true)} />
      </Grupo>
      <JanelaPlanos aberta={aberta} motivo={motivo} aoFechar={() => setAberta(false)} />
    </>
  );
}
