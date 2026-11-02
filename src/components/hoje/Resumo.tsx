/* O Resumo do Hoje (Gus, 02/11; no alto por padrão, ou no fim): no lugar da linha do mercado, de "Suas tarefas" e do cartão da casa, um cartão por seção
   com o que espera você ali hoje (o texto em src/dados/regras/resumo-hoje.ts) e o do que pede resposta (abre o sino). Cada cartão
   abre a seção. O "Editar resumo" no pé escolhe quais cartões, a ordem e onde o Resumo fica (por pessoa, regras/atalhos.ts). */
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Bell, Flag, House, ListChecks, Repeat, ShoppingCart, SlidersHorizontal, Wallet, type LucideIcon } from 'lucide-react-native';

import { useHojeDoDia } from '@/components/hoje/useHojeDoDia';
import { AcaoNoPe, Cartao, Cartoes, corDoCartao, Divisoria, Grupo, Janela, LinhaChave, ListaOrdenar, Segmentado, useNovoLugar } from '@/components/ui';
import { aVistaNaSecao, CARTOES_DO_HOJE, chaveDoAtalho, comOrdemNaSecao, ligadoNaSecao, naOrdemDaSecao, nomeDoAtalho, type CartaoDoHoje } from '@/dados/regras/atalhos';
import { RESUMO_NO_ALTO } from '@/dados/regras/telas';
import { useTela } from '@/dados/telas';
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
import { cartoesDoResumo, type EntradaDoResumo, type SecaoDoResumo } from '@/dados/regras/resumo-hoje';
import { atrasadasDe } from '@/dados/regras/tarefas';
import { diaLocal, hojeStr, mesChave } from '@/lib/datas';

const ICONE: Record<SecaoDoResumo, LucideIcon> = { tarefas: ListChecks, habitos: Repeat, compras: ShoppingCart, dinheiro: Wallet, metas: Flag, casa: House };

