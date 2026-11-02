/* Metas (Gus, 30/10): o centro do menu. Cada meta grande ("Morar fora") é um cartão de número (o padrão de toda seção) com o %, a data
   e o passo de agora; tocar abre a página da meta. Criar é sempre em páginas (JanelaModelos → PaginaModelo), com os modelos na
   primeira; na primeira vez, a prévia "Como funciona" (Gus, 31/10). */
import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CircleHelp, Flag, Plus } from 'lucide-react-native';

import { JanelaModelos, MODELO_LIVRE } from '@/components/metas/Modelos';
import { PreviaMetas } from '@/components/metas/Previa';
import { useDicas } from '@/dados/dicas';

import { Cartao, Cartoes, corDoCartao, FiltroFichas, Grupo, Linha, Vazio } from '@/components/ui';
import { View } from 'react-native';
import { Tela } from '@/components/ui/Tela';
import { useDados } from '@/dados/dados';
import { useMetas, useMeus } from '@/dados/metas';
import type { Habito } from '@/dados/regras/habitos/base';
import { deQuemE, estadoDaMeta, naVistaDaMeta, NOME_DO_ESTADO, type VistaDasMetas, quandoDaMeta, sugeridos, type Fontes } from '@/dados/regras/metas';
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
  /* abre uma vez só: já fica marcada como vista ao abrir (Gus 02/11); o ? do alto e a linha reabrem */
  const primeiraVez = mostra('previametas');
  useEffect(() => {
    if (!primeiraVez) return;
    setPrevia(true);
    marcar('previametas');
  }, [primeiraVez, marcar]);
  const fecharPrevia = () => setPrevia(false);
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
  /* pessoais e da casa (Gus, 31/10): as fichas só aparecem morando junto */
  const [vista, setVista] = useState<VistaDasMetas>('todas');
  const junto = dados.membros.length > 1;
  const vistas = metas.filter(m => naVistaDaMeta(m, junto ? vista : 'todas'));
  return (
    <Tela titulo="Metas" ajuda={() => setPrevia(true)}>
      {metas.length && junto ? (
        <View className="mb-4">
          <FiltroFichas<VistaDasMetas>
            rotulo="Quais metas"
            opcoes={[
              ['todas', 'Todas'],
              ['minhas', 'Pessoais'],
              ['casa', 'Da casa'],
            ]}
            valor={vista}
            aoMudar={setVista}
          />
        </View>
      ) : null}
      {vistas.length ? (
        <Cartoes>
          {vistas.map((m, i) => (
            <CartaoMeta key={m.id} m={m} f={fontes} cor={corDoCartao(i)} de={deQuemE(m, junto)} />
          ))}
        </Cartoes>
      ) : metas.length ? (
        <Grupo>
          <Vazio
            icone={Flag}
            titulo={vista === 'casa' ? 'Nenhuma meta da casa ainda' : 'Nenhuma meta pessoal ainda'}
            texto={vista === 'casa' ? 'Uma meta da casa todo mundo vê, e cada passo pode ter quem faz.' : 'Uma meta pessoal só você vê.'}
          />
        </Grupo>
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
        {/* com metas na lista, o + flutuante cria (um caminho por tela, curadoria 01/11); a linha fica só para a primeira */}
        {metas.length ? null : <Linha titulo="Criar minha primeira meta" icone={Plus} aoTocar={() => setModelo({ id: MODELO_LIVRE.id })} />}
        <Linha titulo="Como funciona uma meta" icone={CircleHelp} aoTocar={() => setPrevia(true)} />
      </Grupo>
      <JanelaModelos aberta={!!modelo} inicial={modelo?.id} meus={meus} sug={sug} aoFechar={() => setModelo(null)} />
      <PreviaMetas
        aberta={previa && !modelo}
        primeira={!metas.length}
        aoFechar={fecharPrevia}
        aoCriar={() => (fecharPrevia(), setModelo({ id: MODELO_LIVRE.id }))}
      />
    </Tela>
  );
}

/* a meta no cartão de número padrão (o mesmo do Eu, da Casa e de Dinheiro), na largura toda: o %, a data com o estado do ritmo
   (o Strides pinta no ritmo ou atrás; atrás vai na cor quente) e o próximo passo */
function CartaoMeta({ m, f, cor, de }: { m: Habito; f: Fontes; cor: Cor; de: string | null }) {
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
      /* curadoria de espaço (01/11): o % com o estado na linha do número; o passo e de quem é, até quando, no pé, em cinza
         (na cor de destaque, o passo parecia um link) */
      unidade={NOME_DO_ESTADO[E.estado].toLowerCase()}
      detalhe={[E.agora ? `Passo ${E.agora.n} de ${E.agora.de}: ${E.agora.passo.titulo}` : '', [de, q?.ate].filter(Boolean).join(' · ')].filter(Boolean).join('\n') || undefined}
      pct={E.pct}
      aoTocar={() => router.push({ pathname: '/meta/[id]', params: { id: m.id } })}
      aria={`${m.title}${de ? `, ${de.toLowerCase()}` : ''}: ${pct}%, ${NOME_DO_ESTADO[E.estado]}`}
    />
  );
}
