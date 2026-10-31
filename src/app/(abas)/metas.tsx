/* Metas (Gus, 30/10): o centro do menu. Cada meta grande ("Morar fora") é um cartão de número (o padrão de toda seção) com o %, a data e a parte que mais
   precisa de você agora; tocar abre a página da meta. Embaixo, 3 modelos sugeridos pelo que a pessoa já usa e o menu com todos,
   por assunto (JanelaModelos), para criar sem montar do zero e sem uma lista extensa na tela. */
import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Flag, LayoutGrid, Plus } from 'lucide-react-native';

import { JanelaModelos, MODELO_LIVRE } from '@/components/metas/Modelos';

import { Cartao, Cartoes, corDoCartao, Grupo, Linha, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { useMetas, useMeus } from '@/dados/metas';
import type { Habito } from '@/dados/regras/habitos/base';
import { estadoDaMeta, MODELOS, NOME_DO_ESTADO, quandoDaMeta, sugeridos, type Fontes } from '@/dados/regras/metas';
import { hojeStr } from '@/lib/datas';
import type { Cor } from '@/tema/tokens';

export default function Metas() {
  const { metas, fontes } = useMetas();
  const { dados, eu } = useDados();
  const [modelo, setModelo] = useState<{ id?: string } | null>(null);
  const { nova } = useLocalSearchParams<{ nova?: string }>();
  useEffect(() => {
    if (nova) setModelo({}); // o Meta da grade do Criar
  }, [nova]);
  /* o que a pessoa já usa: os tipos dos hábitos ativos dela e os objetivos de Dinheiro */
  const kinds = useMemo(
    () => [
      ...dados.habitos.filter(g => g.status === 'active' && g.created_by === eu).map(g => g.kind),
      ...dados.objetivos.filter(o => o.status === 'active').map(o => o.kind),
    ],
    [dados.habitos, dados.objetivos, eu],
  );
  const sug = useMemo(() => sugeridos(kinds), [kinds]);
  const meus = useMeus();
  return (
    <Tela titulo="Metas">
      {metas.length ? (
        <Cartoes>
          {metas.map((m, i) => (
            <CartaoMeta key={m.id} m={m} f={fontes} cor={corDoCartao(i)} />
          ))}
        </Cartoes>
      ) : (
        <Grupo>
          <Vazio
            icone={Flag}
            titulo="O que você quer conquistar?"
            texto="Uma meta junta o dinheiro, as tarefas e os hábitos que levam até ela, e mostra quanto falta."
          />
        </Grupo>
      )}
      {/* com metas, a lista é delas e os modelos moram no Nova meta (como o + do Strides); sem nenhuma, as sugestões ficam à vista */}
      {metas.length ? (
        <Grupo>
          <Linha titulo="Nova meta" icone={Plus} aoTocar={() => setModelo({})} />
        </Grupo>
      ) : (
        <>
          <Grupo rotulo="Sugeridas para você" nota="Pelo que você já usa no Homya. O modelo monta as partes; você só ajusta os números.">
            {sug.map(x => (
              <Linha
                key={x.id}
                titulo={x.titulo}
                valor={x.ligadas ? `liga ${x.ligadas} que você tem` : `${x.partes.filter(p => !p.extra).length} partes`}
                aoTocar={() => setModelo({ id: x.id })}
              />
            ))}
          </Grupo>
          <Grupo>
            <Linha titulo="Todos os modelos" icone={LayoutGrid} valor={String(MODELOS.length)} aoTocar={() => setModelo({})} />
            <Linha titulo="Do meu jeito" icone={Plus} aoTocar={() => setModelo({ id: MODELO_LIVRE.id })} />
          </Grupo>
        </>
      )}
      <JanelaModelos aberta={!!modelo} inicial={modelo?.id} meus={meus} aoFechar={() => setModelo(null)} />
    </Tela>
  );
}

/* a meta no cartão de número padrão (o mesmo do Eu, da Casa e de Dinheiro), na largura toda: o %, a data com o estado do ritmo
   (o Strides pinta no ritmo ou atrás; atrás vai na cor quente) e o próximo passo */
function CartaoMeta({ m, f, cor }: { m: Habito; f: Fontes; cor: Cor }) {
  const router = useRouter();
  const E = estadoDaMeta(m, f, hojeStr());
  const pct = Math.round(E.pct * 100);
  const q = quandoDaMeta(m.due, hojeStr());
  return (
    <Cartao
      largo
      icone={Flag}
      cor={E.estado === 'atrás' ? 'grafico-2' : cor}
      nome={`${m.emoji ? m.emoji + ' ' : ''}${m.title}`}
      numero={`${pct}%`}
      unidade={[q?.ate, NOME_DO_ESTADO[E.estado]].filter(Boolean).join(' · ')}
      detalhe={E.agora ? `Passo ${E.agora.n} de ${E.agora.de}: ${E.agora.passo.titulo}` : undefined}
      tomDetalhe="destaque"
      pct={E.pct}
      aoTocar={() => router.push({ pathname: '/meta/[id]', params: { id: m.id } })}
      aria={`${m.title}: ${pct}%, ${NOME_DO_ESTADO[E.estado]}`}
    />
  );
}
