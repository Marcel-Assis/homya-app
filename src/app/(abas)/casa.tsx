/* Casa na Homya Seda (DEC-M-020; enxuta pela DEC-M-120, Gus 12/12/2026): a central de tarefas e da organização de quem mora. No alto,
   o nome da casa, "Sua casa" e os rostos de quem mora (abrem Quem mora); o cartão principal com as tarefas da semana em barras e o custo
   do mês numa linha (a Casa não é central de contas, DEC-M-099); as Próximas com o check à direita; os cômodos que pedem limpeza
   (Faxina no título); a votação que espera o seu voto; e Mais da casa. Sem fileira de atalhos: cada página abre pelo bloco dela.
   As regras puras moram em regras/casaSeda.ts. */
import { MontarCasa } from '@/components/casa/MontarCasa';
import { GuiaDaAba, useGuiaDaAba } from '@/components/previas/GuiasSeda';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';

import { useAbrirCriar } from '@/components/CriarJanela';
import { JanelaComodo, JanelaFaxina } from '@/components/casa/Janelas';
import { pedirFalaNoChat, pedirFocoNoChat } from '@/dados/focoDoChat';
import { CartaoDoResultado, CORES_DA_PREVIA, PreviaDivisao, PreviaNumero } from '@/components/eu/CartaoDoResultado';
import { semanaDaCasa } from '@/dados/regras/resultadoPlus';
import { MaisDaCasa } from '@/components/casa/Mais';
import { CustoNaLinha } from '@/components/casa/CustosDaCasa';
import { LinhaPedido } from '@/components/casa/Pedido';
import { useSino } from '@/components/Sino';
import { JanelaTarefa, type AlvoTarefa } from '@/components/tarefas/JanelaTarefa';
import { PetsNaCasa } from '@/components/casa/Pets';
import { useConcluirTarefa } from '@/components/tarefas/LinhaBloco';
import { AlvoPasseio, BarraSeda, BotaoSeda, CartaoVidro, DivisorSeda, LinhaAgenda, Pilula, SecaoSeda, useAviso } from '@/components/ui';
import { CartaoSugestaoIA } from '@/components/seda/CartaoSugestaoIA';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { useCasa } from '@/dados/casa';
import { abrirConvite } from '@/dados/convite';
import { useDados } from '@/dados/dados';
import { useIALiberada } from '@/dados/homya2';
import { comodosDe, ehDependente, metaParaGuardar, tarefasDoComodo } from '@/dados/regras/casa';
import { segmentos } from '@/dados/regras/hojeSeda';
import { textoVenceu } from '@/dados/regras/hoje';
import { cartaoDaSemana, iniciais, linhaDoComodo, quandoDaTarefa, sugestoesDaCasa, tarefasDaSemana, tempoDaTarefa } from '@/dados/regras/casaSeda';
import { secaoDaAba } from '@/dados/regras/busca';
import { useSessao } from '@/dados/sessao';
import { mesChave } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE, ROTULO_DO_CARTAO } from '@/tema/tokens';
import { tam } from '@/tema/escala';

