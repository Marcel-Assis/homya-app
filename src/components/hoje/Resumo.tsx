/* O Resumo do Hoje (Gus, 02/11; no fim por padrão, ou no alto): no lugar da linha do mercado, de "Suas tarefas" e do cartão da casa, um cartão por seção
   com o que espera você ali hoje (o texto em src/dados/regras/resumo-hoje.ts) e o do que pede resposta (abre o sino). Cada cartão
   abre a seção. O "Editar resumo" no pé escolhe quais cartões, a ordem e onde o Resumo fica (por pessoa, regras/atalhos.ts). */
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { Bell, CalendarDays, House, ListChecks, Repeat, ShoppingCart, Wallet, type LucideIcon } from 'lucide-react-native';

import { useHojeDoDia } from '@/components/hoje/useHojeDoDia';
import { Botao, Cartao, Cartoes, corDoCartao, Divisoria, Grupo, LinhaChave, ListaOrdenar, Segmentado, useNovoLugar } from '@/components/ui';
import { aVistaNaSecao, CARTOES_DO_HOJE, chaveDoAtalho, comOrdemNaSecao, ligadoNaSecao, naOrdemDaSecao, nomeDoAtalho, type CartaoDoHoje } from '@/dados/regras/atalhos';
import { RESUMO_NO_ALTO } from '@/dados/regras/telas';
import { useTela } from '@/dados/telas';
import { useDicas } from '@/dados/dicas';
import { useCtxCasa } from '@/dados/casa';
import { useDados } from '@/dados/dados';
import { useSessao } from '@/dados/sessao';
import { contarPlanosAtivos, useRevisaoPlanos, type PainelPlanosHoje } from '@/dados/planosPessoais';
import type { DestinoPlano } from '@/dados/regras/planosPessoais';
import { JanelaPlanoPessoal } from '@/components/rotina/JanelaPlanoPessoal';
import { useDadosDinheiro } from '@/dados/dinheiro';
import { useLugarNaLiga } from '@/dados/liga';
import { faltaEmTarefas, inicioDaSemana, jogoComecou, nomeDaLiga, placar, tarefasQueFaltam } from '@/dados/regras/casa';
import { aPagarDoMes, atrasadas as contasAtrasadas, faltaPagar, totalDoMes } from '@/dados/regras/dinheiro';
import { doDia } from '@/dados/regras/habitos';
import { meusAtivos, pedeHoje } from '@/dados/regras/habitos/progresso';
import { ehMinha, vencimento } from '@/dados/regras/hoje';
import type { linhaDoMercado } from '@/dados/regras/hoje-mais';
import { cartoesDoResumo, type EntradaDoResumo, type SecaoDoResumo } from '@/dados/regras/resumo-hoje';
import { atrasadasDe } from '@/dados/regras/tarefas';
import { diaLocal, hojeStr, mesChave } from '@/lib/datas';

const ICONE: Record<SecaoDoResumo, LucideIcon> = { tarefas: ListChecks, habitos: Repeat, compras: ShoppingCart, dinheiro: Wallet, casa: House };

