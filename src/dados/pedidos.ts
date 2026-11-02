/* Os pedidos que esperam a sua resposta (regras em regras/pedidos.ts), com os dados de todas as áreas já carregados:
   nenhum pedido faz leitura própria no banco. */
import { useMemo } from 'react';

import { useCtxCasa } from './casa';
import { useDados } from './dados';
import { usePerfil } from './perfil';
import { useJogo, useRanking, useSequencia } from './pontos';
import { faltaParaRecuperar } from './regras/pontos';
import { barraDaSurpresa } from './regras/perfil';
import { pedidos, type Pedido } from './regras/pedidos';
import { pedidosRev } from './regras/revisao';
import { useCtxHabitos } from './habitos';
import { diaDeMarcar, pedidoDaSemana } from './regras/habitos/mes';
import { ligadoNa, telaDe } from './regras/telas';

type DadosDaSemana = ReturnType<typeof useDados>['dados'];
const semanaDoPedido = (ch: NonNullable<ReturnType<typeof useCtxHabitos>>, dados: DadosDaSemana) =>
  pedidoDaSemana(ch, dados.notasSemana, diaDeMarcar(telaDe(dados.perfil.telas, 'hoje')), [(dados.perfil.stats as { created_at?: string } | null)?.created_at]);

/* a semana que o pedido "Como foi sua semana?" pergunta (a que acabou, não a que começou): a página Sua semana abre nela,
   para a nota cair na semana certa e o pedido sair do sino e do Hoje. null = nenhum pedido aberto */
export function useSemanaParaMarcar(): string | null {
  const { dados } = useDados();
  const ch = useCtxHabitos();
  return useMemo(() => (ch ? (semanaDoPedido(ch, dados)?.w ?? null) : null), [ch, dados]);
}

export function usePedidos(visto: string): Pedido[] {
  const { dados } = useDados();
  const ctx = useCtxCasa();
  const { ctx: perfil, jogo } = usePerfil();
  const seq = useSequencia();
  const ch = useCtxHabitos();
  /* o ranking só nos 3 últimos dias do mês, quando a temporada vai fechar (uma leitura por abertura) */
  const { liga } = useJogo();
  const hj = new Date(),
    fimDoMes = new Date(hj.getFullYear(), hj.getMonth() + 1, 0).getDate() - hj.getDate() <= 2;
  const { D: ranking } = useRanking(liga && fimDoMes);
  return useMemo(() => {
    if (!ctx) return [];
    return pedidos({
      ctx,
      jogo,
      solo: dados.membros.length < 2,
      dinheiro: !(dados.perfil.ocultos || []).includes('bills'),
      missoes: dados.missoes,
      seq: seq ? { n: seq.n, falta: faltaParaRecuperar(ctx, ctx.eu, seq) } : null,
      notas: dados.notas,
      carros: dados.carros,
      abastecimentos: dados.abastecimentos,
      itensCarro: dados.itensCarro,
      surpresaPronta: !!perfil && barraDaSurpresa(perfil).pronta,
      filmes: dados.filmes,
      pessoasFilmes: dados.pessoasFilmes,
      revs: pedidosRev(dados.contas, dados.gastos, ctx.eu, id => dados.membros.find(m => m.user_id === id)?.display_name ?? 'Alguém'),
      semana: ch ? semanaDoPedido(ch, dados) : null,
      visto,
      parados: dados.perfil.parados ?? [],
      ranking: liga && fimDoMes ? ranking : null,
      paradoVisto: ligadoNa(telaDe(dados.perfil.telas, 'hoje'), 'focovisto', false),
    });
  }, [ctx, ch, jogo, seq, perfil, dados, visto, liga, fimDoMes, ranking]);
}
