/* O seu dinheiro no Pessoal (Gus 02/11): um cartão igual aos das anotações e das tarefas, com a pergunta de Dinheiro
   ("quanto falta pagar?") no recorte que o Dinheiro abre (morando junto, o Pessoal: o seu e a sua parte da casa; sozinho(a), tudo).
   O número é o que falta pagar no mês; o detalhe, a conta que venceu (em vermelho) ou a próxima a vencer; o toque abre o Dinheiro. */
import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { Wallet } from 'lucide-react-native';

import { Cartao } from '@/components/ui';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { aPagarDoMes, atrasadas, faltaPagar, semBolsosCriados, totalDoMes, type Vista } from '@/dados/regras/dinheiro';
import { textoVenceu, vencimento } from '@/dados/regras/hoje';
import { brl, curto, hojeStr, mesChave } from '@/lib/datas';
import type { Cor } from '@/tema/tokens';

export function CartaoDinheiro({ cor, largo }: { cor: Cor; largo?: boolean }) {
  const { dados, eu } = useDados();
  const d0 = useDadosDinheiro();
  const router = useRouter();
  const R = useMemo(() => {
    const euU = eu ?? '',
      hoje = hojeStr(),
      k = mesChave(),
      vista: Vista = dados.membros.length > 1 ? 'eu' : 'tudo';
    const d = vista === 'eu' ? semBolsosCriados(d0) : d0;
    const M = totalDoMes(d, k, euU, hoje, vista).M;
    const velhas = atrasadas(d, hoje, euU, vista),
      abertas = aPagarDoMes(d, M, euU, hoje);
    const F = faltaPagar(abertas, velhas, M.carroPrev);
    const venceu = velhas[0] ?? abertas.find(x => vencimento(x.c, x.k) < hoje);
    const proxima = abertas.find(x => vencimento(x.c, x.k) >= hoje);
    return {
      v: F.v,
      detalhe: venceu
        ? `${venceu.c.title} ${textoVenceu(vencimento(venceu.c, venceu.k), hoje)}`
        : proxima
          ? `${proxima.c.title} vence ${vencimento(proxima.c, proxima.k) === hoje ? 'hoje' : curto(vencimento(proxima.c, proxima.k))}`
          : F.n
            ? ''
            : 'Tudo pago este mês',
      atrasada: !!venceu,
      emDia: !F.n,
    };
  }, [d0, dados.membros.length, eu]);
  return (
    <Cartao
      nome="Dinheiro"
      icone={Wallet}
      cor={cor}
      largo={largo}
      numero={brl(R.v)}
      unidade="falta pagar"
      detalhe={R.detalhe || undefined}
      tomDetalhe={R.atrasada ? 'atrasado' : R.emDia ? 'feito' : 'suave'}
      aoTocar={() => router.navigate('/dinheiro')}
      aria={`Seu dinheiro: ${brl(R.v)} falta pagar neste mês. ${R.detalhe}`}
    />
  );
}
