/* O resumo da Casa no alto (Gus 02/11: "o primeiro card sendo um resumo da seção, que nem as outras fazem"), no jeito da capa do
   Dinheiro: a casa (o emoji, o nome e quem mora; tocar abre o Editar casa) e, embaixo, quanto a casa está em dia, com a liga do mês
   ao lado (Gus 02/11: "pro usuário poder clicar"; tocar abre Pontos e prêmios › Liga). O desafio da semana fica em Pontos e prêmios. */
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';

import { CartaoDaCasa } from '@/components/casa/CartaoDaCasa';
import { Escudo } from '@/components/casa/Escudo';
import { Capa, Icone, Texto } from '@/components/ui';
import { useJogo, useRanking } from '@/dados/pontos';
import { numerosDaCasa, type CtxCasa } from '@/dados/regras/casa';
import { minhaCasa, nomeDaLiga, ptsDoMes } from '@/dados/regras/ligas';

export function ResumoDaCasa({ ctx, nome, comLiga }: { ctx: CtxCasa; nome: string; comLiga: boolean }) {
  const router = useRouter();
  const { liga } = useJogo();
  const { D } = useRanking(liga && comLiga);
  const N = numerosDaCasa(ctx);
  const atrasadas = N.atrasadas === 1 ? '1 tarefa atrasada' : `${N.atrasadas} tarefas atrasadas`;
  const me = D ? minhaCasa(D) : null;
  const lugar = D && D.public && me && (D.rows || []).length >= 2 && ptsDoMes(D) ? `${me.pos}º lugar` : 'no mês';
  /* as duas metades no mesmo molde (Gus 02/11: "a mesma altura/espaçamento entre as partes"): rótulo, número e detalhe, sem fundo;
     sem o placar, a metade da direita mostra as tarefas da casa de hoje, para não sobrar espaço vazio */
  const comALiga = liga && comLiga && !!D;
  return (
    <Capa className="mb-3">
      <CartaoDaCasa nome={nome} naCapa />
      <View className="-mx-5 my-4 h-px bg-border" />
      <View className="flex-row">
        <Metade
          rotulo="Em dia"
          valor={N.emDia == null ? '–' : `${Math.round(N.emDia * 100)}%`}
          detalhe={N.emDia == null ? 'nada a medir ainda' : N.atrasadas ? atrasadas : 'nada atrasado'}
          atrasado={!!N.atrasadas}
        />
        <View className="mx-4 w-px bg-border" />
        {comALiga ? (
          <Metade
            rotulo="Liga do mês"
            simbolo={<Escudo liga={D!.league} tamanho={30} />}
            valor={nomeDaLiga(D!.league)}
            detalhe={lugar}
            aoTocar={() => router.navigate({ pathname: '/casa/pontos', params: { aba: 'liga' } })}
            aria={`Liga ${nomeDaLiga(D!.league)}, ${lugar}. Tocar para ver a liga`}
          />
        ) : (
          <Metade
            rotulo="Hoje"
            valor={N.total ? `${N.feitas} de ${N.total}` : '0'}
            detalhe={N.total ? 'tarefas feitas' : 'nada para hoje'}
            aoTocar={() => router.navigate('/tarefas')}
            aria={`Hoje: ${N.feitas} de ${N.total} tarefas da casa feitas. Tocar para abrir Tarefas`}
          />
        )}
      </View>
    </Capa>
  );
}

/* uma metade do resumo: o rótulo em maiúsculas, o número (com o escudo antes, na liga) e uma linha de detalhe */
function Metade({ rotulo, valor, detalhe, atrasado, simbolo, aoTocar, aria }: { rotulo: string; valor: string; detalhe: string; atrasado?: boolean; simbolo?: ReactNode; aoTocar?: () => void; aria?: string }) {
  const corpo = (
    <>
      {/* o que se toca leva a setinha ao lado do rótulo (Gus 02/11), como as linhas que abrem algo */}
      <View className="flex-row items-center gap-1">
        <Texto estilo="rotulo" tom="suave" numberOfLines={1} className="shrink">
          {rotulo}
        </Texto>
        {aoTocar ? <Icone icone={ChevronRight} tamanho={14} cor="muted-foreground" /> : null}
      </View>
      <View className="h-10 flex-row items-center gap-2">
        {simbolo}
        <Texto estilo="numero" className="shrink text-capa-texto" numberOfLines={1}>
          {valor}
        </Texto>
      </View>
      <Texto estilo="detalhe" tom={atrasado ? 'atrasado' : 'suave'} numberOfLines={1}>
        {detalhe}
      </Texto>
    </>
  );
  if (!aoTocar) return <View className="flex-1">{corpo}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={aria} onPress={aoTocar} className="flex-1 active:opacity-70">
      {corpo}
    </Pressable>
  );
}