export function ResumoDoHoje({ pedidos, abrirSino, mercado, painelPlanos }: { pedidos: number; abrirSino: () => void; mercado: ReturnType<typeof linhaDoMercado>; painelPlanos?:PainelPlanosHoje|null }) {
  const { dados, eu } = useDados();
  const { ctxH } = useHojeDoDia();
  const d = useDadosDinheiro();
  const ctx = useCtxCasa();
  const lugar = useLugarNaLiga();
  const tela = useTela('hoje');
  const router = useRouter();
  /* "Suas tarefas" mudou de lugar (Tarefas saiu do menu): a etiqueta até o primeiro toque */
  const novoTarefas = useNovoLugar('dicatarefas');
  const { sessao } = useSessao();
  const owner=sessao?.user.id;
  const revisaoPlanos=useRevisaoPlanos(owner);
  const [planos,setPlanos]=useState<{owner:string;n:number}|null>(null);
  const [janela,setJanela]=useState<{owner:string;destino:DestinoPlano}|null>(null);
  const [reler,setReler]=useState(0);
  // Os sinais de invalidação integram a identidade da consulta, sem mudar seu dono.
  const consultaPlanos=useMemo(()=>({owner,tentativa:reler,revisao:revisaoPlanos}),[owner,reler,revisaoPlanos]);
  useFocusEffect(useCallback(()=>{
    let vivo=true;
    const {owner:donoConsulta}=consultaPlanos;
    if(donoConsulta){contarPlanosAtivos(donoConsulta).then(n=>{if(vivo){setPlanos({owner:donoConsulta,n});}}).catch(()=>{if(vivo){setPlanos(null);}});}
    return()=>{vivo=false;};
  },[consultaPlanos]));
  const ativos=painelPlanos?.ativos??(planos?.owner===owner?(planos?.n??0):0);
  const progresso=painelPlanos?.resumo;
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
    return cartoesDoResumo({
      tarefas: { abertas: minhas.length, atrasadas: atrasadasDe(minhas, hoje, eu, dados.membros).length },
      habitos: hs ? { de: hs.length, feitos: hs.filter(g => !pedeHoje(g, ctxH!)).length } : null,
      compras: { itens: dados.compras.filter(i => !i.checked).length, hoje: mercado?.titulo === 'Mercado hoje', alerta: mercado?.estado === 'atrasado' ? mercado.detalhe[0] : '' },
      dinheiro,
      casa,
    });
  }, [dados, eu, ctxH, d, ctx, lugar, sozinho, ocultos.join(), mercado]); // eslint-disable-line react-hooks/exhaustive-deps

  const ROTA: Record<SecaoDoResumo, Href> = {
    tarefas: '/tarefas',
    habitos: '/eu',
    compras: '/compras',
    dinheiro: '/dinheiro',
    casa: sozinho ? '/eu/semana' : '/casa',
  };
  /* os cartões que existem agora, na ordem e com as escolhas da pessoa (Editar do Resumo) */
  const existem: CartaoDoHoje[] = [...linhas.map(l => l.k), ...(pedidos ? (['responder'] as const) : []), ...(ativos ? (['planos'] as const) : [])];
  const aVista = aVistaNaSecao(tela.cfg, CARTOES_DO_HOJE, existem);
  const n = aVista.length;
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
            if(k==='planos'){return <Cartao key={k} nome={painelPlanos?.unicoNome??'Planos pessoais'} icone={CalendarDays} cor={corDoCartao(i)} numero={progresso?.atividades?progresso.feitas+'/'+progresso.atividades:String(ativos)} unidade={progresso?.atividades?'marcadas':ativos===1?'plano ativo':'planos ativos'} detalhe={progresso?(progresso.numeroDia?'Dia '+progresso.numeroDia+(progresso.duracao?' de '+progresso.duracao:'')+' · ':'')+[painelPlanos?.tipoDia,progresso.fase,progresso.registrados+'/'+progresso.indicadores+' indicadores'].filter(Boolean).join(' · '):'Acompanhar hoje'} pct={progresso?.atividades?progresso.feitas/progresso.atividades:undefined} largo={largo} aoTocar={()=>{if(owner){setJanela({owner,destino:{secao:'dia'}});}}}/>;}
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
      {owner&&aVista.includes('planos')&&ativos>0?<View className="flex-row flex-wrap gap-2"><Botao titulo="Check-in" pequeno tipo="contorno" onPress={()=>setJanela({owner,destino:{secao:'indicadores'}})}/><Botao titulo="Evolução" pequeno tipo="contorno" onPress={()=>setJanela({owner,destino:{secao:'hist'}})}/><Botao titulo="Gerenciar planos" pequeno tipo="texto" onPress={()=>setJanela({owner,destino:{secao:'ajustes'}})}/></View>:null}
      {owner&&janela?.owner===owner?<JanelaPlanoPessoal key={owner} aberta planoInicial={painelPlanos?.unicoId??undefined} destinoInicial={janela.destino} aoFechar={()=>{setJanela(null);setReler(n=>n+1);}}/>:null}
    </>
  );
}

/* quais cartões, a ordem e onde o Resumo fica: na página Personalizar › Hoje (projeto de UX, Gus 12/11; antes "Editar resumo" no pé) */
export function EscolherResumo() {
  const tela = useTela('hoje');
  const todos = CARTOES_DO_HOJE.defs.map(a => a[0]);
  const aVista = aVistaNaSecao(tela.cfg, CARTOES_DO_HOJE, todos);
  const alto = tela.ligado(RESUMO_NO_ALTO[0], RESUMO_NO_ALTO[2]);
  return (
    <>
    <Grupo rotulo="Onde fica o Resumo">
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
      <Grupo rotulo="Ordem do Resumo" nota="Arraste pela alça para mudar a ordem.">
        <ListaOrdenar
          itens={aVista.map(k => ({ id: k, titulo: nomeDoAtalho(CARTOES_DO_HOJE, k) }))}
          aoMudar={ids =>
            tela.gravar(comOrdemNaSecao(tela.cfg, CARTOES_DO_HOJE, [...(ids as CartaoDoHoje[]), ...naOrdemDaSecao(tela.cfg, CARTOES_DO_HOJE, todos).filter(k => !ids.includes(k))]))
          }
        />
      </Grupo>
    ) : null}
    <Grupo rotulo="Cartões do Resumo" nota="Só muda para você, em todos os seus aparelhos.">
      {naOrdemDaSecao(tela.cfg, CARTOES_DO_HOJE, todos).map(k => (
        <LinhaChave
          key={k}
          icone={k === 'responder' ? Bell : k === 'planos' ? CalendarDays : ICONE[k]}
          titulo={nomeDoAtalho(CARTOES_DO_HOJE, k)}
          ligado={ligadoNaSecao(tela.cfg, CARTOES_DO_HOJE, k)}
          aoMudar={v => tela.trocar(chaveDoAtalho(CARTOES_DO_HOJE, k), v, true)}
        />
      ))}
    </Grupo>
    </>
  );
}
