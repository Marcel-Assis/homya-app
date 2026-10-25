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

export function usePedidos(visto: string): Pedido[] {
  const { dados } = useDados();
  const ctx = useCtxCasa();
  const { ctx: perfil, jogo } = usePerfil();
  const seq = useSequencia();
  const ch = useCtxHabitos();
  /* o ranking só no fim de semana (uma leitura por abertura, como o PWA) */
  const { liga } = useJogo();
  const fds = [0, 6].includes(new Date().getDay());
  const { D: ranking } = useRanking(liga && fds);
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
      semana: ch ? pedidoDaSemana(ch, dados.notasSemana, diaDeMarcar(telaDe(dados.perfil.telas, 'hoje')), [(dados.perfil.stats as { created_at?: string } | null)?.created_at]) : null,
      visto,
      parados: dados.perfil.parados ?? [],
      ranking: liga && fds ? ranking : null,
      paradoVisto: ligadoNa(telaDe(dados.perfil.telas, 'hoje'), 'focovisto', false),
    });
  }, [ctx, ch, jogo, seq, perfil, dados, visto, liga, fds, ranking]);
}
