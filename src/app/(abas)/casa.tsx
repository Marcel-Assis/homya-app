/* Casa na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022; mockup v19 aprovado às 14:53Z): a aba mostra só a semana da casa.
   No alto, o nome da casa e "Esta semana"; os moradores em abas sublinhadas (o filtro da Seda); o campo da IA; o cartão "A casa na
   semana" (quanto está em dia, as feitas de segunda a domingo, hoje e quem mais fez); a agenda da semana com o check à direita; os
   cômodos com a barra de cada um (Faxina no título); o "Na casa" (a votação com a resposta na linha, depois o que os outros fizeram)
   e as páginas da Casa. Sem fileira de atalhos: cada página abre pelo bloco dela. As regras puras moram em regras/casaSeda.ts. */
import { MontarCasa } from '@/components/casa/MontarCasa';
import { GuiaDaAba, useGuiaDaAba } from '@/components/previas/GuiasSeda';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CircleCheck, Plus, Vote } from 'lucide-react-native';

import { useAbrirCriar } from '@/components/CriarJanela';
import { JanelaComodo, JanelaFaxina, JanelaVoto } from '@/components/casa/Janelas';
import { CartaoDaLiga } from '@/components/casa/CartaoDaLiga';
import { CartaoDoResultado, CORES_DA_PREVIA, PreviaDivisao, PreviaNumero } from '@/components/eu/CartaoDoResultado';
import { semanaDaCasa } from '@/dados/regras/resultadoPlus';
import { MaisDaCasa } from '@/components/casa/Mais';
import { MuralNaCasa } from '@/components/casa/MuralNaCasa';
import { LinhaPedido } from '@/components/casa/Pedido';
import { useSino } from '@/components/Sino';
import { PersonalizarTela } from '@/components/comum/Personalizar';
import { JanelaTarefa, type AlvoTarefa } from '@/components/tarefas/JanelaTarefa';
import { useConcluirTarefa } from '@/components/tarefas/LinhaBloco';
import { AbasSeda, BarraSeda, BotaoSeda, CartaoVidro, DivisorSeda, LinhaAgenda, Pilula, SecaoSeda, useAviso } from '@/components/ui';
import { CartaoSugestaoIA } from '@/components/seda/CartaoSugestaoIA';
import { useTravas } from '@/components/eu/Plus';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { useCasa } from '@/dados/casa';
import { abrirConvite } from '@/dados/convite';
import { useDados } from '@/dados/dados';
import { useIALiberada } from '@/dados/homya2';
import { comodosDe, ehDependente, haQuanto, metaParaGuardar, naCasa, tarefasDoComodo, type Evento, type Voto } from '@/dados/regras/casa';
import { cartaoDaSemana, iniciais, linhaDoComodo, sugestoesDaCasa, tarefasDaSemana, type QuemNaCasa } from '@/dados/regras/casaSeda';
import { colunaDaConta } from '@/dados/regras/dinheiroSeda';
import { segmentos } from '@/dados/regras/hojeSeda';
import { secaoDaAba } from '@/dados/regras/busca';
import { placarNaTela } from '@/dados/regras/pontos';
import { detalheDaTarefa } from '@/dados/regras/tarefas';
import { useSessao } from '@/dados/sessao';
import { brl, mesChave } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export default function Casa() {
  const { casa } = useSessao();
  const { dados, eu, doBanco, feita } = useDados();
  /* a prévia do Plus: a semana de cada morador (estratégia do Plus, Gus 05/12/2026) */
  const semanaPlus = useMemo(() => semanaDaCasa(dados.conclusoes, dados.membros), [dados.conclusoes, dados.membros]);
  const { ctx, podeCasa, guardarMetaDaSemana } = useCasa();
  const { cores } = useSeda();
  const router = useRouter();
  const aviso = useAviso();
  const abrirCriar = useAbrirCriar();
  const concluirTarefa = useConcluirTarefa();
  const comIA = useIALiberada();
  const travas = useTravas();
  const sino = useSino();
  const [faxina, setFaxina] = useState(false);
  const [montar, setMontar] = useState(false);
  const [quem, setQuem] = useState<QuemNaCasa>('todos');
  const [comodo, setComodo] = useState<string | null>(null);
  const [voto, setVoto] = useState<Voto | null>(null);
  const [alvo, setAlvo] = useState<AlvoTarefa>(null);
  const { abrir } = useLocalSearchParams<{ abrir?: string }>();
  useEffect(() => {
    if (abrir === 'faxina') setFaxina(true); // da busca do Anotar
    /* do "Me mostre" do Próximo passo, da busca e da Ajuda: a janela de convidar por cima da Casa, que mostra onde o convite mora.
       O pedido sai do endereço, para o próximo toque abrir de novo */
    if (abrir === 'convite') {
      if (!ehDependente(dados.membros.find(m => m.user_id === eu))) abrirConvite();
      router.setParams({ abrir: undefined });
    }
  }, [abrir]); // eslint-disable-line react-hooks/exhaustive-deps
  const jogo = placarNaTela(!(dados.perfil.ocultos || []).includes('game'));

  /* a meta desta semana vai para o histórico (house_weeks), como o syncWeekGoal do PWA */
  const guardar = ctx && podeCasa && doBanco ? metaParaGuardar(ctx) : null;
  useEffect(() => {
    if (guardar) guardarMetaDaSemana(guardar.goal);
  }, [guardar?.ws, guardar?.goal]); // eslint-disable-line react-hooks/exhaustive-deps

  const guia = useGuiaDaAba('casa'); // o ? do alto abre o guia da aba de novo

  /* quem saiu da casa enquanto a aba dele estava aberta: volta para Todos */
  const quemValido = quem === 'todos' || dados.membros.some(m => m.user_id === quem) ? quem : 'todos';
  const semana = useMemo(() => (ctx ? tarefasDaSemana(ctx, quemValido) : []), [ctx, quemValido]);
  const cartao = useMemo(() => (ctx ? cartaoDaSemana(ctx, quemValido) : null), [ctx, quemValido]);
  if (!casa || !ctx || !eu || !cartao) return null;

  const nome = dados.casa.nome || casa.name;
  const varias = dados.membros.length > 1;
  const nomeDe = (u: string) => (u === eu ? 'Você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const primeiro = (u: string) => (u === eu ? 'Você' : nomeDe(u).split(/\s+/)[0]!);
  const moradorDe = (u: string | null | undefined) =>
    varias && u && dados.membros.some(m => m.user_id === u) ? { iniciais: iniciais(nomeDe(u) === 'Você' ? (casa.display_name ?? 'Você') : nomeDe(u)), n: (u === eu ? 1 : 2) as 1 | 2 } : undefined;
  const abas: [QuemNaCasa, string][] = [
    ['todos', 'Todos'],
    [eu, 'Você'],
    ...dados.membros.filter(m => m.user_id !== eu).map(m => [m.user_id, m.display_name.split(/\s+/)[0]!] as [QuemNaCasa, string]),
  ];

  const eventos = naCasa(ctx, { compras: dados.compras, pagamentos: dados.pagamentos, contas: dados.contas, recados: dados.recados }, jogo);
  /* a votação que espera o seu voto vem com a resposta na linha (o mesmo pedido do sino); depois, os 2 últimos acontecimentos */
  const pedidosDeVoto = sino.pedidos.filter(p => p.k === 'voto' && p.v);
  const outros = eventos.filter(e => !(e.tipo === 'voto' && pedidosDeVoto.some(p => p.v!.id === e.v.id))).slice(0, 2);
  const abertas = dados.tarefas.filter(t => t.status === 'open').length;
  /* casa nova (nenhuma tarefa e nada feito): o cartão do alto leva a Montar a casa, em etapas */
  const nova = !abertas && !ctx.conclusoes.length;
  const comecar = nova && podeCasa && !ehDependente(dados.membros.find(m => m.user_id === eu));
  const outroMorador = dados.membros.find(m => m.user_id !== eu)?.display_name.split(/\s+/)[0] ?? null;
  const sugestoes = sugestoesDaCasa({ outro: outroMorador, faxina: !!ctx.tarefas.find(t => t.title === 'Dia da faxina') });

  const L = comodosDe(ctx.info);
  const comodos = L.map(r => ({ r, l: linhaDoComodo(ctx, r.id), tem: tarefasDoComodo(ctx, r.id).length > 0 }));
  const medidos = comodos.filter(x => x.tem);
  const semNada = comodos.filter(x => !x.tem);

  /* Tarefas aberta pela Casa: com as de todos e o Voltar para a Casa (como o antigo atalho) */
  const abrirTarefas = () => router.navigate({ pathname: '/tarefas', params: { de: 'casa' } });
  const marcar = (t: (typeof semana)[number]) => {
    const { desfazer } = concluirTarefa(t);
    aviso(feita(t), { desfazer });
  };
  /* quem mais fez é análise: no Grátis fica só o que falta até domingo (Gus 10/12/2026, DEC-M-064) */
  const textoDoQuemMais = cartao.quemMais && !travas.gratis ? `${primeiro(cartao.quemMais.u)} · ${cartao.quemMais.n}` : null;

  return (
    <TelaSeda
      ajuda={guia.abrir}
      contexto={nome}
      titulo="Esta semana"
      ia={{ sugestoes, aoTocar: () => (comIA ? router.push('/pedir') : abrirCriar(secaoDaAba('casa'))) }}
      abas={varias ? <AbasSeda rotulo="De quem mostrar" opcoes={abas} valor={quemValido} aoMudar={setQuem} /> : undefined}>
      <GuiaDaAba aba="casa" controle={guia} />
      {/* os moradores em abas sublinhadas (o filtro da Seda, DEC-M-022): o cartão e a agenda mostram só o de cada um */}


      <View style={s.blocos}>
        {/* 1. A casa na semana */}
        <CartaoVidro>
          <View style={s.linhaTopo}>
            <Text style={[s.rotulo, { color: cores['texto-suave'] }]} numberOfLines={1}>
              {quemValido === 'todos' ? 'A CASA NA SEMANA' : quemValido === eu ? 'VOCÊ NA SEMANA' : `${primeiro(quemValido).toUpperCase()} NA SEMANA`}
            </Text>
            {ctx.conclusoes.length ? (
              <Pressable accessibilityRole="link" accessibilityLabel="Quem fez o quê" onPress={() => router.push('/casa/quem-fez')} hitSlop={12}>
                <Text style={[s.link, { color: cores['texto-suave'] }]}>Quem fez o quê ›</Text>
              </Pressable>
            ) : null}
          </View>
          {comecar ? (
            <View style={s.comecar}>
              <Text style={[s.numeroMenor, { color: cores.texto }]}>Monte a casa em poucos passos</Text>
              <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>Cômodos, as tarefas de cada um e quem faz. No fim, tudo já aparece aqui e no Hoje.</Text>
              <View style={s.botoes}>
                <BotaoSeda titulo="Montar a casa" onPress={() => setMontar(true)} />
              </View>
            </View>
          ) : (
            <>
              <View style={s.valorLinha}>
                <Text style={[s.numero, { color: cores.texto }]} accessibilityLiveRegion="polite">
                  {cartao.feito == null ? 'Nada na semana' : `${Math.round(cartao.feito * 100)}% feito`}
                </Text>
                {cartao.pilula ? <Pilula tom={cartao.pilula.tom}>{cartao.pilula.texto}</Pilula> : null}
              </View>
              {cartao.total ? (
                <>
                  <View style={s.barra} accessibilityRole="progressbar" accessibilityLabel={`${cartao.feitas} de ${cartao.total} feitas na semana`} accessibilityValue={{ min: 0, max: cartao.total, now: cartao.feitas }}>
                    {segmentos(cartao.feitas, cartao.total, 7).map((cheio, i) => (
                      <View key={i} style={[s.segmento, { backgroundColor: cheio ? cores.ok : cores.barra }]} />
                    ))}
                  </View>
                  <View style={s.linhaTopo}>
                    <Text style={[s.contagem, { color: cores['texto-suave'] }]}>seg a dom</Text>
                    <Text style={[s.contagem, { color: cores['texto-suave'] }]}>{`${cartao.feitas} de ${cartao.total} feitas`}</Text>
                  </View>
                </>
              ) : (
                <Text style={[s.detalhe, s.vazioCartao, { color: cores['texto-suave'] }]}>
                  {quemValido === 'todos' ? 'Nenhuma tarefa da casa até domingo.' : 'Nenhuma tarefa com essa pessoa até domingo.'}
                </Text>
              )}
              <View style={[s.divisor, { backgroundColor: cores.linha }]} />
              <View style={s.colunas}>
                <Pressable style={s.coluna} accessibilityRole="button" accessibilityLabel={`Hoje: ${cartao.hoje.feitas} de ${cartao.hoje.total} feitas. Abrir Tarefas`} onPress={() => abrirTarefas()}>
                  <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>Hoje</Text>
                  <Text style={[s.valor, { color: cores.texto }]}>{cartao.hoje.total ? `${cartao.hoje.feitas} de ${cartao.hoje.total} feitas` : 'nada para hoje'}</Text>
                </Pressable>
                {textoDoQuemMais ? (
                  <Pressable style={s.coluna} accessibilityRole="button" accessibilityLabel={`Quem mais fez: ${textoDoQuemMais} tarefas. Ver quem fez o quê`} onPress={() => router.push('/casa/quem-fez')}>
                    <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>Quem mais fez</Text>
                    <View style={s.quemMais}>
                      {moradorDe(cartao.quemMais!.u) ? <Morador m={moradorDe(cartao.quemMais!.u)!} /> : null}
                      <Text style={[s.valor, s.semMargem, { color: cores.texto }]}>{textoDoQuemMais}</Text>
                    </View>
                  </Pressable>
                ) : (
                  <View style={s.coluna}>
                    <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>Até domingo</Text>
                    <Text style={[s.valor, { color: cores.texto }]}>{semana.length === 1 ? '1 a fazer' : `${semana.length} a fazer`}</Text>
                  </View>
                )}
              </View>
            </>
          )}
        </CartaoVidro>

        {/* 1a. A sugestão da IA logo abaixo do cartão principal (Gus 10/12/2026, EST-31) */}
        {comIA ? <CartaoSugestaoIA tela="casa" /> : null}

        {/* 1b. A liga das casas, em destaque (Gus 04/12/2026): a disputa com as outras casas à vista de todo mundo */}
        {comecar ? null : <CartaoDaLiga />}

        {/* 2. Na semana: o que vence até domingo, as atrasadas primeiro; o check à direita (a mão direita) */}
        {semana.length ? (
          <SecaoSeda titulo="Na semana" acao={{ titulo: 'Agenda', aoTocar: () => abrirTarefas(), rotulo: 'Abrir todas as tarefas' }}>
            {semana.map(t => {
              const col = colunaDaConta(t.due_date);
              return (
                <LinhaAgenda
                  key={t.id}
                  semana={col.semana}
                  dia={col.dia}
                  categoria={t.title === 'Dia da faxina' ? 'cat-casa' : 'cat-limpeza'}
                  nome={t.title}
                  detalhe={detalheDaTarefa(t, eu, dados.membros, ctx.hoje).join(' · ') || undefined}
                  morador={moradorDe(t.assigned_to)}
                  feito={false}
                  aoMarcar={() => marcar(t)}
                  aoTocar={() => setAlvo({ t })}
                  rotuloTocar={`Abrir ${t.title}`}
                />
              );
            })}
          </SecaoSeda>
        ) : null}

        {/* 2b. O Mural e as Anotações da casa à vista (Gus 05/12/2026: "pro usuario usar mais"); saem do "Mais da casa" */}
        {nova ? null : <MuralNaCasa />}
        {/* no Grátis, o cartão do resultado da casa (estratégia do Plus, Gus 05/12/2026), só com mais de um morador */}
        {semanaPlus ? (
          <CartaoDoResultado aba="casa" mes={mesChave()} moradores={dados.membros.length}>
            <PreviaNumero rotulo="Nos últimos 7 dias, a casa fez" valor={`${semanaPlus.total} ${semanaPlus.total === 1 ? 'tarefa' : 'tarefas'}`} nota="Quem fez cada parte:" />
            <PreviaDivisao linhas={semanaPlus.linhas.map((l, i) => ({ nome: l.id === eu ? 'Você' : l.nome, parte: l.parte, cor: CORES_DA_PREVIA[i % CORES_DA_PREVIA.length], detalhe: `${l.feitas} ${l.feitas === 1 ? 'tarefa' : 'tarefas'}` }))} />
          </CartaoDoResultado>
        ) : null}

        {/* 3. Os cômodos: a barra de quanto cada um está em dia, a cor só no que pede ação; Faxina no título */}
        {!nova ? (
          <SecaoSeda titulo="Cômodos" acao={{ titulo: 'Faxina', aoTocar: () => setFaxina(true), rotulo: 'Abrir a faxina' }}>
            <CartaoVidro>
              {medidos.map(({ r, l }, i) => (
                <Pressable
                  key={r.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${r.n}: ${l.texto}`}
                  onPress={() => router.navigate({ pathname: '/comodo/[id]', params: { id: r.id } })}
                  style={({ pressed }) => [s.comodo, i ? s.comodoMais : null, pressed && { opacity: 0.6 }]}>
                  <View style={s.linhaTopo}>
                    <Text style={[s.comodoNome, { color: cores.texto }]} numberOfLines={1}>
                      {r.n}
                    </Text>
                    <Text style={[s.mini, { color: l.tom ? cores[l.tom] : cores['texto-suave'] }]} numberOfLines={1}>
                      {l.texto}
                    </Text>
                  </View>
                  {l.parte != null ? (
                    <View style={s.comodoBarra}>
                      <BarraSeda parte={l.parte} tom={l.tom === 'erro' ? 'erro' : l.tom === 'alerta' ? 'alerta' : 'ok'} rotulo={`${r.n} em dia`} />
                    </View>
                  ) : null}
                </Pressable>
              ))}
              {/* os cômodos sem tarefas numa linha só, cada nome abre o seu (editar ou excluir mora na página do cômodo) */}
              {semNada.length ? (
                <View style={[s.semNada, medidos.length ? s.comodoMais : null]}>
                  {medidos.length ? <Text style={[s.mini, { color: cores['texto-suave'] }]}>+</Text> : null}
                  {semNada.map(({ r }, i) => (
                    <Pressable
                      key={r.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${r.n}: sem tarefas`}
                      onPress={() => router.navigate({ pathname: '/comodo/[id]', params: { id: r.id } })}
                      style={({ pressed }) => [s.semNadaNome, pressed && { opacity: 0.6 }]}>
                      <Text style={[s.mini, s.sublinhado, { color: cores['texto-suave'] }]}>{`${r.n}${i < semNada.length - 1 ? ',' : ''}`}</Text>
                    </Pressable>
                  ))}
                  <Text style={[s.mini, { color: cores['texto-suave'] }]}>sem nada a medir</Text>
                </View>
              ) : null}
              {podeCasa && L.length < 20 ? (
                <>
                  <DivisorSeda />
                  <Pressable accessibilityRole="button" onPress={() => setComodo('novo')} style={({ pressed }) => [s.adicionar, pressed && { opacity: 0.6 }]}>
                    <Plus color={cores['texto-suave']} size={tam(18)} strokeWidth={2} />
                    <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>Adicionar cômodo</Text>
                  </Pressable>
                </>
              ) : null}
            </CartaoVidro>
          </SecaoSeda>
        ) : null}

        {/* 4. Na casa: a votação com a resposta na linha, depois o que os outros fizeram (o resto em Ver tudo) */}
        {pedidosDeVoto.length || outros.length ? (
          <SecaoSeda titulo="Na casa" acao={eventos.length > outros.length + pedidosDeVoto.length ? { titulo: 'Ver tudo', aoTocar: () => router.push('/casa/atividade'), rotulo: `Ver tudo o que aconteceu na casa (${eventos.length})` } : undefined}>
            <CartaoVidro solido>
              {pedidosDeVoto.map((p, i) => (
                <View key={p.id}>
                  {i ? <DivisorSeda /> : null}
                  <LinhaPedido p={p} />
                </View>
              ))}
              {outros.map((e, i) => (
                <View key={e.id}>
                  {i || pedidosDeVoto.length ? <DivisorSeda /> : null}
                  <LinhaDoEvento e={e} agora={ctx.agora} morador={moradorDe(e.quem)} aoVotar={setVoto} />
                </View>
              ))}
            </CartaoVidro>
          </SecaoSeda>
        ) : varias ? (
          <SecaoSeda titulo="Na casa">
            <View style={s.nada}>
              <CircleCheck color={cores['texto-suave']} size={tam(20)} strokeWidth={2} />
              <Text style={[s.detalhe, { color: cores['texto-suave'] }]}>Nada novo nos últimos 3 dias.</Text>
            </View>
          </SecaoSeda>
        ) : null}

        {/* 5. As páginas da Casa e quem mora */}
        <MaisDaCasa seda semMuralENotas={!nova} moradores={{ valor: varias ? `${dados.membros.length} pessoas` : 'Convidar', aoTocar: () => router.push('/casa/moradores') }} />

      </View>

      {montar ? <MontarCasa aberta aoFechar={() => setMontar(false)} /> : null}
      <PersonalizarTela secao="casa" />
      <JanelaFaxina aberta={faxina} aoFechar={() => setFaxina(false)} />
      <JanelaComodo id={comodo} aoFechar={() => setComodo(null)} />
      <JanelaVoto voto={voto} aoFechar={() => setVoto(null)} />
      <JanelaTarefa alvo={alvo} aoFechar={() => setAlvo(null)} />
    </TelaSeda>
  );
}