/* quantas próximas aparecem na Casa (o resto em "Ver todas") */
const PROXIMAS = 5;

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
  const sino = useSino();
  const [faxina, setFaxina] = useState(false);
  const [montar, setMontar] = useState(false);
  const [comodo, setComodo] = useState<string | null>(null);
  const [todosComodos, setTodosComodos] = useState(false);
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

  /* a meta desta semana vai para o histórico (house_weeks), como o syncWeekGoal do PWA */
  const guardar = ctx && podeCasa && doBanco ? metaParaGuardar(ctx) : null;
  useEffect(() => {
    if (guardar) guardarMetaDaSemana(guardar.goal);
  }, [guardar?.ws, guardar?.goal]); // eslint-disable-line react-hooks/exhaustive-deps

  const guia = useGuiaDaAba('casa'); // o ? do alto abre o guia da aba de novo

  /* as Próximas são da casa toda: o filtro de pessoa saiu (DEC-M-120), o nome de quem faz está em cada linha e em "Ver todas" */
  const semana = useMemo(() => (ctx ? tarefasDaSemana(ctx, 'todos') : []), [ctx]);
  /* o cartão do alto é sempre da casa toda */
  const cartao = useMemo(() => (ctx ? cartaoDaSemana(ctx, 'todos') : null), [ctx]);
  if (!casa || !ctx || !eu || !cartao) return null;

  const nome = dados.casa.nome || casa.name;
  const varias = dados.membros.length > 1;
  const nomeDe = (u: string) => (u === eu ? 'Você' : (dados.membros.find(m => m.user_id === u)?.display_name ?? 'Alguém'));
  const primeiro = (u: string) => (u === eu ? 'Você' : nomeDe(u).split(/\s+/)[0]!);

  /* a votação que espera o seu voto vem com a resposta na linha (o mesmo pedido do sino) */
  const pedidosDeVoto = sino.pedidos.filter(p => p.k === 'voto' && p.v);
  const abertas = dados.tarefas.filter(t => t.status === 'open').length;
  /* casa nova (nenhuma tarefa e nada feito): o cartão do alto leva a Montar a casa, em etapas */
  const nova = !abertas && !ctx.conclusoes.length;
  const comecar = nova && podeCasa && !ehDependente(dados.membros.find(m => m.user_id === eu));
  const outroMorador = dados.membros.find(m => m.user_id !== eu)?.display_name.split(/\s+/)[0] ?? null;
  /* as frases do campo da IA seguem o que a casa já tem (louça e lixo já combinados viram perguntas) */
  const abertasDaCasa = dados.tarefas.filter(t => t.status === 'open' && !t.private);
  const tem = (re: RegExp) => abertasDaCasa.filter(t => re.test(t.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()));
  const sugestoes = sugestoesDaCasa({
    outro: outroMorador,
    faxina: !!ctx.tarefas.find(t => t.title === 'Dia da faxina'),
    louca: tem(/louca/).length > 0,
    lixoReveza: tem(/lixo/).some(t => Array.isArray((t.opts as { r?: unknown } | null)?.r)),
  });

  const L = comodosDe(ctx.info);
  const comodos = L.map(r => ({ r, l: linhaDoComodo(ctx, r.id), tem: tarefasDoComodo(ctx, r.id).length > 0 }));
  const medidos = comodos.filter(x => x.tem);
  const semNada = comodos.filter(x => !x.tem);
  const pedem = medidos.filter(x => x.l.tom);
  const emDia = medidos.length - pedem.length;
  /* a linha que abre todos: os sem pendência ("em dia" agora é só a medida da semana, DEC-M-159) e os sem tarefas (estes só aparecem com todos abertos, então a linha vale para eles também) */
  const linhaDosOutros =
    !pedem.length && !semNada.length
      ? 'Nenhum cômodo com pendência'
      : [emDia ? `${emDia} ${emDia === 1 ? 'cômodo sem pendência' : 'cômodos sem pendência'}` : '', semNada.length ? `${semNada.length} sem tarefas` : ''].filter(Boolean).join(', ');

  /* Tarefas aberta pela Casa: com as de todos e o Voltar para a Casa (como o antigo atalho) */
  const abrirTarefas = () => router.navigate({ pathname: '/tarefas', params: { de: 'casa' } });
  const marcar = (t: (typeof semana)[number]) => {
    const { desfazer } = concluirTarefa(t);
    aviso(feita(t), { desfazer });
  };

  /* a ordem de toda aba (DEC-M-066): o cartão principal, a ideia da Mya, as Próximas, os cômodos, o que espera o seu voto e Mais da casa */
  const proximas = semana.slice(0, PROXIMAS);
  return (
    <TelaSeda
      contexto={nome}
      titulo="Casa"
      ia={{ sugestoes, anota: { aba: 'casa' }, dica: 'Peça ou anote algo…', aoTocar: () => (comIA ? (pedirFocoNoChat(), router.push('/pedir')) : abrirCriar(secaoDaAba('casa'))), aoFalar: comIA ? () => (pedirFalaNoChat(), router.push('/pedir')) : undefined }}
      aoLadoDoTitulo={
        varias ? (
          <AlvoPasseio nome="casa.quemmora">
          <Pressable accessibilityRole="button" accessibilityLabel={`Quem mora: ${dados.membros.length} pessoas`} onPress={() => router.push('/casa/moradores')} style={s.rostos}>
            {dados.membros.slice(0, 4).map((m, i) => (
              <View key={m.user_id} style={[s.rosto, i ? s.rostoMais : null, { borderColor: cores.fundo, backgroundColor: cores[m.user_id === eu ? 'morador-1' : 'morador-2'] }]}>
                <Text style={[s.moradorTexto, { color: cores[m.user_id === eu ? 'morador-1-texto' : 'morador-2-texto'] }]}>{iniciais(m.user_id === eu ? (casa.display_name ?? 'Você') : m.display_name)}</Text>
              </View>
            ))}
          </Pressable>
          </AlvoPasseio>
        ) : undefined
      }>
      <GuiaDaAba aba="casa" controle={guia} />

      <View style={s.blocos}>
        {/* 1. O estado da casa: a frase, as tarefas da semana e as de hoje (a Liga saiu daqui para o troféu ao lado do sino,
            Gus 12/12/2026, DEC-M-099); o 1º ponto do passeio da Casa */}
        <AlvoPasseio nome="casa.tarefas">
        <CartaoVidro>
          <View style={s.linhaTopo}>
            <Text style={[s.rotulo, { color: cores['texto-suave'] }]} numberOfLines={1}>
              {comecar ? 'Estado da casa' : 'Tarefas da semana'}
            </Text>
            {cartao.pilula && !comecar ? <Pilula tom={cartao.pilula.tom}>{cartao.pilula.texto}</Pilula> : null}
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
              {/* as tarefas da semana em barras alternadas, uma por tarefa (até 14), e o custo do mês numa linha (DEC-M-120, Gus
                  12/12/2026: o cartão principal reúne o que importa; a frase do estado e o "Hoje" saíram, o dia é do Hoje) */}
              <Pressable accessibilityRole="button" accessibilityLabel={`Tarefas da semana: ${cartao.feitas} de ${cartao.total} feitas. Abrir Tarefas`} onPress={() => abrirTarefas()}>
                {/* sem nada na semana, a frase no lugar de um "0" solto */}
                {cartao.total ? (
                  <Text style={[s.numeroMedio, { color: cores.texto }]}>{`${cartao.feitas} de ${cartao.total}`}</Text>
                ) : (
                  <Text style={[s.detalhe, s.vazioCartao, { color: cores['texto-suave'] }]}>Nada até domingo.</Text>
                )}
                {cartao.total ? (
                  <View style={s.barra} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: cartao.total, now: cartao.feitas }}>
                    {segmentos(cartao.feitas, cartao.total, 14).map((cheio, k) => (
                      <View key={k} style={[s.segmento, { backgroundColor: cheio ? cores.ok : cores.barra }]} />
                    ))}
                  </View>
                ) : null}
              </Pressable>
              <AlvoPasseio nome="casa.custos">
                <CustoNaLinha eu={eu} varios={varias} />
              </AlvoPasseio>
            </>
          )}
        </CartaoVidro>
        </AlvoPasseio>

        {/* a ideia da Mya numa linha, logo abaixo do cartão principal (DEC-M-140) */}
        {comIA ? <CartaoSugestaoIA tela="casa" jeito="pergunta" /> : null}

        {/* Precisa de atenção (só quando há): a ração do pet acabando (v229) */}
        <PetsNaCasa />

        {/* Próximas: o que vence até domingo, as atrasadas primeiro, com quem faz na linha e o check à direita */}
        {proximas.length ? (
          <SecaoSeda titulo="Próximas" acao={{ titulo: 'Ver todas ›', aoTocar: () => abrirTarefas(), rotulo: 'Abrir todas as tarefas' }}>
            {proximas.map(t => {
                const min = tempoDaTarefa(ctx, t.title);
                const atrasada = t.due_date < ctx.hoje;
                return (
                  <LinhaAgenda
                    key={t.id}
                    semana={quandoDaTarefa(t.due_date, ctx.hoje)}
                    dia=""
                    categoria={t.title === 'Dia da faxina' ? 'cat-casa' : 'cat-limpeza'}
                    atrasado={atrasada}
                    nome={t.title}
                    detalhe={[atrasada ? textoVenceu(t.due_date, ctx.hoje) : null, t.assigned_to ? primeiro(t.assigned_to) : 'sem dono', min ? `${min} min` : null].filter(Boolean).join(' · ')}
                    feito={false}
                    aoMarcar={() => marcar(t)}
                    aoTocar={() => setAlvo({ t })}
                    rotuloTocar={`Abrir ${t.title}`}
                  />
                );
              })}
          </SecaoSeda>
        ) : null}
        {/* a Mya logo abaixo das tarefas, com a ideia sobre elas (DEC-M-140) */}
        {comIA ? <CartaoSugestaoIA tela="casa" jeito="pergunta" bloco="casa-tarefas" /> : null}

        {/* Os cômodos: a barra de quanto cada um está em dia, a cor só no que pede ação; Faxina no título. Sem cômodo nenhum e sem poder
            criar (dependente), o bloco some em vez de mostrar um cartão vazio */}
        {!nova && (L.length || podeCasa) ? (
          <SecaoSeda titulo="Cômodos" acao={{ titulo: 'Faxina ›', aoTocar: () => setFaxina(true), rotulo: 'Abrir a faxina' }}>
            <CartaoVidro>
              {/* só os cômodos que pedem limpeza (com tom: a vez, atrasada); os em dia ficam numa linha que abre todos (varredura de UX,
                  Gus 11/12/2026: a Casa tinha quase 3 telas) */}
              {(todosComodos ? medidos : pedem).map(({ r, l }, i) => (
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
              {!todosComodos && (emDia || semNada.length) ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${linhaDosOutros}. Ver todos`}
                  onPress={() => setTodosComodos(true)}
                  style={({ pressed }) => [s.adicionar, pedem.length ? s.comodoMais : null, pressed && { opacity: 0.6 }]}>
                  <Text style={[s.pequeno, { color: cores['texto-suave'] }]}>
                    {`${linhaDosOutros} · ver todos`}
                  </Text>
                </Pressable>
              ) : null}
              {/* os cômodos sem tarefas numa linha só, cada nome abre o seu (editar ou excluir mora na página do cômodo) */}
              {todosComodos && semNada.length ? (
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
              {/* adicionar mora em "ver todos" (DEC-M-120); sem essa linha, fica à vista */}
              {podeCasa && L.length < 20 && (todosComodos || !(emDia || semNada.length)) ? (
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
        {/* a Mya logo abaixo dos cômodos (DEC-M-140) */}
        {comIA && !nova ? <CartaoSugestaoIA tela="casa" jeito="pergunta" bloco="casa-comodos" /> : null}

        {/* A votação que espera a sua resposta; o que os outros fizeram mora no sino (Avisos › Na casa hoje, com "Ver tudo"),
            para a Casa ficar mais curta (varredura de UX, Gus 11/12/2026) */}
        {pedidosDeVoto.length ? (
          <SecaoSeda titulo="Para votar">
            <CartaoVidro solido>
              {pedidosDeVoto.map((p, i) => (
                <View key={p.id}>
                  {i ? <DivisorSeda /> : null}
                  <LinhaPedido p={p} />
                </View>
              ))}
            </CartaoVidro>
          </SecaoSeda>
        ) : null}

        {/* no Grátis, o cartão do resultado da casa (estratégia do Plus, Gus 05/12/2026), só com mais de um morador */}
        {semanaPlus ? (
          <CartaoDoResultado aba="casa" mes={mesChave()} moradores={dados.membros.length}>
            <PreviaNumero rotulo="Nos últimos 7 dias, a casa fez" valor={`${semanaPlus.total} ${semanaPlus.total === 1 ? 'tarefa' : 'tarefas'}`} nota="Quem fez cada parte:" />
            <PreviaDivisao linhas={semanaPlus.linhas.map((l, i) => ({ nome: l.id === eu ? 'Você' : l.nome, parte: l.parte, cor: CORES_DA_PREVIA[i % CORES_DA_PREVIA.length], detalhe: `${l.feitas} ${l.feitas === 1 ? 'tarefa' : 'tarefas'}` }))} />
          </CartaoDoResultado>
        ) : null}

        {/* As páginas da Casa. Divisão da semana: está em "Quem fez o quê"; Quem mora: pelos rostos do alto (DEC-M-120). Sozinho, a linha chama alguém */}
        <MaisDaCasa seda moradores={varias ? undefined : { valor: 'Chamar alguém', aoTocar: () => router.push('/casa/moradores') }} />

      </View>

      {montar ? <MontarCasa aberta aoFechar={() => setMontar(false)} /> : null}
      <JanelaFaxina aberta={faxina} aoFechar={() => setFaxina(false)} />
      <JanelaComodo id={comodo} aoFechar={() => setComodo(null)} />
      <JanelaTarefa alvo={alvo} aoFechar={() => setAlvo(null)} />
    </TelaSeda>
  );
}

const s = StyleSheet.create({
  blocos: { gap: ESPACO_SEDA[4] },
  linhaTopo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: ESPACO_SEDA[3] },
  rotulo: { ...ROTULO_DO_CARTAO, flexShrink: 1 },
  numeroMedio: { fontSize: tam(28), lineHeight: tam(34), fontFamily: FONTE.regular, fontVariant: ['tabular-nums'], marginTop: tam(4) },
  rostos: { flexDirection: 'row', alignItems: 'center', minHeight: ESPACO_SEDA.toque },
  rosto: { width: tam(34), height: tam(34), borderRadius: tam(17), borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  rostoMais: { marginLeft: -tam(8) },
  numeroMenor: { fontSize: tam(24), lineHeight: tam(30), letterSpacing: -tam(0.5), fontFamily: FONTE.leve, marginTop: ESPACO_SEDA[2] },
  barra: { flexDirection: 'row', gap: tam(3), marginTop: ESPACO_SEDA[4] },
  segmento: { flex: 1, height: tam(6), borderRadius: tam(3) },
  pequeno: { fontSize: tam(14), fontFamily: FONTE.regular },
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
  moradorTexto: { fontSize: tam(10), fontFamily: FONTE.forte },
});
