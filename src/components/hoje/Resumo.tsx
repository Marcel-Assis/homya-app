/* O Resumo no fim do Hoje (Gus, 02/11): no lugar da linha do mercado, de "Suas tarefas" e do cartão da casa, uma linha por seção
   com o que espera você ali hoje (o texto em src/dados/regras/resumo-hoje.ts). O que pede resposta (o sino) e a surpresa do dia
   continuam no mesmo grupo, no fim. Cada linha abre a seção. */
import { useMemo } from 'react';
import { useRouter, type Href } from 'expo-router';
import { Bell, Flag, House, ListChecks, Repeat, ShoppingCart, Wallet, type LucideIcon } from 'lucide-react-native';

import { LinhaDaSurpresa, useBlocosDoHoje } from '@/components/hoje/Blocos';
import { useHojeDoDia } from '@/components/hoje/useHojeDoDia';
import { EtiquetaNovoLugar, Grupo, Linha, useNovoLugar } from '@/components/ui';
import { useDicas } from '@/dados/dicas';
import { useCtxCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useLugarNaLiga } from '@/dados/liga';
import { useMetas } from '@/dados/metas';
import { faltaEmTarefas, inicioDaSemana, jogoComecou, nomeDaLiga, placar, tarefasQueFaltam } from '@/dados/regras/casa';
import { aPagarDoMes, atrasadas as contasAtrasadas, faltaPagar, totalDoMes } from '@/dados/regras/dinheiro';
import { doDia } from '@/dados/regras/habitos';
import { meusAtivos, pedeHoje } from '@/dados/regras/habitos/progresso';
import { ehMinha, vencimento } from '@/dados/regras/hoje';
import { estadoDaMeta } from '@/dados/regras/metas';
import type { linhaDoMercado } from '@/dados/regras/hoje-mais';
import { linhasDoResumo, type SecaoDoResumo } from '@/dados/regras/resumo-hoje';
import { atrasadasDe } from '@/dados/regras/tarefas';
import { COR_DO_ASSUNTO } from '@/tema/tokens';
import { diaLocal, hojeStr, mesChave } from '@/lib/datas';

const ICONE: Record<SecaoDoResumo, LucideIcon> = { tarefas: ListChecks, habitos: Repeat, compras: ShoppingCart, dinheiro: Wallet, metas: Flag, casa: House };

