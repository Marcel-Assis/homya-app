/* Metas (Gus, 30/10): o centro do menu. Cada meta grande ("Morar fora") é um cartão de número (o padrão de toda seção) com o %, a data e a parte que mais
   precisa de você agora; tocar abre a página da meta. Embaixo, 3 modelos sugeridos pelo que a pessoa já usa e o menu com todos,
   por assunto (JanelaModelos), para criar sem montar do zero e sem uma lista extensa na tela. */
import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CircleHelp, Flag, Plus } from 'lucide-react-native';

import { JanelaModelos, MODELO_LIVRE } from '@/components/metas/Modelos';
import { PreviaMetas } from '@/components/metas/Previa';
import { useDicas } from '@/dados/dicas';

import { Cartao, Cartoes, corDoCartao, Grupo, Linha, Vazio } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { useMetas, useMeus } from '@/dados/metas';
import type { Habito } from '@/dados/regras/habitos/base';
import { estadoDaMeta, NOME_DO_ESTADO, quandoDaMeta, sugeridos, type Fontes } from '@/dados/regras/metas';
import { hojeStr } from '@/lib/datas';
import type { Cor } from '@/tema/tokens';

export default function Metas() {
  const { metas, fontes } = useMetas();
  const { dados, eu } = useDados();
  const [modelo, setModelo] = useState<{ id?: string } | null>(null);
  const { nova } = useLocalSearchParams<{ nova?: string }>();
  useEffect(() => {
    if (nova) setModelo({ id: MODELO_LIVRE.id }); // o Meta da grade do Criar
  }, [nova]);
  /* a prévia (Gus, 31/10): na primeira vez que abre a seção, um exemplo de como fica; volta pela linha "Como funciona uma meta" */
  const { mostra, marcar } = useDicas();
  const [previa, setPrevia] = useState(false);
  const primeiraVez = mostra('previametas');
  const fecharPrevia = () => (setPrevia(false), primeiraVez && marcar('previametas'));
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
      {/* criar começa sempre pela criação em páginas; os modelos moram na primeira página dela */}
      <Grupo>
        <Linha titulo={metas.length ? 'Nova meta' : 'Criar minha primeira meta'} icone={Plus} aoTocar={() => setModelo({ id: MODELO_LIVRE.id })} />
        <Linha titulo="Como funciona uma meta" icone={CircleHelp} aoTocar={() => setPrevia(true)} />
      </Grupo>
      <JanelaModelos aberta={!!modelo} inicial={modelo?.id} meus={meus} sug={sug} aoFechar={() => setModelo(null)} />
      <PreviaMetas
        aberta={(previa || primeiraVez) && !modelo}
        primeira={!metas.length}
        aoFechar={fecharPrevia}
        aoCriar={() => (fecharPrevia(), setModelo({ id: MODELO_LIVRE.id }))}
      />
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
