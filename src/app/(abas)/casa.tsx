/* Casa na Homya Seda (DEC-M-020; enxuta pela DEC-M-120, Gus 12/12/2026): a central de tarefas e da organização de quem mora. No alto,
   o nome da casa, "Sua casa" e os rostos de quem mora (abrem Quem mora); o cartão principal com as tarefas da semana em barras e o custo
   do mês numa linha (a Casa não é central de contas, DEC-M-099); as Próximas com o check à direita; os cômodos que pedem limpeza
   (Faxina no título); a votação que espera o seu voto; e Mais da casa. Sem fileira de atalhos: cada página abre pelo bloco dela.
   As regras puras moram em regras/casaSeda.ts. */
import { ComecarDaArea, useComecarDaArea } from '@/components/comecar/Comecar';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ListChecks, Plus } from 'lucide-react-native';

import { useAbrirCriar } from '@/components/CriarJanela';
import { JanelaComodo, JanelaFaxina } from '@/components/casa/Janelas';
import { pedirFalaNoChat, pedirFocoNoChat } from '@/dados/focoDoChat';
import { CartaoDoResultado, CORES_DA_PREVIA, PreviaDivisao, PreviaNumero } from '@/components/eu/CartaoDoResultado';
import { semanaDaCasa } from '@/dados/regras/resultadoPlus';
import { MaisDaCasa } from '@/components/casa/Mais';
import { LinhaPedido } from '@/components/casa/Pedido';
import { useSino } from '@/components/Sino';
import { JanelaTarefa, type AlvoTarefa } from '@/components/tarefas/JanelaTarefa';
import { AlvoPasseio, BlocoResumo, CartaoVidro, DivisorSeda, LinhaSeda, SecaoSeda } from '@/components/ui';
import { IconeComodo } from '@/components/casa/IconeComodo';
import { CartaoSugestaoIA } from '@/components/seda/CartaoSugestaoIA';
import { CampoDaTela, TelaSeda } from '@/components/ui/TelaSeda';
import { useCasa } from '@/dados/casa';
import { abrirConvite } from '@/dados/convite';
import { useDados } from '@/dados/dados';
import { useIALiberada } from '@/dados/homya2';
import { comodosDe, ehDependente, metaParaGuardar, tarefasDoComodo } from '@/dados/regras/casa';
import { resumoDasTarefas } from '@/dados/regras/resumos';
import { cartaoDaSemana, iniciais, linhaDoComodo, sugestoesDaCasa, tarefasDaSemana } from '@/dados/regras/casaSeda';
import { secaoDaAba } from '@/dados/regras/busca';
import { useSessao } from '@/dados/sessao';
import { JanelaEditarCasa } from '@/components/casa/EditarCasa';
import { mesChave } from '@/lib/datas';
import { useSeda } from '@/tema/TemaProvider';
import { ESPACO_SEDA } from '@/tema/seda';
import { FONTE, ROTULO_DO_CARTAO } from '@/tema/tokens';
import { tam } from '@/tema/escala';