export function ResumoDoHoje({ pedidos, abrirSino, mercado }: { pedidos: number; abrirSino: () => void; mercado: ReturnType<typeof linhaDoMercado> }) {
  const { dados, eu } = useDados();
  const { ctxH } = useHojeDoDia();
  const d = useDadosDinheiro();
  const ctx = useCtxCasa();
  const lugar = useLugarNaLiga();
  const { metas, fontes } = useMetas();
  const tela = useTela('hoje');
  const [editar, setEditar] = useState(false);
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
    let casa: EntradaDoResumo['casa'] = null;
    {
      if (sozinho) {
        const ws = inicioDaSemana(hoje);
        const n = dados.conclusoes.filter(c => c.user_id === eu && diaLocal(c.completed_at) >= ws).length;
        casa = { titulo: 'Sua semana', numero: String(n), unidade: n === 1 ? 'feita' : 'feitas', detalhe: 'nesta semana' };
      } else if (ctx) {
        const jogo = !ocultos.includes('game');
        const P = jogo && jogoComecou(ctx) ? placar(ctx) : null;
        const premio = ctx.info.premio;
        casa = P
          ? {
              titulo: 'Casa',
              numero: String(P.total),
              unidade: `de ${P.meta} pts`,
              pct: P.total / (P.meta || 1),
              detalhe: premio && ctx.info.modoPremio !== 'winner' ? (P.falta ? faltaEmTarefas(tarefasQueFaltam(ctx, P.falta)) : 'prêmio liberado') : 'desafio da semana',
            }
          : lugar && ctx.info.liga != null
            ? { titulo: 'Casa', numero: `${lugar}º`, unidade: `na Liga ${nomeDaLiga(ctx.info.liga)}` }
            : { titulo: 'Casa', unidade: dados.casa.nome || 'Ver a casa' };
      }
    }
    const ms = metas.filter(m => m.created_by === eu || !m.private).map(m => estadoDaMeta(m, fontes, hoje).estado);
    return cartoesDoResumo({
      tarefas: { abertas: minhas.length, atrasadas: atrasadasDe(minhas, hoje, eu, dados.membros).length },
      habitos: hs ? { de: hs.length, feitos: hs.filter(g => !pedeHoje(g, ctxH!)).length } : null,
      compras: { itens: dados.compras.filter(i => !i.checked).length, hoje: mercado?.titulo === 'Mercado hoje', alerta: mercado?.estado === 'atrasado' ? mercado.detalhe[0] : '' },
      dinheiro,
      metas: { ativas: ms.filter(e => e !== 'feita').length, atras: ms.filter(e => e === 'atrás').length },
      casa,
    });
  }, [dados, eu, ctxH, d, ctx, lugar, metas, fontes, sozinho, ocultos.join(), mercado]); // eslint-disable-line react-hooks/exhaustive-deps

  const ROTA: Record<SecaoDoResumo, Href> = {
    tarefas: '/tarefas',
    habitos: '/eu',
    compras: '/compras',
    dinheiro: '/dinheiro',
    metas: '/metas',
    casa: sozinho ? '/eu/semana' : '/casa',
  };
  /* os cartões que existem agora, na ordem e com as escolhas da pessoa (Editar do Resumo) */
  const existem: CartaoDoHoje[] = [...linhas.map(l => l.k), ...(pedidos ? (['responder'] as const) : [])];
  const aVista = aVistaNaSecao(tela.cfg, CARTOES_DO_HOJE, existem);
  const todos = CARTOES_DO_HOJE.defs.map(a => a[0]);
  const n = aVista.length;
  const alto = tela.ligado(RESUMO_NO_ALTO[0], RESUMO_NO_ALTO[2]);
  return (
    <>
      <Divisoria titulo="Resumo" />
      {n ? (
        <Cartoes className="mb-0">
          {aVista.map((k, i) => {
            const largo = i === n - 1 && n % 2 === 1;
            if (k === 'responder')
              return (
                <Cartao
                  key={k}
                  nome="Responder"
                  icone={Bell}
                  cor={corDoCartao(i)}
                  numero={String(pedidos)}
                  unidade={pedidos === 1 ? 'pedido' : 'pedidos'}
                  detalhe="esperam você"
                  largo={largo}
                  aoTocar={abrirSino}
                />
              );
            const l = linhas.find(x => x.k === k)!;
            return (
              <Cartao
                key={k}
                nome={l.titulo}
                icone={ICONE[l.k]}
                cor={corDoCartao(i)}
                numero={l.numero}
                unidade={l.unidade}
                detalhe={l.detalhe}
                tomDetalhe={l.alerta ? 'atrasado' : 'suave'}
                pct={l.pct}
                largo={largo}
                aoTocar={() => (l.k === 'tarefas' && novoTarefas && marcarDica('dicatarefas'), router.navigate(ROTA[l.k]))}
              />
            );
          })}
        </Cartoes>
      ) : null}
      {/* a ação no pé do bloco (nunca ao lado do título): quais cartões, a ordem e onde o Resumo fica */}
      <View className="mb-6">
        <AcaoNoPe titulo="Editar resumo" icone={SlidersHorizontal} aoTocar={() => setEditar(true)} />
      </View>
      <Janela aberta={editar} titulo="Resumo" aoFechar={() => setEditar(false)}>
        <Grupo rotulo="Onde fica">
          <View className="p-2">
            <Segmentado
              rotulo="Onde fica o Resumo"
              opcoes={[
                ['alto', 'No alto'],
                ['fim', 'No fim'],
              ]}
              valor={alto ? 'alto' : 'fim'}
              aoMudar={v => tela.trocar(RESUMO_NO_ALTO[0], v === 'alto', RESUMO_NO_ALTO[2])}
            />
          </View>
        </Grupo>
        {aVista.length > 1 ? (
          <Grupo rotulo="Ordem" nota="Arraste pela alça para mudar a ordem.">
            <ListaOrdenar
              itens={aVista.map(k => ({ id: k, titulo: nomeDoAtalho(CARTOES_DO_HOJE, k) }))}
              aoMudar={ids =>
                tela.gravar(comOrdemNaSecao(tela.cfg, CARTOES_DO_HOJE, [...(ids as CartaoDoHoje[]), ...naOrdemDaSecao(tela.cfg, CARTOES_DO_HOJE, todos).filter(k => !ids.includes(k))]))
              }
            />
          </Grupo>
        ) : null}
        <Grupo rotulo="Cartões" nota="Só muda para você, em todos os seus aparelhos.">
          {naOrdemDaSecao(tela.cfg, CARTOES_DO_HOJE, todos).map(k => (
            <LinhaChave
              key={k}
              icone={k === 'responder' ? Bell : ICONE[k]}
              titulo={nomeDoAtalho(CARTOES_DO_HOJE, k)}
              ligado={ligadoNaSecao(tela.cfg, CARTOES_DO_HOJE, k)}
              aoMudar={v => tela.trocar(chaveDoAtalho(CARTOES_DO_HOJE, k), v, true)}
            />
          ))}
        </Grupo>
      </Janela>
    </>
  );
}
