/* Metas (Gus, 30/10): o centro do menu. Cada meta grande ("Morar fora") é um cartão com o anel do %, a data e a parte que mais
   precisa de você agora; tocar abre a página da meta. Embaixo, 3 modelos sugeridos pelo que a pessoa já usa e o menu com todos,
   por assunto (JanelaModelos), para criar sem montar do zero e sem uma lista extensa na tela. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Flag, LayoutGrid, Plus } from 'lucide-react-native';

import { JanelaModelos, MODELO_LIVRE } from '@/components/metas/Modelos';

import { Anel, Grupo, Linha, Texto, Vazio } from '@/components/ui';
import { FioDoAlto } from '@/components/ui/Brilho';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { useMetas, useMeus } from '@/dados/metas';
import type { Habito } from '@/dados/regras/habitos/base';
import { estadoDaMeta, MODELOS, NOME_DO_ESTADO, passoDaParte, quandoDaMeta, sugeridos, type Estado, type Fontes } from '@/dados/regras/metas';
import { cn } from '@/lib/cn';
import { hojeStr } from '@/lib/datas';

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
        metas.map(m => <CartaoMeta key={m.id} m={m} f={fontes} />)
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

/* o tom do estado, só no texto: verde adiantada ou concluída, amarelo atrás */
const TOM_ESTADO: Record<Estado, string> = {
  feita: 'text-success',
  adiantada: 'text-success',
  'no ritmo': 'text-foreground',
  atrás: 'text-warning',
  'sem data': 'text-muted-foreground',
};

/* o cartão (curadoria 31/10): o anel, o nome, a data com o estado do ritmo (o Strides pinta no ritmo ou atrás) e o próximo passo */
function CartaoMeta({ m, f }: { m: Habito; f: Fontes }) {
  const router = useRouter();
  const E = estadoDaMeta(m, f, hojeStr());
  const pct = Math.round(E.pct * 100);
  const q = quandoDaMeta(m.due, hojeStr());
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${m.title}: ${pct}%, ${NOME_DO_ESTADO[E.estado]}`}
      onPress={() => router.push({ pathname: '/meta/[id]', params: { id: m.id } })}
      className="mb-4 overflow-hidden rounded-lg border border-border bg-card">
      <FioDoAlto quente={E.estado === 'atrás'} />
      <View className="flex-row items-center gap-4 p-4">
        <Anel pct={E.pct} meio={`${pct}%`} rotulo={`${m.title}: ${pct}%`} tamanho={72} />
        <View className="flex-1">
          <Texto estilo="titulo" numberOfLines={1}>
            {`${m.emoji ? m.emoji + ' ' : ''}${m.title}`}
          </Texto>
          <Texto estilo="detalhe" tom="suave" numberOfLines={1}>
            {q ? `${q.ate} · ` : ''}
            <Texto estilo="detalhe" className={cn('font-semi', TOM_ESTADO[E.estado])}>
              {NOME_DO_ESTADO[E.estado]}
            </Texto>
          </Texto>
          {E.prox ? (
            <Texto estilo="detalhe" tom="destaque" className="mt-1" numberOfLines={1}>
              {`Próximo passo: ${E.prox.titulo}${(p => (p ? `, ${p}` : ''))(passoDaParte(E.prox, m.due))}`}
            </Texto>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