export default function Casa() {
  const { casa } = useSessao();
  const { dados, eu, doBanco } = useDados();
  /* a prévia do Plus: a semana de cada morador (estratégia do Plus, Gus 05/12/2026) */
  const semanaPlus = useMemo(() => semanaDaCasa(dados.conclusoes, dados.membros), [dados.conclusoes, dados.membros]);
  const { ctx, podeCasa, guardarMetaDaSemana } = useCasa();
  const { cores } = useSeda();
  const router = useRouter();
  const abrirCriar = useAbrirCriar();
  const comIA = useIALiberada();
  const sino = useSino();
  const [faxina, setFaxina] = useState(false);
  const [editar, setEditar] = useState(false);
  const comeco = useComecarDaArea('casa');
  const [comodo, setComodo] = useState<string | null>(null);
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

  /* as Próximas são da casa toda: o filtro de pessoa saiu (DEC-M-120), o nome de quem faz está em cada linha e em "Ver todas" */
  const semana = useMemo(() => (ctx ? tarefasDaSemana(ctx, 'todos') : []), [ctx]);
  /* o cartão do alto é sempre da casa toda */
  const cartao = useMemo(() => (ctx ? cartaoDaSemana(ctx, 'todos') : null), [ctx]);
  if (!casa || !ctx || !eu || !cartao) return null;

  const nome = dados.casa.nome || casa.name;
  const varias = dados.membros.length > 1;

  /* a votação que espera o seu voto vem com a resposta na linha (o mesmo pedido do sino) */
  const pedidosDeVoto = sino.pedidos.filter(p => p.k === 'voto' && p.v);
  const abertas = dados.tarefas.filter(t => t.status === 'open').length;
  /* casa nova (nenhuma tarefa e nada feito): o bloco de Tarefas leva à folha Montar a Casa (DEC-M-246) */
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
  const pedem = medidos.filter(x => x.l.tom);
  const ordemComodos = [...pedem, ...comodos.filter(x => !pedem.includes(x))];
  /* Tarefas aberta pela Casa: com as de todos e o Voltar para a Casa (como o antigo atalho) */
  const abrirTarefas = () => router.navigate({ pathname: '/tarefas', params: { de: 'casa' } });

  /* as frases dos blocos (regras/resumos.ts) */
  const primeiraAtrasada = semana.find(t => t.due_date < ctx.hoje)?.title ?? null;
  const resumoT = resumoDasTarefas(cartao, primeiraAtrasada);
  return (
    <TelaSeda
      contexto={nome}
      titulo="Casa"
      semTitulo
      aoTocarTitulo={podeCasa ? { rotulo: 'Editar casa', aoTocar: () => setEditar(true) } : undefined}
      ia={{ sugestoes, aba: 'casa', dica: 'Peça ou anote algo…', aoTocar: () => (comIA ? (pedirFocoNoChat(), router.push('/pedir')) : abrirCriar(secaoDaAba('casa'))), aoFalar: comIA ? () => (pedirFalaNoChat(), router.push('/pedir')) : undefined }}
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
      <ComecarDaArea controle={comeco} linha={false} />

      <View style={s.blocos}>
        {/* A Casa organiza, o Hoje executa (Gus, 24/12/2026, DEC-M-240, print 2-telas de project-files/resumo-nas-abas): a tela inteira
            é uma pilha de blocos curtos, um por parte que a casa usa, com o estado em uma frase e os botões de organizar (criar,
            dividir, programar). Marcar e fazer ficam no Hoje. Cada bloco some quando a parte não tem nada. */}
        {/* sem cartão no alto (Marcel, 31/12/2026, DEC-M-260): a Casa abre nos cômodos; Tarefas e Anotações são linhas de
            "Mais da Casa". Só a casa nova ganha o primeiro passo */}
        {comecar ? <BlocoResumo icone={ListChecks} titulo="Tarefas" frase="Monte a casa em poucos passos" detalhe="Cômodos, as tarefas de cada um e quem faz. No fim, tudo já aparece aqui e no Hoje." acoes={[{ titulo: 'Montar a casa', principal: true, aoTocar: comeco.montar.abrir }]} /> : null}

        {/* o campo da Mya no alto, como nas outras abas */}
        <CampoDaTela />

        {/* a ideia da Mya numa linha, logo abaixo do primeiro bloco (DEC-M-140; uma só por aba, DEC-M-222) */}
        {comIA ? <CartaoSugestaoIA tela="casa" jeito="pergunta" todos /> : null}

        {/* Cômodos: um por linha, os que pedem limpeza primeiro. Sem cômodo nenhum e sem poder criar (dependente), a seção some */}
        {!nova && (L.length || podeCasa) ? (
          <SecaoSeda titulo="Cômodos" acao={L.length ? { titulo: 'Faxina', rotulo: 'Dia da faxina', aoTocar: () => setFaxina(true) } : undefined}>
            <CartaoVidro>
              {ordemComodos.map((x, i) => (
                <View key={x.r.id}>
                  {i ? <DivisorSeda /> : null}
                  <LinhaSeda
                    marca={<IconeComodo id={x.r.id} nome={x.r.n} icone={x.r.i} tamanho={20} />}
                    titulo={x.r.n}
                    rotulo={`Abrir ${x.r.n}, ${x.tem ? x.l.texto : 'sem tarefas'}`}
                    valor={x.tem ? x.l.texto : 'sem tarefas'}
                    tomValor={x.l.tom ? 'alerta' : 'texto-suave'}
                    aoTocar={() => router.navigate({ pathname: '/comodo/[id]', params: { id: x.r.id } })}
                  />
                </View>
              ))}
              {podeCasa && L.length < 20 ? (
                <>
                  {L.length ? <DivisorSeda /> : null}
                  <LinhaSeda icone={Plus} titulo="Novo cômodo" detalhe={L.length ? undefined : 'Cozinha, sala, banheiro: cada um com as tarefas dele'} aoTocar={() => setComodo('novo')} />
                </>
              ) : null}
            </CartaoVidro>
          </SecaoSeda>
        ) : null}

        {/* o Custo da casa saiu (DEC-M-255): é o mesmo número de Finanças, a um toque no menu */}
        {/* A votação que espera a sua resposta; o que os outros fizeram mora no sino */}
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

        {/* criar é no + de baixo; o "Criar outra coisa na casa" repetia (DEC-M-255) */}
        {/* no Grátis, o cartão do resultado da casa (estratégia do Plus, Gus 05/12/2026), só com mais de um morador */}
        {semanaPlus ? (
          <CartaoDoResultado aba="casa" mes={mesChave()} moradores={dados.membros.length}>
            <PreviaNumero rotulo="Nos últimos 7 dias, a casa fez" valor={`${semanaPlus.total} ${semanaPlus.total === 1 ? 'tarefa' : 'tarefas'}`} nota="Quem fez cada parte:" />
            <PreviaDivisao linhas={semanaPlus.linhas.map((l, i) => ({ nome: l.id === eu ? 'Você' : l.nome, parte: l.parte, cor: CORES_DA_PREVIA[i % CORES_DA_PREVIA.length], detalhe: `${l.feitas} ${l.feitas === 1 ? 'tarefa' : 'tarefas'}` }))} />
          </CartaoDoResultado>
        ) : null}

        {/* As outras páginas da Casa (Pontos, Resumo da semana, Quem mora, Editar casa), sem as que já têm bloco acima */}
        <MaisDaCasa seda extras={comecar ? [] : [{ k: 'tarefas', icone: ListChecks, titulo: 'Tarefas', valor: cartao.atrasadas ? `${cartao.atrasadas} ${cartao.atrasadas === 1 ? 'atrasada' : 'atrasadas'}` : resumoT.frase, aoTocar: abrirTarefas }]} moradores={varias ? undefined : { valor: 'Chamar alguém', aoTocar: () => router.push('/casa/moradores') }} />
      </View>

      <JanelaEditarCasa aberta={editar} aoFechar={() => setEditar(false)} />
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
  rostos: { flexDirection: 'row', alignItems: 'center', minHeight: ESPACO_SEDA.toque },
  rosto: { width: tam(34), height: tam(34), borderRadius: tam(17), borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  rostoMais: { marginLeft: -tam(8) },
  numeroMenor: { fontSize: tam(24), lineHeight: tam(30), letterSpacing: -tam(0.5), fontFamily: FONTE.leve, marginTop: ESPACO_SEDA[2] },
  barra: { flexDirection: 'row', gap: tam(3), marginTop: ESPACO_SEDA[4] },
  segmento: { flex: 1, height: tam(6), borderRadius: tam(3) },
  pequeno: { fontSize: tam(14), fontFamily: FONTE.regular },
  mini: { fontSize: tam(13), fontFamily: FONTE.regular },
  detalhe: { fontSize: tam(15), lineHeight: tam(21), fontFamily: FONTE.regular },
  comecar: { gap: ESPACO_SEDA[2] },
  botoes: { flexDirection: 'row', marginTop: ESPACO_SEDA[2] },
  comodo: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center' },
  comodoMais: { marginTop: ESPACO_SEDA[3] },
  comodoNome: { flex: 1, fontSize: tam(16), fontFamily: FONTE.media },
  comodoBarra: { marginTop: ESPACO_SEDA[2] },
  semNada: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: tam(6) },
  semNadaNome: { minHeight: ESPACO_SEDA.toque, justifyContent: 'center' },
  adicionar: { flexDirection: 'row', alignItems: 'center', gap: ESPACO_SEDA[2], minHeight: ESPACO_SEDA.toque },
  moradorTexto: { fontSize: tam(10), fontFamily: FONTE.forte },
});
