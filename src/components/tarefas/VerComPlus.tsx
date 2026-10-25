/* O Acompanhamento no Grátis (Gus 25/10): o que se faz e os últimos 3 meses são livres; ritmo, previsão e o mais antigo ficam no
   lugar com "Ver com o Plus". Enquanto LinhaPlus e useTravas (frente Eu) não chegam à main, esta é a mesma linha. */
import { useState } from 'react';
import { Gem } from 'lucide-react-native';

import { JanelaPlanos } from '@/components/eu/Planos';
import { Grupo, Linha } from '@/components/ui';
import { usePerfil } from '@/dados/perfil';
import { mesChave, somarMeses } from '@/lib/datas';

export function useGratis() {
  const { ligados, plano } = usePerfil();
  const gratis = ligados && plano === 'free';
  return { gratis, desde: gratis ? somarMeses(mesChave(), -3) : null };
}

export function VerComPlus({ titulo, motivo }: { titulo: string; motivo: string }) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <Grupo>
        <Linha icone={Gem} titulo={titulo} valor="Ver com o Plus" aoTocar={() => setAberta(true)} />
      </Grupo>
      <JanelaPlanos aberta={aberta} motivo={motivo} aoFechar={() => setAberta(false)} />
    </>
  );
}