/* o círculo do morador, na cor dele */
function Morador({ m }: { m: { iniciais: string; n: 1 | 2 } }) {
  const { cores } = useSeda();
  return (
    <View style={[s.morador, { backgroundColor: cores[m.n === 1 ? 'morador-1' : 'morador-2'] }]}>
      <Text style={[s.moradorTexto, { color: cores[m.n === 1 ? 'morador-1-texto' : 'morador-2-texto'] }]}>{m.iniciais}</Text>
    </View>
  );
}

/* um acontecimento da casa: quem (o círculo), o que e quando; a votação que não é a sua vez abre a janela dela */
function LinhaDoEvento({ e, agora, morador, aoVotar }: { e: Evento; agora: Date; morador?: { iniciais: string; n: 1 | 2 }; aoVotar: (v: Voto) => void }) {
  const { cores } = useSeda();
  const onde = e.tipo === 'feita' ? 'Tarefas' : e.tipo === 'compras' ? 'Compras' : e.tipo === 'pagou' ? brl(e.valor) : e.tipo === 'recado' ? 'Mural' : null;
  const detalhe = e.tipo === 'voto' ? (e.minhaVez ? 'sua vez de votar' : 'votação aberta') : [haQuanto(e.quando, agora).toLowerCase(), onde].filter(Boolean).join(' · ');
  return (
    <Pressable
      disabled={e.tipo !== 'voto'}
      accessibilityRole={e.tipo === 'voto' ? 'button' : undefined}
      accessibilityLabel={`${e.texto}, ${detalhe}`}
      onPress={e.tipo === 'voto' ? () => aoVotar(e.v) : undefined}
      style={s.evento}>
      {e.tipo === 'voto' ? <Vote color={cores['texto-suave']} size={tam(20)} strokeWidth={2} /> : morador ? <Morador m={morador} /> : null}
      <View style={s.eventoTexto}>
        <Text style={[s.eventoTitulo, { color: cores.texto }]} numberOfLines={2}>
          {e.texto}
        </Text>
        <Text style={[s.mini, { color: cores['texto-suave'] }]} numberOfLines={1}>
          {detalhe}
        </Text>
      </View>
      {e.tipo === 'feita' && e.pts ? <Text style={[s.mini, { color: cores.ok }]}>{`+${e.pts} pts`}</Text> : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[6] },
  linhaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[3] },
  rotulo: { flexShrink: 1, fontSize: tam(12), letterSpacing: tam(1.8), fontFamily: FONTE.regular },
  link: { fontSize: tam(14), fontFamily: FONTE.regular },
  valorLinha: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], flexWrap: 'wrap' },
  numero: { fontSize: tam(34), lineHeight: tam(42), letterSpacing: -tam(1), fontFamily: FONTE.leve, fontVariant: ['tabular-nums'], marginTop: ESPACO_SEDA[2] },
  numeroMenor: { fontSize: tam(24), lineHeight: tam(30), letterSpacing: -tam(0.5), fontFamily: FONTE.leve, marginTop: ESPACO_SEDA[2] },
  barra: { flexDirection: 'row', gap: tam(3), marginTop: ESPACO_SEDA[4] },
  segmento: { flex: 1, height: tam(6), borderRadius: tam(3) },
  contagem: { fontSize: tam(14), fontFamily: FONTE.regular, marginTop: ESPACO_SEDA[2], fontVariant: ['tabular-nums'] },
  divisor: { height: StyleSheet.hairlineWidth, marginTop: ESPACO_SEDA[4] },
  colunas: { flexDirection: 'row', gap: ESPACO_SEDA[4], marginTop: ESPACO_SEDA[4] },
  coluna: { flex: 1, minHeight: ESPACO_SEDA.toque },
  pequeno: { fontSize: tam(14), fontFamily: FONTE.regular },
  valor: { fontSize: tam(18), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'], marginTop: tam(4) },
  semMargem: { marginTop: 0 },
  quemMais: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], marginTop: tam(4) },
  mini: { fontSize: tam(13), fontFamily: FONTE.regular },
  detalhe: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  vazioCartao: { marginTop: ESPACO_SEDA[2] },
  comecar: { gap: ESPACO_SEDA[2] },
  botoes: { flexDirection: 'row', marginTop: ESPACO_SEDA[2] },
  comodo: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center' },
  comodoMais: { marginTop: ESPACO_SEDA[3] },
  comodoNome: { flex: 1, fontSize: tam(16), fontFamily: FONTE.media },
  comodoBarra: { marginTop: ESPACO_SEDA[2] },
  semNada: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: tam(6) },
  semNadaNome: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center' },
  sublinhado: { textDecorationLine: 'underline' },
  adicionar: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: ESPACO_SEDA.toque },
  nada: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: ESPACO_SEDA.toque },
  morador: { width: tam(24), height: tam(24), borderRadius: tam(12), alignItems: 'center', justifyContent: 'center' },
  moradorTexto: { fontSize: tam(10), fontFamily: FONTE.forte },
  evento: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[3], minHeight: 56, paddingVertical: ESPACO_SEDA[2] },
  eventoTexto: { flex: 1, gap: tam(2) },
  eventoTitulo: { fontSize: tam(16), fontFamily: FONTE.regular },
});
