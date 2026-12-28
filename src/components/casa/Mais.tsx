/* As linhas da Casa que abrem uma página dedicada (Pontos e prêmios, Mural e regras, Anotações, Para assistir, Quem fez o quê), como as 5 linhas
   da Casa do PWA (CASA_LINHAS em js/ui.js). A tela da Casa (src/app/(abas)/casa.tsx) mostra este bloco logo abaixo de Compras e Tarefas, antes
   dos cômodos; cada página nova entra aqui como uma Linha, sem mexer na tela. Anotações e Para assistir ficam sempre (sem dado, abrem no vazio que ensina); as outras só aparecem com dado (G18). Cada pessoa
   desliga as que não usa em "Editar atalhos e linhas", no fim da Casa (regras/linhasDaCasa.ts). */
import { useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { ChartColumn, Clapperboard, Gift, House, MessageSquare, NotebookPen, PawPrint, Users, type LucideIcon } from 'lucide-react-native';

import { AlvoPasseio, CartaoVidro, DivisorSeda, Grupo, Linha, LinhaChave, LinhaSeda, SecaoSeda } from '@/components/ui';
import { View } from 'react-native';
import { useDados } from '@/dados/dados';
import { useJogo, useMural, usePode } from '@/dados/pontos';
import { chavesDaCasa, ordemNa, type ChaveDaCasa } from '@/dados/regras/linhasDaCasa';
import { valorDosFilmes } from '@/dados/regras/filmes';
import { valorDasNotas } from '@/dados/regras/notas';
import { valorDosPets } from '@/dados/regras/pets';
import { hojeStr } from '@/lib/datas';
import { telaDe } from '@/dados/regras/telas';
import { useTela } from '@/dados/telas';
import { JanelaEditarCasa } from './EditarCasa';
import { valorDoMural } from './Mural';
import { useValorDosPontos } from './Pontos';
import { useEmDia } from './QuemFez';

/* cada linha abre a página dela (Gus, 25/10) */
const LINHAS: Record<ChaveDaCasa, { icone: LucideIcon; titulo: string; rota: Href }> = {
  notas: { icone: NotebookPen, titulo: 'Anotações', rota: '/notas' },
  pets: { icone: PawPrint, titulo: 'Pets', rota: '/casa/pets' },
  pontos: { icone: Gift, titulo: 'Pontos e prêmios', rota: '/casa/pontos' },
  mural: { icone: MessageSquare, titulo: 'Mural', rota: '/casa/mural' },
  filmes: { icone: Clapperboard, titulo: 'Para assistir', rota: '/casa/filmes' },
  /* a porta da Casa para o Resumo só (DEC-M-190): a semana da casa, com o Quem fez o quê lá dentro */
  analises: { icone: ChartColumn, titulo: 'Resumo da semana', rota: { pathname: '/resumo', params: { parte: 'casa' } } },
};
const FORA = new Set<ChaveDaCasa>(['pets', 'mural', 'analises']);
/* as linhas que existem agora, na ordem da pessoa */
function linhasDaCasa(telas: Parameters<typeof telaDe>[0], o: { jogo: boolean; mural: boolean; quem: boolean }, valores: Partial<Record<ChaveDaCasa, string>> = {}) {
  return ordemNa(telaDe(telas, 'casa'), chavesDaCasa(o)).map(k => ({ k, ...LINHAS[k], valor: valores[k] }));
}
/* as linhas logo abaixo de Compras e Tarefas, no alto da Casa (Gus 01/11: Anotações estava lá embaixo); editar: só o Editar casa,
   que é configuração e fica no fim */
/* seda: no jeito da Homya Seda (a Casa nova, Gus 04/12/2026), um bloco "Mais da casa" com as linhas no cartão de vidro */
/* semMuralENotas: quando a tela mostra o Mural e as Anotações num bloco próprio (MuralNaCasa). Desde 12/12/2026 (DEC-M-099) a Casa
   Seda leva o Mural e as Anotações para cá, e as contas do mês sobem no lugar deles */
/* extras: linhas que a tela da Casa monta (a Divisão da semana, que abre numa janela), antes de Quem mora */
type LinhaExtra = { k: string; icone: LucideIcon; titulo: string; valor?: string; aoTocar: () => void };
/* sem: as linhas que a Casa já mostra num bloco de resumo próprio (DEC-M-240), para não repetir */
export function MaisDaCasa({ soEditar, moradores, seda, semMuralENotas, sem = [], extras = [] }: { soEditar?: boolean; moradores?: { valor: string; aoTocar: () => void }; seda?: boolean; semMuralENotas?: boolean; sem?: ChaveDaCasa[]; extras?: LinhaExtra[] } = {}) {
  const { dados, eu } = useDados();
  const { jogo, mural } = useJogo();
  const M = useMural();
  const { pode } = usePode();
  const pontos = useValorDosPontos();
  const E = useEmDia();
  const router = useRouter();
  const [editar, setEditar] = useState(false);
  const tela = useTela('casa');
  /* as linhas que existem agora (as chaves são as do PWA: a escolha vale nos dois apps), na ordem da pessoa e sem as que ela desligou */
  const todas = linhasDaCasa(
    dados.perfil.telas,
    { jogo, mural, quem: dados.conclusoes.length > 0 },
    {
      notas: valorDasNotas(dados.notas) || undefined,
      pets: valorDosPets(dados.pets, dados.tarefas, hojeStr()) || undefined,
      pontos,
      mural: valorDoMural(M.novos, M.recados.length),
      filmes: valorDosFilmes(dados.filmes, dados.pessoasFilmes, eu ?? '') || undefined,
      analises: E?.total ? `${E.feitas} de ${E.total} na semana` : undefined,
    },
  );
  /* Pets, Mural e Resumo da semana saíram no enxugamento (Gus 27/12/2026, DEC-M-249). O Para assistir, que tinha saído com a
     DEC-M-228, VOLTA: o Gus decidiu no enxugamento que ele é da casa e do engajamento */
  const linhas = todas.filter(l => !FORA.has(l.k) && tela.ligado(l.k, true) && !(semMuralENotas && (l.k === 'mural' || l.k === 'notas')) && !sem.includes(l.k));
  if (seda && !soEditar) {
    const todasAsLinhas = [...linhas.map(l => ({ ...l, aoTocar: () => router.push(l.rota) })), ...extras, ...(moradores ? [{ k: 'moradores', icone: Users, titulo: 'Quem mora', valor: moradores.valor, aoTocar: moradores.aoTocar }] : [])];
    return todasAsLinhas.length ? (
      <SecaoSeda titulo="Mais da Casa">
        <CartaoVidro>
          {todasAsLinhas.map((l, i) => (
            <View key={l.k}>
              {i ? <DivisorSeda /> : null}
              {/* Quem mora é um ponto do passeio da Casa (ui/Passeio.tsx) */}
              <AlvoPasseio nome={l.k === 'moradores' ? 'casa.quemmora' : undefined}>
                <LinhaSeda icone={l.icone} titulo={l.titulo} valor={l.valor} tomValor="texto-suave" aoTocar={l.aoTocar} />
              </AlvoPasseio>
            </View>
          ))}
        </CartaoVidro>
      </SecaoSeda>
    ) : null;
  }
  return (
    <>
      {!soEditar && linhas.length ? (
        <Grupo junto>
          {linhas.map(l => (
            <Linha key={l.k} icone={l.icone} titulo={l.titulo} valor={l.valor} aoTocar={() => router.push(l.rota)} />
          ))}
          {moradores ? <Linha icone={Users} titulo="Quem mora" valor={moradores.valor} aoTocar={moradores.aoTocar} /> : null}
        </Grupo>
      ) : null}
      {soEditar && pode('house') ? (
        <Grupo>
          <Linha icone={House} titulo="Editar casa" aoTocar={() => setEditar(true)} />
        </Grupo>
      ) : null}
      <JanelaEditarCasa aberta={editar} aoFechar={() => setEditar(false)} />
    </>
  );
}

/* Personalizar › Casa (projeto de UX, Gus 12/11; antes "Editar atalhos e linhas" no fim da Casa): os atalhos do alto e uma chave por
   linha, só para você, em todos os seus aparelhos */
export function EscolherCasa() {
  const { dados } = useDados();
  const { jogo, mural } = useJogo();
  const tela = useTela('casa');
  const todas = linhasDaCasa(dados.perfil.telas, { jogo, mural, quem: dados.conclusoes.length > 0 });
  return (
    <>
      <Grupo rotulo="Linhas" nota="Só muda para você, em todos os seus aparelhos. A semana, os cômodos e quem mora ficam sempre.">
        {todas.map(l => (
          <LinhaChave key={l.k} icone={l.icone} titulo={l.titulo} ligado={tela.ligado(l.k, true)} aoMudar={v => tela.trocar(l.k, v, true)} />
        ))}
      </Grupo>
    </>
  );
}
