/* As linhas da Casa que abrem uma página (Pontos e prêmios, Mural e regras, Anotações, Filmes, Quem fez o quê), como as 5 linhas
   da Casa do PWA (CASA_LINHAS em js/ui.js). A tela da Casa (src/app/(abas)/casa.tsx) mostra este bloco depois do "Na casa" e antes
   de "Quem mora"; cada página nova entra aqui como uma Linha, sem mexer na tela. Sem dado, a linha não aparece (G18). */
import { useState } from 'react';
import { ChartColumn, Gift, MessageSquare } from 'lucide-react-native';

import { Grupo, Linha } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useJogo, useMural } from '@/dados/pontos';
import { JanelaMural, valorDoMural } from './Mural';
import { JanelaPontos, useValorDosPontos } from './Pontos';
import { JanelaQuemFez, useEmDia } from './QuemFez';

type Aberta = 'pontos' | 'mural' | 'quem' | null;
export function MaisDaCasa() {
  const { dados } = useDados();
  const { jogo, mural } = useJogo();
  const M = useMural();
  const pontos = useValorDosPontos();
  const E = useEmDia();
  const [aberta, setAberta] = useState<Aberta>(null);
  const fechar = () => setAberta(null);
  const quem = dados.conclusoes.length > 0;
  if (!jogo && !mural && !quem) return null;
  return (
    <>
      <Grupo>
        {jogo ? <Linha icone={Gift} titulo="Pontos e prêmios" valor={pontos} aoTocar={() => setAberta('pontos')} /> : null}
        {mural ? <Linha icone={MessageSquare} titulo="Mural" valor={valorDoMural(M.novos, M.recados.length)} aoTocar={() => setAberta('mural')} /> : null}
        {quem ? <Linha icone={ChartColumn} titulo="Quem fez o quê" valor={E?.areas.length ? `Em dia ${E.pct}%` : undefined} aoTocar={() => setAberta('quem')} /> : null}
      </Grupo>
      <JanelaPontos aberta={aberta === 'pontos'} aoFechar={fechar} />
      <JanelaMural aberta={aberta === 'mural'} aoFechar={fechar} />
      <JanelaQuemFez aberta={aberta === 'quem'} aoFechar={fechar} />
    </>
  );
}
