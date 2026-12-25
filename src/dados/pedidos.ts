/* Os pedidos que esperam a sua resposta (regras em regras/pedidos.ts), com os dados de todas as áreas já carregados:
   nenhum pedido faz leitura própria no banco. */
import { useMemo } from 'react';

import { useCtxCasa } from './casa';
import { useLigaVista } from './liga';
import { useDados } from './dados';
import { useFinancas, usePerfil } from './perfil';
import { useJogo, useRanking, useSequencia } from './pontos';
import { faltaParaRecuperar, placarNaTela } from './regras/pontos';
import { pedidos, type Pedido } from './regras/pedidos';
import { pedidosRev } from './regras/revisao';
import { useCtxHabitos } from './habitos';
import { diaDeMarcar, pedidoDaSemana } from './regras/habitos/mes';
import { ligadoNa, telaDe } from './regras/telas';

/* o pedido "Como foi sua semana?" saiu (DEC-M-054); a regra fica para o histórico das notas já marcadas */
const SEMANA_MARCADA = false;
type DadosDaSemana = ReturnType<typeof useDados>['dados'];
const semanaDoPedido = (ch: NonNullable<ReturnType<typeof useCtxHabitos>>, dados: DadosDaSemana) =>
  pedidoDaSemana(ch, dados.notasSemana, diaDeMarcar(telaDe(dados.perfil.telas, 'hoje')), [(dados.perfil.stats as { created_at?: string } | null)?.created_at]);

/* a semana que o pedido "Como foi sua semana?" pergunta (a que acabou, não a que começou): a página Sua semana abre nela,
   para a nota cair na semana certa e o pedido sair do sino e do Hoje. null = nenhum pedido aberto */
export function useSemanaParaMarcar(): string | null {
  const { dados } = useDados();
  const ch = useCtxHabitos();
  return useMemo(() => (ch && SEMANA_MARCADA ? (semanaDoPedido(ch, dados)?.w ?? null) : null), [ch, dados]);
}

export function usePedidos(visto: string): Pedido[] {
  const { dados } = useDados();
  const ctx = useCtxCasa();
  const { jogo } = usePerfil();
  const seq = useSequencia();
  /* o ranking só nos 3 últimos dias do mês, quando a temporada vai fechar (uma leitura por abertura) */
  const { liga } = useJogo();
  const hj = new Date(),
    /* a temporada da liga é a semana (v236): sexta, sábado e domingo são os 3 últimos dias */
    fimDoMes = hj.getDay() === 0 || hj.getDay() >= 5;
  const { D: ranking } = useRanking(liga && fimDoMes);
  const fin = useFinancas();
  const ligaVista = useLigaVista();
  return useMemo(() => {
    if (!ctx) return [];
    return pedidos({
      ctx,
      jogo,
      placar: placarNaTela(jogo),
      solo: dados.membros.length < 2,
      dinheiro: fin,
      missoes: dados.missoes,
      seq: seq ? { n: seq.n, falta: faltaParaRecuperar(ctx, ctx.eu, seq) } : null,
      notas: dados.notas,
      carros: dados.carros,
      abastecimentos: dados.abastecimentos,
      itensCarro: dados.itensCarro,
      filmes: dados.filmes,
      pessoasFilmes: dados.pessoasFilmes,
      revs: pedidosRev(dados.contas, dados.gastos, ctx.eu, id => dados.membros.find(m => m.user_id === id)?.display_name ?? 'Alguém'),
      /* o pedido "Como foi sua semana?" saiu (Gus 06/12/2026, DEC-M-054): a semana agora vem escrita pela IA, na página Sua semana */
      semana: null,
      visto,
      parados: dados.perfil.parados ?? [],
      ranking: liga && fimDoMes ? ranking : null,
      ligaVista,
      paradoVisto: ligadoNa(telaDe(dados.perfil.telas, 'hoje'), 'focovisto', false),
    });
  }, [ctx, jogo, seq, dados, visto, liga, fimDoMes, ranking, fin, ligaVista]);
}
