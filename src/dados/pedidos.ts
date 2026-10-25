/* Os pedidos que esperam a sua resposta (regras em regras/pedidos.ts), com os dados de todas as áreas já carregados:
   nenhum pedido faz leitura própria no banco. */
import { useMemo } from 'react';

import { useCtxCasa } from './casa';
import { useDados } from './dados';
import { usePerfil } from './perfil';
import { useSequencia } from './pontos';
import { faltaParaRecuperar } from './regras/pontos';
import { barraDaSurpresa } from './regras/perfil';
import { pedidos, type Pedido } from './regras/pedidos';
import { pedidosRev } from './regras/revisao';
import { ligadoNa, telaDe } from './regras/telas';

export function usePedidos(visto: string): Pedido[] {
  const { dados } = useDados();
  const ctx = useCtxCasa();
  const { ctx: perfil, jogo } = usePerfil();
  const seq = useSequencia();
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
      visto,
      parados: dados.perfil.parados ?? [],
      paradoVisto: ligadoNa(telaDe(dados.perfil.telas, 'hoje'), 'focovisto', false),
    });
  }, [ctx, jogo, seq, perfil, dados, visto]);
}
