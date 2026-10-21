/* As linhas da Casa que abrem uma página (Pontos e prêmios, Mural e regras, Anotações, Filmes, Quem fez o quê), como as 5 linhas
   da Casa do PWA (CASA_LINHAS em js/ui.js). A tela da Casa (src/app/(abas)/casa.tsx) mostra este bloco depois do "Na casa" e antes
   de "Quem mora"; cada página nova entra aqui como uma Linha, sem mexer na tela. Anotações e Filmes ficam sempre (sem dado, abrem no vazio que ensina); as outras só aparecem com dado (G18). */
import { useState } from 'react';
import { ChartColumn, Clapperboard, Gift, House, MessageSquare, NotebookPen } from 'lucide-react-native';

import { Grupo, Linha } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useJogo, useMural, usePode } from '@/dados/pontos';
import { emojiDaCasa } from '@/dados/regras/editarCasa';
import { valorDosFilmes } from '@/dados/regras/filmes';
import { valorDasNotas } from '@/dados/regras/notas';
import { JanelaEditarCasa } from './EditarCasa';
import { JanelaFilmes } from './Filmes';
import { JanelaMural, valorDoMural } from './Mural';
import { JanelaNotas } from './Notas';
import { JanelaPontos, useValorDosPontos } from './Pontos';
import { JanelaQuemFez, useEmDia } from './QuemFez';

type Aberta = 'notas' | 'pontos' | 'mural' | 'filmes' | 'quem' | 'editar' | null;
export function MaisDaCasa() {
  const { dados, eu } = useDados();
  const { jogo, mural } = useJogo();
  const M = useMural();
  const { pode } = usePode();
  const pontos = useValorDosPontos();
  const E = useEmDia();
  const [aberta, setAberta] = useState<Aberta>(null);
  const fechar = () => setAberta(null);
  const quem = dados.conclusoes.length > 0;
  return (
    <>
      <Grupo>
        <Linha icone={NotebookPen} titulo="Anotações" valor={valorDasNotas(dados.notas) || undefined} aoTocar={() => setAberta('notas')} />
        {jogo ? <Linha icone={Gift} titulo="Pontos e prêmios" valor={pontos} aoTocar={() => setAberta('pontos')} /> : null}
        {mural ? <Linha icone={MessageSquare} titulo="Mural" valor={valorDoMural(M.novos, M.recados.length)} aoTocar={() => setAberta('mural')} /> : null}
        <Linha icone={Clapperboard} titulo="Filmes" valor={valorDosFilmes(dados.filmes, dados.pessoasFilmes, eu ?? '') || undefined} aoTocar={() => setAberta('filmes')} />
        {quem ? <Linha icone={ChartColumn} titulo="Quem fez o quê" valor={E?.areas.length ? `Em dia ${E.pct}%` : undefined} aoTocar={() => setAberta('quem')} /> : null}
      </Grupo>
      {pode('house') ? (
        <Grupo>
          <Linha icone={House} titulo="Editar casa" valor={`${emojiDaCasa(dados.casa.avatar)} ${dados.casa.nome}`.trim()} aoTocar={() => setAberta('editar')} />
        </Grupo>
      ) : null}
      <JanelaNotas aberta={aberta === 'notas'} aoFechar={fechar} />
      <JanelaPontos aberta={aberta === 'pontos'} aoFechar={fechar} />
      <JanelaMural aberta={aberta === 'mural'} aoFechar={fechar} />
      <JanelaFilmes aberta={aberta === 'filmes'} aoFechar={fechar} />
      <JanelaQuemFez aberta={aberta === 'quem'} aoFechar={fechar} />
      <JanelaEditarCasa aberta={aberta === 'editar'} aoFechar={fechar} />
    </>
  );
}