export function ResumoDoHoje({ pedidos, abrirSino, mercado }: { pedidos: number; abrirSino: () => void; mercado: ReturnType<typeof linhaDoMercado> }) {
  const { dados, eu } = useDados();
  const { ctxH } = useHojeDoDia();
  const d = useDadosDinheiro();
  const ctx = useCtxCasa();
  const lugar = useLugarNaLiga();
  const { metas, fontes } = useMetas();
  const bloco = useBlocosDoHoje();
  const router = useRouter();
  /* "Suas tarefas" mudou de lugar (Tarefas saiu do menu): a etiqueta até o primeiro toque */
  const novoTarefas = useNovoLugar('dicatarefas');
  const { marcar: marcarDica } = useDicas();
  const ocultos = dados.perfil.ocultos || [];
  const sozinho = !!dados.casa.sozinho || dados.membros.length < 2;

  const linhas = useMemo(() => {
    if (!eu) return [];
    const hoje = hojeStr();
    const minhas = dados.tarefas.filter(t => t.status === 'open' && ehMinha(t, eu, dados.membros));
    /* os hábitos que pedem algo hoje, mais os que você já marcou hoje */
    const hs = ctxH && !ocultos.includes('goals') ? meusAtivos(ctxH).filter(g => !!doDia(g, ctxH) || pedeHoje(g, ctxH)) : null;
    /* Dinheiro: o seu (com mais gente na casa, o que é seu de pagar), como a capa de Dinheiro e o widget */
    let dinheiro = null;
    if (!ocultos.includes('bills')) {
      const vista = dados.membros.length > 1 ? 'eu' : 'tudo';
      const T = totalDoMes(d, mesChave(), eu, hoje, vista);
      const velhas = contasAtrasadas(d, hoje, eu, vista),
        abertas = aPagarDoMes(d, T.M, eu, hoje);
      const F = faltaPagar(abertas, velhas, T.M.carroPrev);
      const venc = abertas.map(x => vencimento(x.c, x.k));
      dinheiro = { falta: F.v, contas: F.n, hoje: venc.filter(v => v === hoje).length, atrasadas: velhas.length + venc.filter(v => v < hoje).length };
    }
    /* a Casa: o prêmio ou o desafio (com os pontos), senão a liga; morando sozinho(a), a Sua semana */
    let casa = null;
    if (bloco('casa')) {
      if (sozinho) {
        const ws = inicioDaSemana(hoje);
        const n = dados.conclusoes.filter(c => c.user_id === eu && diaLocal(c.completed_at) >= ws).length;
        casa = { titulo: 'Sua semana', valor: `${n} ${n === 1 ? 'feita' : 'feitas'}` };
      } else if (ctx) {
        const jogo = !ocultos.includes('game');
        const P = jogo && jogoComecou(ctx) ? placar(ctx) : null;
        const premio = ctx.info.premio;
        const valor = P
          ? premio && ctx.info.modoPremio !== 'winner'
            ? P.falta
              ? faltaEmTarefas(tarefasQueFaltam(ctx, P.falta))
              : 'prêmio liberado'
            : `${P.total} de ${P.meta} pts`
          : lugar && ctx.info.liga != null
            ? `${lugar}º na Liga ${nomeDaLiga(ctx.info.liga)}`
            : '';
        casa = { titulo: 'Casa', valor };
      }
    }
    const ms = metas.filter(m => m.created_by === eu || !m.private).map(m => estadoDaMeta(m, fontes, hoje).estado);
    return linhasDoResumo({
      tarefas: { abertas: minhas.length, atrasadas: atrasadasDe(minhas, hoje, eu, dados.membros).length },
      habitos: hs ? { de: hs.length, feitos: hs.filter(g => !pedeHoje(g, ctxH!)).length } : null,
      compras: bloco('mercado')
        ? { itens: dados.compras.filter(i => !i.checked).length, hoje: mercado?.titulo === 'Mercado hoje', alerta: mercado?.estado === 'atrasado' ? mercado.detalhe[0] : '' }
        : null,
      dinheiro,
      metas: { ativas: ms.filter(e => e !== 'feita').length, atras: ms.filter(e => e === 'atrás').length },
      casa,
    });
  }, [dados, eu, ctxH, d, ctx, lugar, metas, fontes, sozinho, ocultos.join(), bloco, mercado]); // eslint-disable-line react-hooks/exhaustive-deps

  const ROTA: Record<SecaoDoResumo, Href> = {
    tarefas: '/tarefas',
    habitos: '/eu',
    compras: '/compras',
    dinheiro: '/dinheiro',
    metas: '/metas',
    casa: sozinho ? '/eu/semana' : '/casa',
  };
  const COR = { tarefas: COR_DO_ASSUNTO.tarefa, habitos: COR_DO_ASSUNTO.habito, compras: COR_DO_ASSUNTO.mercado, dinheiro: COR_DO_ASSUNTO.conta, metas: COR_DO_ASSUNTO.tarefa, casa: COR_DO_ASSUNTO.casa };
  if (!linhas.length && !pedidos) return null;
  return (
    <Grupo rotulo="Resumo">
      {linhas.map(l => (
        <Linha
          key={l.k}
          icone={ICONE[l.k]}
          cor={COR[l.k]}
          titulo={l.titulo}
          valor={l.valor || undefined}
          alerta={l.alerta}
          direita={l.k === 'tarefas' && novoTarefas ? <EtiquetaNovoLugar /> : null}
          aoTocar={() => (l.k === 'tarefas' && novoTarefas && marcarDica('dicatarefas'), router.navigate(ROTA[l.k]))}
        />
      ))}
      {pedidos ? <Linha icone={Bell} titulo="Para você responder" valor={String(pedidos)} aoTocar={abrirSino} /> : null}
      {/* a surpresa do dia, para todo mundo saber que existe (Gus, 01/11) */}
      <LinhaDaSurpresa />
    </Grupo>
  );
}
