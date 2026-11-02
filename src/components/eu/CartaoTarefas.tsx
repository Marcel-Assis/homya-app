/* As suas tarefas de hoje no Eu (Gus 01/11): um cartão, não um anel. O anel mede o que se repete com alvo (copos, sono,
   treino); a lista de tarefas muda todo dia e depende da casa, então fica num cartão ao lado das anotações. O número é quantas
   você fez hoje, de quantas eram suas para hoje (as que venceram contam); o detalhe, as atrasadas ou a próxima; o toque abre Tarefas. */
import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { ListChecks } from 'lucide-react-native';

import { Cartao } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { ehMinha, tarefasDeHoje } from '@/dados/regras/hoje';
import type { Cor } from '@/tema/tokens';

export function CartaoTarefas({ cor, largo }: { cor: Cor; largo?: boolean }) {
  const { dados, eu } = useDados();
  const router = useRouter();
  const R = useMemo(
    () => tarefasDeHoje(dados.tarefas, dados.conclusoes, eu ?? '', t => !!eu && ehMinha(t, eu, dados.membros)),
    [dados.tarefas, dados.conclusoes, dados.membros, eu],
  );
  const detalhe = R.atrasadas
    ? `${R.atrasadas} ${R.atrasadas === 1 ? 'atrasada' : 'atrasadas'}`
    : R.proxima
      ? `Próxima: ${R.proxima}`
      : R.total
        ? 'Tudo feito hoje'
        : 'Nada para hoje';
  return (
    <Cartao
      nome="Tarefas"
      icone={ListChecks}
      cor={cor}
      largo={largo}
      numero={String(R.feitas)}
      unidade={`de ${R.total} hoje`}
      detalhe={detalhe}
      tomDetalhe={R.atrasadas ? 'atrasado' : R.total && R.feitas === R.total ? 'feito' : 'suave'}
      pct={R.total ? R.feitas / R.total : 0}
      rotuloBarra={`${R.feitas} de ${R.total} tarefas feitas hoje`}
      aoTocar={() => router.push({ pathname: '/tarefas', params: { de: 'eu', ver: String(Date.now()) } })}
      aria={`Suas tarefas de hoje: ${R.feitas} de ${R.total} feitas. ${detalhe}`}
    />
  );
}
