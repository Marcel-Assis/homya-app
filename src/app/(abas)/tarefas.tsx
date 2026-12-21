/* Tarefas: o que tem para fazer, de hoje em diante (a aba tasks do PWA, js/tasks.js). No alto, as abas Hoje · Todas · Semana · Mês e, morando
   junto, Seu › Da casa › Tudo à direita delas (abre no Seu, como Finanças). A lista por dia: o que venceu, hoje, amanhã, os próximos dias pelo
   nome e o resto em "Depois", com os compromissos e a ida ao mercado no alto do dia; o círculo conclui com Desfazer e o nome abre a tarefa. As feitas hoje ficam recolhidas no fim. */
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CalendarDays, ClipboardList, ListChecks, ShoppingCart, Timer } from 'lucide-react-native';

import { useCriarDireto } from '@/components/CriarJanela';
import { TarefasDoParado } from '@/components/casa/Parado';
import { VistaMes, VistaSemana } from '@/components/tarefas/Agenda';
import { JanelaProjetos } from '@/components/tarefas/Projetos';
import { JanelaCompromisso, type AlvoCompromisso } from '@/components/tarefas/JanelaCompromisso';
import { JanelaTarefa, type AlvoTarefa } from '@/components/tarefas/JanelaTarefa';
import { LinhaAtrasadas } from '@/components/tarefas/LinhaAtrasadas';
import { PassosDaTarefa } from '@/components/tarefas/LinhaBloco';
import { useAcoesDaTarefa } from '@/components/tarefas/acoes';
import { useTarefas } from '@/dados/tarefas';
import { AbasSeda, Barras, Grupo, Linha, LinhaItem, Vazio, Troca, useAviso } from '@/components/ui';
import { Tela } from '@/components/ui/Tela';
import { textoDoTempo, useCronometro } from '@/dados/cronometro';
import { useDados } from '@/dados/dados';
import { acompanhamentoDeTarefas, agrupar, atrasadasDe, comExtras, detalheDaTarefa, diaCurto, filtrar, porDia, quandoVolta, type Filtro, type GrupoComExtras } from '@/dados/regras/tarefas';
import { proximaIda } from '@/dados/regras/compras';
import { projetosDe } from '@/dados/regras/projetos';
import { blocosDoHoje, venceu, type Compromisso, type Tarefa } from '@/dados/regras/hoje';
import { PreviaPlus } from '@/components/eu/Plus';
import { diaFalado, diaLocal, hojeStr, hora } from '@/lib/datas';
import { LinhaDaMya } from '@/components/seda/CartaoSugestaoIA';

/* em "Próximos dias", o dia vai no detalhe, junto da hora ("sáb 15h"); fica no máximo duas coisas na linha */
function comDia(grupo: string, t: Tarefa, partes: string[]) {
  if (grupo !== 'proximos') return partes;
  const d = diaCurto(t.due_date);
  return t.due_time ? [`${d} ${partes[0]}`, ...partes.slice(1)] : [d, ...partes].slice(0, 2);
}

const DE_QUEM: Record<Filtro, string> = { seu: 'Só as suas', casa: 'As da casa', tudo: 'De todos' };
const PROXIMO_DE_QUEM: Record<Filtro, Filtro> = { seu: 'casa', casa: 'tudo', tudo: 'seu' };

