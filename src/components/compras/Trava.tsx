/* O Plus em Compras (Gus, 25/10): tudo o que se faz é livre (listas, outras listas, carrinho, finalizar); as análises, os gráficos,
   as comparações e o histórico ficam no Plus, e o Grátis vê só o mês atual, com a linha do Plus no lugar, nunca escondidos.
   Cópia de useTravas, LinhaPlus e FRASE_HISTORICO da frente Eu (src/components/eu/Plus.tsx e dados/regras/planos.ts), com os
   mesmos nomes e a mesma regra: quando ela chegar na main, este arquivo sai e os imports passam a vir de lá. */
import { useState } from 'react';
import { Gem } from 'lucide-react-native';

import { JanelaPlanos } from '@/components/eu/Planos';
import { Grupo, Linha } from '@/components/ui';
import { usePerfil } from '@/dados/perfil';
import { mesChave } from '@/lib/datas';

export const FRASE_HISTORICO = 'Os meses anteriores ficam no Homya Plus. Nada é apagado.';

/* gratis: no Grátis com os planos ligados; graficos: os gráficos e as análises estão trancados;
   histDesde: o primeiro mês que o Grátis vê ("AAAA-MM-01", o mês atual), ou null */
export function useTravas() {
  const { ligados, plano } = usePerfil();
  const gratis = ligados && plano === 'free';
  return { gratis, graficos: gratis, histDesde: gratis ? mesChave() : null };
}

/* no lugar de um gráfico ou de meses antigos: uma linha com o que o Plus mostra */
export function LinhaPlus({ titulo, motivo }: { titulo: string; motivo: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Grupo>
        <Linha icone={Gem} titulo={titulo} aoTocar={() => setAberta(true)} />
      </Grupo>
      <JanelaPlanos aberta={aberta} motivo={motivo} aoFechar={() => setAberta(false)} />
    </>
  );
}
