/* As suas metas no Pessoal (Gus 02/11, no lugar do Dinheiro, que já tem aba e aparece no Hoje): o cartão padrão com a meta sua
   mais perto do prazo (morando junto, as Pessoais; sozinho(a), todas), o %, o estado do ritmo e o passo em que você está, como
   o cartão de Metas. O toque abre a meta; sem meta, o cartão ensina e abre Metas. */
import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { Flag } from 'lucide-react-native';

import { Cartao } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useMetas } from '@/dados/metas';
import { estadoDaMeta, naVistaDaMeta, NOME_DO_ESTADO } from '@/dados/regras/metas';
import { hojeStr } from '@/lib/datas';
import type { Cor } from '@/tema/tokens';

export function CartaoMetas({ cor, largo }: { cor: Cor; largo?: boolean }) {
  const { dados } = useDados();
  const { metas, fontes } = useMetas();
  const router = useRouter();
  const junto = dados.membros.length > 1;
  const R = useMemo(() => {
    const hoje = hojeStr();
    const minhas = metas
      .filter(m => !junto || naVistaDaMeta(m, 'minhas'))
      .map(m => ({ m, E: estadoDaMeta(m, fontes, hoje) }))
      .filter(x => x.E.estado !== 'feita')
      .sort((a, b) => (a.m.due ?? '9999').localeCompare(b.m.due ?? '9999'));
    return { x: minhas[0] ?? null, n: minhas.length };
  }, [metas, fontes, junto]);

  if (!R.x)
    return (
      <Cartao
        nome="Metas"
        icone={Flag}
        cor={cor}
        largo={largo}
        unidade="Nenhuma ainda"
        detalhe="Junte hábitos e tarefas num objetivo com data"
        aoTocar={() => router.navigate('/metas')}
        aria="Metas: nenhuma ainda. Abrir Metas"
      />
    );
  const { m, E } = R.x;
  const pct = Math.round(E.pct * 100);
  return (
    <Cartao
      nome={m.title}
      icone={Flag}
      cor={cor}
      largo={largo}
      numero={`${pct}%`}
      unidade={NOME_DO_ESTADO[E.estado].toLowerCase()}
      detalhe={E.agora ? E.agora.passo.titulo : undefined}
      tomDetalhe="suave"
      pct={E.pct}
      aoTocar={() => router.push({ pathname: '/meta/[id]', params: { id: m.id } })}
      aria={`Sua meta ${m.title}: ${pct}%, ${NOME_DO_ESTADO[E.estado]}${E.agora ? `. Agora: ${E.agora.passo.titulo}` : ''}`}
    />
  );
}