export default function Tarefas() {
  const { de, abrir: abrirPagina, ver, como, t: toque, pessoal, tarefa } = useLocalSearchParams<{ de?: string; abrir?: string; ver?: string; como?: string; t?: string; pessoal?: string; tarefa?: string }>();
  const { dados, eu, concluir, feita, desconcluir } = useDados();
  const { moverAtrasadas } = useTarefas();
  const aviso = useAviso();
  const criar = useCriarDireto();
  const acoes = useAcoesDaTarefa();
  const [vista, setVista] = useState<'lista' | 'semana' | 'mes'>('lista');
  const [filtro, setFiltro] = useState<Filtro>('seu');
  /* Quando: Hoje mostra só o que venceu e o de hoje, com as feitas de hoje riscadas (Gus 02/11) */
  const [quando, setQuando] = useState<'hoje' | 'tudo'>('tudo');
  const [alvo, setAlvo] = useState<AlvoTarefa>(null);
  const [comp, setComp] = useState<AlvoCompromisso>(null);
  const [projetos, setProjetos] = useState(false);
  useEffect(() => {
    if (de === 'casa') setFiltro('tudo'); // a linha Tarefas da Casa conta as de todos
  }, [de]);
  /* o cartão Tarefas do Pessoal abre a Lista com as suas, onde o grupo Atrasadas vem no alto (Gus 02/11: a aba guardava o Dia ou
     o Mês e as atrasadas não apareciam); ver muda a cada toque, para valer de novo com a aba já aberta */
  useEffect(() => {
    if (!ver) return;
    setVista('lista');
    setFiltro('seu');
  }, [ver]);
  /* a ficha Agenda do Hoje abre o Mês (Gus 16/11); t muda a cada toque, para valer de novo com a aba já aberta. O Dia saiu (Gus 16/11):
     o dia em linha do tempo é o Hoje, e outro dia se vê tocando nele no Mês */
  useEffect(() => {
    if (como === 'semana') setVista('semana');
    else if (como === 'mes' || como === 'dia') setVista('mes');
  }, [como, toque]);
  /* a tarefa marcada no widget há mais de 7 dias (src/widgets/marcadas.ts): abre a janela dela, onde se escolhe o dia em que foi feita */
  const tarefaDoWidget = tarefa ? dados.tarefas.find(x => x.id === tarefa) : undefined;
  useEffect(() => {
    if (tarefaDoWidget) setAlvo({ t: tarefaDoWidget });
  }, [tarefaDoWidget?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (abrirPagina === 'projetos') setProjetos(true); // do atalho que leva aos projetos
    else if (abrirPagina === 'tarefa') setAlvo({ t: null }); // da grade do Criar
    else if (abrirPagina === 'compromisso') setComp({ e: null });
  }, [abrirPagina]);
  const nProjetos = eu ? projetosDe(dados.habitos, eu).filter(g => g.status === 'active').length : 0;
  const [dia, setDia] = useState(hojeStr());
  const crono = useCronometro(true);
  const tCrono = crono ? dados.tarefas.find(t => t.id === crono.tarefa && t.status === 'open') : null;
  const hoje = hojeStr();
  const junto = dados.membros.length > 1;
  const minhas = useMemo(() => (eu ? filtrar(dados.tarefas, junto ? filtro : 'tudo', eu, dados.membros) : []), [dados.tarefas, dados.membros, eu, filtro, junto]);
  const juntas = useMemo(() => agrupar(minhas), [minhas]);
  const router = useRouter();
  const nLista = dados.compras.filter(c => !c.checked).length;
  const ida = proximaIda(dados.mercado, hoje);
  const grupos = useMemo(
    () => comExtras(porDia(juntas.soltas, hoje, juntas.dentro), filtro === 'casa' ? dados.compromissos.filter(e => !e.private) : dados.compromissos, { dia: ida, hora: dados.mercado.hora, n: nLista }, hoje, eu ?? ''),
    [juntas, hoje, dados.compromissos, ida, dados.mercado.hora, nLista, eu, filtro],
  );
  const abrir = { tarefa: (t: Tarefa | null, d?: string) => setAlvo({ t, dia: d }), compromisso: (e: Compromisso | null, d?: string) => setComp({ e, dia: d }), filme: (id: string) => router.navigate({ pathname: '/casa/filme/[id]', params: { id } }), habito: (id: string) => router.navigate({ pathname: '/habito/[id]', params: { id } }) };
  /* as de dentro já feitas hoje por qualquer pessoa da casa, riscadas dentro da mãe, como no Hoje */
  const feitasDentro = useMemo(() => new Map(eu ? blocosDoHoje(dados, eu, hoje).blocos.map(b => [b.mae.id, b.feitas]) : []), [dados, eu, hoje]);
  /* as suas feitas hoje ficam riscadas no fim do grupo Hoje, em vez de recolhidas no fim da aba (Gus 02/11: ao concluir a que se
     repete, a próxima aparecia em Amanhã e parecia que a de hoje não tinha ido); as de dentro de uma mãe à vista ficam nela */
  const naMae = new Set(grupos.flatMap(g => g.tarefas.filter(t => t.due_date === hoje).flatMap(t => (feitasDentro.get(t.id) ?? []).map(c => c.id))));
  const feitas = dados.conclusoes.filter(c => c.user_id === eu && diaLocal(c.completed_at) === hoje && !naMae.has(c.id));
  const vistos = useMemo(() => {
    const gs = quando === 'hoje' ? grupos.filter(g => g.atrasado || g.chave === hoje) : grupos;
    if (!feitas.length || gs.some(g => g.chave === hoje)) return gs;
    const i = gs.findIndex(g => !g.atrasado);
    const vazio: GrupoComExtras = { chave: hoje, rotulo: 'Hoje', tarefas: [], extras: [] };
    return i < 0 ? [...gs, vazio] : [...gs.slice(0, i), vazio, ...gs.slice(i)];
  }, [grupos, quando, hoje, feitas.length]);
  /* o aviso da que se repete diz quando ela volta, para a próxima na lista não parecer a mesma */
  const concluirTarefa = (t: Tarefa) => {
    const v = quandoVolta(t, hoje);
    aviso(v ? `${feita(t)}. Próxima: ${diaFalado(v, hoje)}` : feita(t), { desfazer: concluir(t) });
  };
  const nome = (u: string) => (u === eu ? 'você' : (dados.membros.find(m => m.user_id === u)?.display_name.split(' ')[0] ?? 'alguém'));

  return (
    <Tela titulo="Tarefas" voltar={de === 'casa' ? ['Casa', '/casa'] : de === 'eu' ? ['Pessoal', '/eu'] : de === 'aba' ? undefined : ['Hoje', '/']} contexto={de === 'aba' ? 'O que tem para fazer' : undefined}>
      {/* Homya Seda (DEC-M-022): uma fileira de abas sublinhadas, Hoje · Todas · Semana · Mês; morando junto, "de quem" é o texto à
          direita da fileira, que troca Seu › Da casa › Tudo a cada toque */}
      <View className="mb-6">
        <AbasSeda
          rotulo="Como ver"
          opcoes={[
            ['hoje', 'Hoje'],
            ['lista', 'Todas'],
            ['semana', 'Semana'],
            ['mes', 'Mês'],
          ]}
          valor={vista === 'lista' && quando === 'hoje' ? 'hoje' : vista}
          aoMudar={v => (v === 'hoje' ? (setVista('lista'), setQuando('hoje')) : (setVista(v), setQuando('tudo')))}
          acao={
            junto
              ? {
                  titulo: DE_QUEM[filtro],
                  rotulo: `De quem: ${DE_QUEM[filtro]}. Toque para trocar`,
                  aoTocar: () => setFiltro(PROXIMO_DE_QUEM[filtro]),
                }
              : undefined
          }
        />
      </View>

      {/* zona 5: as tarefas de hoje com quem não abre o app há 2 dias, para passar para você */}
      {vista === 'lista' ? <TarefasDoParado /> : null}

      {tCrono && crono ? (
        <Grupo rotulo="Cronômetro">
          <LinhaItem titulo={tCrono.title} detalhe={[crono.inicio ? textoDoTempo(crono) : `pausado em ${textoDoTempo(crono)}`]} icone={Timer} aoTocar={() => setAlvo({ t: tCrono })} rotuloTocar={`Abrir ${tCrono.title}, cronômetro ligado`} />
        </Grupo>
      ) : null}

      {/* trocar Lista · Semana · Mês ou de quem: o que vem abaixo entra num fade curto */}
      <Troca chave={`${vista}-${filtro}-${quando}`}>
        {vista === 'semana' ? (
          <VistaSemana tarefas={minhas} dia={dia} aoDia={setDia} abrir={abrir} aoAbrirDia={d => (setDia(d), setVista('mes'))} />
        ) : vista === 'mes' ? <VistaMes tarefas={minhas} dia={dia} aoDia={setDia} abrir={abrir} /> : null}

        {vista !== 'lista' ? null : vistos.length ? (
          vistos.map(g => (
            <Grupo key={g.chave} rotulo={g.tarefas.length + g.extras.length ? `${g.rotulo} · ${g.tarefas.length + g.extras.length}` : g.rotulo}>
              {/* no alto do dia: os compromissos (não se concluem) e a ida ao mercado, pela hora */}
              {g.extras.map(x =>
                x.tipo === 'compromisso' ? (
                  <LinhaItem key={x.id} titulo={x.e.title} detalhe={[[x.dia ? diaCurto(x.dia) : '', x.hora ? hora(x.hora) : 'o dia todo'].filter(Boolean).join(' '), 'compromisso']} icone={CalendarDays} aoTocar={() => abrir.compromisso(x.e)} />
                ) : (
                  <LinhaItem
                    key={x.id}
                    titulo="Mercado"
                    detalhe={[[x.dia ? diaCurto(x.dia) : '', x.hora ? hora(x.hora) : ''].filter(Boolean).join(' '), `${x.n} ${x.n === 1 ? 'item' : 'itens'} na lista`].filter(Boolean)}
                    icone={ShoppingCart}
                    aoTocar={() => router.navigate('/compras')}
                    rotuloTocar="Abrir a lista de compras"
                  />
                ),
              )}
              {/* as atrasadas de uma vez, no fim do grupo (v128 do PWA): para hoje ou para amanhã, com Desfazer */}
              {g.atrasado && eu && atrasadasDe(minhas, hoje, eu, dados.membros).length > 1 ? (
                <LinhaAtrasadas ts={atrasadasDe(minhas, hoje, eu, dados.membros)} mover={moverAtrasadas} />
              ) : null}
              {g.tarefas.map(t => {
                const ks = juntas.dentro.get(t.id);
                if (!ks) {
                  /* os passos logo abaixo, cada um marcável (Gus, 02/11), como no Hoje */
                  return (
                    <View key={t.id}>
                      <LinhaItem
                        titulo={t.title}
                        detalhe={eu ? comDia(g.chave, t, detalheDaTarefa(t, eu, dados.membros, hoje)) : []}
                        estado={g.atrasado ? 'atrasado' : 'normal'}
                        rotuloConcluir={`Concluir ${t.title}`}
                        aoConcluir={() => concluirTarefa(t)}
                        aoTocar={() => setAlvo({ t })}
                        acoes={acoes(t)}
                      />
                      <PassosDaTarefa t={t} />
                    </View>
                  );
                }
                /* a mãe: o círculo conclui as de dentro que caem até este dia; elas aparecem logo abaixo, recuadas */
                const doDia = ks.filter(k => k.due_date <= t.due_date);
                return (
                  <View key={t.id}>
                    <LinhaItem
                      titulo={t.title}
                      detalhe={[t.due_time ? hora(t.due_time.slice(0, 5)) : '', `${ks.length} ${ks.length === 1 ? 'tarefa' : 'tarefas'} dentro`].filter(Boolean)}
                      estado={g.atrasado ? 'atrasado' : 'normal'}
                      rotuloConcluir={doDia.length === 1 ? `Concluir a tarefa de ${t.title}` : `Concluir as ${doDia.length} tarefas de ${t.title}`}
                      aoConcluir={() => {
                        const ds = doDia.map(k => concluir(k));
                        aviso(`${t.title}: ${doDia.length} ${doDia.length === 1 ? 'tarefa feita' : 'tarefas feitas'}`, { desfazer: () => ds.forEach(d => d()) });
                      }}
                      aoTocar={() => setAlvo({ t: dados.tarefas.find(x => x.id === t.id) ?? t })}
                    />
                    {/* os passos da mãe, antes das de dentro (Gus, 08/11) */}
                    <PassosDaTarefa t={t} />
                    <View className="pl-8">
                      {(t.due_date === hoje ? (feitasDentro.get(t.id) ?? []) : []).map(c => (
                        <LinhaItem
                          key={c.id}
                          titulo={c.title}
                          detalhe={[`feita por ${nome(c.user_id)}`]}
                          feito
                          riscado
                          rotuloConcluir={`Desmarcar ${c.title}`}
                          aoDesmarcar={c.user_id === eu || c.logged_by === eu ? () => (desconcluir(c), aviso(`${c.title}: volta para a lista`)) : undefined}
                        />
                      ))}
                      {ks.map(k => (
                        <View key={k.id}>
                          <LinhaItem
                            titulo={k.title}
                            detalhe={eu ? detalheDaTarefa(k, eu, dados.membros, hoje) : []}
                            estado={k.due_date < hoje ? 'atrasado' : 'normal'}
                            rotuloConcluir={`Concluir ${k.title}`}
                            aoConcluir={() => concluirTarefa(k)}
                            aoTocar={() => setAlvo({ t: k })}
                            acoes={acoes(k)}
                          />
                          <PassosDaTarefa t={k} />
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })}
              {g.chave === hoje
                ? feitas.map(c => (
                    <LinhaItem
                      key={c.id}
                      titulo={c.title}
                      detalhe={c.held ? ['esperando o ok'] : []}
                      estado={c.held ? 'hoje' : 'normal'}
                      feito
                      riscado
                      rotuloConcluir={`Desmarcar ${c.title}`}
                      aoDesmarcar={() => (desconcluir(c), aviso(`${c.title}: volta para a lista`))}
                    />
                  ))
                : null}
            </Grupo>
          ))
        ) : quando === 'hoje' ? (
          <Grupo>
            <Vazio icone={ListChecks} titulo="Nada para hoje" texto="O que vence nos próximos dias fica em Todas." botao={{ titulo: 'Ver todas', aoTocar: () => setQuando('tudo') }} />
          </Grupo>
        ) : (
          <Grupo>
            <Vazio icone={ListChecks} titulo="Nada para fazer" texto="Crie uma tarefa com o dia e, se quiser, a hora." botao={{ titulo: 'Nova tarefa', aoTocar: () => criar('tarefa') }} />
          </Grupo>
        )}

        {/* criar fica no fim da lista, para o que venceu subir para o alto (curadoria de 22/10); com a lista vazia, o botão do
            vazio já cria (um caminho por tela, curadoria 01/11) */}

        {/* a Mya logo abaixo da lista (DEC-M-140) */}
        {vista === 'lista' ? <LinhaDaMya tela={de === 'casa' ? 'casa' : 'hoje'} bloco={de === 'casa' ? 'casa-tarefas' : 'hoje-lista'} /> : null}
        {/* zona 6: o acompanhamento; depois o raro, no fim */}
        {vista === 'lista' && eu ? <Acompanhamento /> : null}
        {vista === 'lista' ? (
          <Grupo>
            <Linha icone={ClipboardList} titulo="Projetos" valor={nProjetos ? String(nProjetos) : undefined} aoTocar={() => setProjetos(true)} />
          </Grupo>
        ) : null}
      </Troca>

      <JanelaProjetos aberta={projetos} aoFechar={() => setProjetos(false)} doPessoal={pessoal === '1'} />
      <JanelaTarefa alvo={alvo} aoFechar={() => setAlvo(null)} />
      <JanelaCompromisso alvo={comp} aoFechar={() => setComp(null)} />
    </Tela>
  );
}

/* o Acompanhamento (Gus 25/10, "Páginas dedicadas"): o número da semana é livre; as semanas no gráfico, com a média, no Plus */
function Acompanhamento() {
  const { dados, eu } = useDados();
  const hoje = hojeStr();
  const A = useMemo(() => acompanhamentoDeTarefas(dados.conclusoes, eu ?? '', hoje), [dados.conclusoes, eu, hoje]);
  const atrasadas = useMemo(() => (eu ? filtrar(dados.tarefas, 'seu', eu, dados.membros).filter(t => venceu(t, hoje)).length : 0), [dados.tarefas, dados.membros, eu, hoje]);
  const junto = dados.membros.length > 1;
  /* sem nenhuma tarefa feita por você, o acompanhamento seria só zeros: aparece depois da primeira (avaliação de iniciantes, 30/10) */
  if (!dados.conclusoes.some(c => c.user_id === eu)) return null;
  return (
    <>
      <Grupo rotulo="Acompanhamento" brilho>
        <Linha titulo="Feitas por você na semana" valor={String(A.minhas)} />
        <Linha titulo="Atrasadas" valor={String(atrasadas)} />
        {junto && A.parte != null ? <Linha titulo="Sua parte na casa" valor={`${Math.round(A.parte * 100)}%`} /> : null}
      </Grupo>
      <PreviaPlus titulo="As suas semanas, com a média" motivo="O gráfico das suas semanas e a média são do Homya Plus.">
        <Grupo rotulo="Por semana">
          <View className="px-2 py-3">
            <Barras itens={A.barras} media={A.media} rotulo="Tarefas feitas por semana" />
          </View>
        </Grupo>
      </PreviaPlus>
    </>
  );
}
