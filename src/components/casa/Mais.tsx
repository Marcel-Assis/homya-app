/* As linhas da Casa que abrem uma página (Pontos e prêmios, Mural e regras, Anotações, Filmes, Quem fez o quê), como as 5 linhas
   da Casa do PWA (CASA_LINHAS em js/ui.js). A tela da Casa (src/app/(abas)/casa.tsx) mostra este bloco depois do "Na casa" e antes
   de "Quem mora"; cada página nova entra aqui como uma Linha, sem mexer na tela. Anotações e Filmes ficam sempre (sem dado, abrem no vazio que ensina); as outras só aparecem com dado (G18). Cada pessoa
   desliga as que não usa em "Editar linhas", no fim da Casa (regras/linhasDaCasa.ts). */
import { useState } from 'react';
import { Pressable } from 'react-native';
import { ChartColumn, Clapperboard, Gift, House, MessageSquare, NotebookPen, type LucideIcon } from 'lucide-react-native';

import { Grupo, Janela, Linha, LinhaChave, Texto } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useJogo, useMural, usePode } from '@/dados/pontos';
import { chavesDaCasa, ordemNa, type ChaveDaCasa } from '@/dados/regras/linhasDaCasa';
import { emojiDaCasa } from '@/dados/regras/editarCasa';
import { valorDosFilmes } from '@/dados/regras/filmes';
import { valorDasNotas } from '@/dados/regras/notas';
import { telaDe } from '@/dados/regras/telas';
import { useTela } from '@/dados/telas';
import { JanelaEditarCasa } from './EditarCasa';
import { JanelaFilmes } from './Filmes';
import { JanelaMural, valorDoMural } from './Mural';
import { JanelaNotas } from './Notas';
import { JanelaPontos, useValorDosPontos } from './Pontos';
import { JanelaQuemFez, useEmDia } from './QuemFez';

type Aberta = ChaveDaCasa | 'editar' | null;
const LINHAS: Record<ChaveDaCasa, { icone: LucideIcon; titulo: string }> = {
  notas: { icone: NotebookPen, titulo: 'Anotações' },
  pontos: { icone: Gift, titulo: 'Pontos e prêmios' },
  mural: { icone: MessageSquare, titulo: 'Mural' },
  filmes: { icone: Clapperboard, titulo: 'Filmes' },
  analises: { icone: ChartColumn, titulo: 'Quem fez o quê' },
};
/* as linhas que existem agora, na ordem da pessoa */
function linhasDaCasa(telas: Parameters<typeof telaDe>[0], o: { jogo: boolean; mural: boolean; quem: boolean }, valores: Partial<Record<ChaveDaCasa, string>> = {}) {
  return ordemNa(telaDe(telas, 'casa'), chavesDaCasa(o)).map(k => ({ k, ...LINHAS[k], valor: valores[k] }));
}
export function MaisDaCasa() {
  const { dados, eu } = useDados();
  const { jogo, mural } = useJogo();
  const M = useMural();
  const { pode } = usePode();
  const pontos = useValorDosPontos();
  const E = useEmDia();
  const [aberta, setAberta] = useState<Aberta>(null);
  const fechar = () => setAberta(null);
  const tela = useTela('casa');
  /* as linhas que existem agora (as chaves são as do PWA: a escolha vale nos dois apps), na ordem da pessoa e sem as que ela desligou */
  const todas = linhasDaCasa(
    dados.perfil.telas,
    { jogo, mural, quem: dados.conclusoes.length > 0 },
    {
      notas: valorDasNotas(dados.notas) || undefined,
      pontos,
      mural: valorDoMural(M.novos, M.recados.length),
      filmes: valorDosFilmes(dados.filmes, dados.pessoasFilmes, eu ?? '') || undefined,
      analises: E?.areas.length ? `Em dia ${E.pct}%` : undefined,
    },
  );
  const linhas = todas.filter(l => tela.ligado(l.k, true));
  return (
    <>
      {linhas.length ? (
        <Grupo>
          {linhas.map(l => (
            <Linha key={l.k} icone={l.icone} titulo={l.titulo} valor={l.valor} aoTocar={() => setAberta(l.k)} />
          ))}
        </Grupo>
      ) : null}
      {pode('house') ? (
        <Grupo>
          <Linha icone={House} titulo="Editar casa" valor={`${emojiDaCasa(dados.casa.avatar)} ${dados.casa.nome}`.trim()} aoTocar={() => setAberta('editar')} />
        </Grupo>
      ) : null}
      <JanelaNotas aberta={aberta === 'notas'} aoFechar={fechar} />
      <JanelaPontos aberta={aberta === 'pontos'} aoFechar={fechar} />
      <JanelaMural aberta={aberta === 'mural'} aoFechar={fechar} />
      <JanelaFilmes aberta={aberta === 'filmes'} aoFechar={fechar} />
      <JanelaQuemFez aberta={aberta === 'analises'} aoFechar={fechar} />
      <JanelaEditarCasa aberta={aberta === 'editar'} aoFechar={fechar} />
    </>
  );
}

/* "Editar linhas" no fim da Casa (o Editar Casa do PWA, G23): uma chave por linha, só para você, em todos os seus aparelhos */
export function EditarLinhasDaCasa() {
  const { dados } = useDados();
  const { jogo, mural } = useJogo();
  const tela = useTela('casa');
  const [aberta, setAberta] = useState(false);
  const todas = linhasDaCasa(dados.perfil.telas, { jogo, mural, quem: dados.conclusoes.length > 0 });
  return (
    <>
      <Pressable accessibilityRole="button" onPress={() => setAberta(true)} className="mb-6 min-h-toque items-center justify-center self-center px-4">
        <Texto estilo="detalhe" tom="suave">
          Editar linhas
        </Texto>
      </Pressable>
      <Janela aberta={aberta} titulo="Linhas da Casa" aoFechar={() => setAberta(false)}>
        <Grupo rotulo="Linhas" nota="Só muda para você, em todos os seus aparelhos. A semana, os cômodos e quem mora ficam sempre.">
          {todas.map(l => (
            <LinhaChave key={l.k} icone={l.icone} titulo={l.titulo} ligado={tela.ligado(l.k, true)} aoMudar={v => tela.trocar(l.k, v, true)} />
          ))}
        </Grupo>
      </Janela>
    </>
  );
}
