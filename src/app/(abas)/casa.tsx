/* Casa na Homya Seda (DEC-M-020; enxuta pela DEC-M-120, Gus 12/12/2026): a central de tarefas e da organização de quem mora. No alto,
   o nome da casa, "Sua casa" e os rostos de quem mora (abrem Quem mora); o cartão principal com as tarefas da semana em barras e o custo
   do mês numa linha (a Casa não é central de contas, DEC-M-099); as Próximas com o check à direita; os cômodos que pedem limpeza
   (Faxina no título); a votação que espera o seu voto; e Mais da casa. Sem fileira de atalhos: cada página abre pelo bloco dela.
   As regras puras moram em regras/casaSeda.ts. */
import { ComecarDaArea, useComecarDaArea } from '@/components/comecar/Comecar';
import { GuiaDaAba, useGuiaDaAba } from '@/components/previas/GuiasSeda';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ListChecks, MessageSquare, NotebookPen, PawPrint, Sofa, Wallet } from 'lucide-react-native';

import { useAbrirCriar, useCriarDireto } from '@/components/CriarJanela';
import { JanelaComodo, JanelaFaxina } from '@/components/casa/Janelas';
import { pedirFalaNoChat, pedirFocoNoChat } from '@/dados/focoDoChat';
import { CartaoDoResultado, CORES_DA_PREVIA, PreviaDivisao, PreviaNumero } from '@/components/eu/CartaoDoResultado';
import { semanaDaCasa } from '@/dados/regras/resultadoPlus';
import { MaisDaCasa } from '@/components/casa/Mais';
import type { ChaveDaCasa } from '@/dados/regras/linhasDaCasa';
import { useCustoDaCasa } from '@/components/casa/CustosDaCasa';
import { LinhaPedido } from '@/components/casa/Pedido';
import { useSino } from '@/components/Sino';
import { JanelaTarefa, type AlvoTarefa } from '@/components/tarefas/JanelaTarefa';
import { AlvoPasseio, BlocoResumo, BotaoCriarOutra, CartaoVidro, DivisorSeda, SecaoSeda, useAviso } from '@/components/ui';
import { CartaoSugestaoIA } from '@/components/seda/CartaoSugestaoIA';
import { TelaSeda } from '@/components/ui/TelaSeda';
import { useCasa } from '@/dados/casa';
import { abrirConvite } from '@/dados/convite';
import { useDados } from '@/dados/dados';
import { useIALiberada } from '@/dados/homya2';
import { comodosDe, ehDependente, metaParaGuardar, tarefasDoComodo } from '@/dados/regras/casa';
import { resumoDasNotas, resumoDasTarefas, resumoDoMural, resumoDosComodos } from '@/dados/regras/resumos';
import { itemDaRacao, racoesAcabando, textoDaRacao, valorDosPets } from '@/dados/regras/pets';
import { jaNaLista } from '@/dados/regras/compras';
import { usePets } from '@/dados/pets';
import { useJogo } from '@/dados/pontos';
import { useTela } from '@/dados/telas';
import { cartaoDaSemana, iniciais, linhaDoComodo, sugestoesDaCasa, tarefasDaSemana } from '@/dados/regras/casaSeda';
import { secaoDaAba } from '@/dados/regras/busca';
import { useSessao } from '@/dados/sessao';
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
  const aviso = useAviso();
  const abrirCriar = useAbrirCriar();
  const criarDireto = useCriarDireto();
  const { racaoNaLista } = usePets();
  const { mural } = useJogo();
  const tela = useTela('casa');
  const comIA = useIALiberada();
  const sino = useSino();
  const custo = useCustoDaCasa(eu ?? '', dados.membros.length > 1);
  const [faxina, setFaxina] = useState(false);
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
  /* casa nova (nenhuma tarefa e nada feito): o bloco de Tarefas leva à folha Montar a Casa (DEC-M-243) */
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
  const ordemComodos = [...pedem, ...comodos.filter(x => !pedem.includes(x))];
  /* Tarefas aberta pela Casa: com as de todos e o Voltar para a Casa (como o antigo atalho) */
  const abrirTarefas = () => router.navigate({ pathname: '/tarefas', params: { de: 'casa' } });

  /* as frases dos blocos (regras/resumos.ts) */
  const primeiraAtrasada = semana.find(t => t.due_date < ctx.hoje)?.title ?? null;
  const resumoT = resumoDasTarefas(cartao, primeiraAtrasada);
  const resumoC = resumoDosComodos(pedem.map(x => ({ nome: x.r.n, texto: x.l.texto })), emDia, semNada.length);
  const racao = racoesAcabando(dados.pets, ctx.hoje).filter(x => !jaNaLista(itemDaRacao(x.p), dados.compras))[0] ?? null;
  const resumoM = resumoDoMural(dados.recados, u => primeiro(u), new Date());
  const resumoN = resumoDasNotas(dados.notas);
  const muralLigado = mural && tela.ligado('mural', true);
  const notasLigado = tela.ligado('notas', true);
  const petsLigado = tela.ligado('pets', true);
  /* o Mais da Casa só deixa de mostrar a parte que ganhou bloco acima: sem pet ou sem recado, a linha fica (cadastrar o primeiro) */
  const semNoMais: ChaveDaCasa[] = [...(notasLigado ? ['notas' as const] : []), ...(petsLigado && dados.pets.length ? ['pets' as const] : []), ...(muralLigado && resumoM ? ['mural' as const] : [])];
  return (
    <TelaSeda
      contexto={nome}
      titulo="Casa"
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
      <GuiaDaAba aba="casa" controle={{ ...guia, aberta: guia.aberta && !comeco.ocupada }} />
      <ComecarDaArea controle={comeco} linha={false} />

      <View style={s.blocos}>
        {/* A Casa organiza, o Hoje executa (Gus, 24/12/2026, DEC-M-240, print 2-telas de project-files/resumo-nas-abas): a tela inteira
            é uma pilha de blocos curtos, um por parte que a casa usa, com o estado em uma frase e os botões de organizar (criar,
            dividir, programar). Marcar e fazer ficam no Hoje. Cada bloco some quando a parte não tem nada. */}
        <AlvoPasseio nome="casa.tarefas">
          {comecar ? (
            <BlocoResumo icone={ListChecks} titulo="Tarefas" frase="Monte a casa em poucos passos" detalhe="Cômodos, as tarefas de cada um e quem faz. No fim, tudo já aparece aqui e no Hoje." acoes={[{ titulo: 'Montar a casa', principal: true, aoTocar: comeco.montar.abrir }]} />
          ) : (
            <BlocoResumo
              icone={ListChecks}
              titulo="Tarefas"
              link="Ver todas"
              aoAbrir={abrirTarefas}
              frase={resumoT.frase}
              detalhe={resumoT.detalhe}
              barra={resumoT.parte != null ? { parte: resumoT.parte, tom: cartao.atrasadas ? 'alerta' : 'ok', rotulo: `Tarefas da semana: ${cartao.feitas} de ${cartao.total} feitas` } : null}
              acoes={[
                { titulo: '+ Tarefa', principal: true, rotulo: 'Nova tarefa da casa', aoTocar: () => criarDireto('tarefa') },
                ...(varias && ctx.conclusoes.length ? [{ titulo: 'Quem fez o quê', aoTocar: () => router.push('/casa/quem-fez') }] : []),
              ]}
            />
          )}
        </AlvoPasseio>

        {/* a ideia da Mya numa linha, logo abaixo do primeiro bloco (DEC-M-140; uma só por aba, DEC-M-222) */}
        {comIA ? <CartaoSugestaoIA tela="casa" jeito="pergunta" todos /> : null}

        {/* Cômodos: o que mais pede limpeza vira a frase; o Dia da faxina e o + cômodo organizam. Sem cômodo nenhum e sem poder
            criar (dependente), o bloco some */}
        {!nova && (L.length || podeCasa) ? (
          <BlocoResumo
            icone={Sofa}
            titulo="Cômodos"
            link="Faxina"
            aoAbrir={() => setFaxina(true)}
            frase={resumoC?.frase ?? 'Nenhum cômodo ainda'}
            detalhe={resumoC ? resumoC.detalhe : 'Cozinha, sala, banheiro: cada um com as tarefas dele'}
            acoes={[
              /* todo cômodo abre a página dele (tarefas, histórico, editar): o que mais pede primeiro, os outros depois, na mesma fileira */
              ...ordemComodos.map((x, i) => ({ titulo: i ? x.r.n : `Abrir ${x.r.n}`, rotulo: `Abrir ${x.r.n}`, principal: !i && !!pedem.length, aoTocar: () => router.navigate({ pathname: '/comodo/[id]', params: { id: x.r.id } }) })),
              { titulo: 'Dia da faxina', principal: !pedem.length && !!L.length, aoTocar: () => setFaxina(true) },
              ...(podeCasa && L.length < 20 ? [{ titulo: '+ Cômodo', principal: !L.length, aoTocar: () => setComodo('novo') }] : []),
            ]}
          />
        ) : null}

        {/* Pets: a ração acabando primeiro, com o Pôr na lista (organizar a compra); sem pressa, os nomes e os cuidados da semana */}
        {petsLigado && dados.pets.length ? (
          <BlocoResumo
            icone={PawPrint}
            titulo="Pets"
            aoAbrir={() => router.push('/casa/pets')}
            frase={racao ? `A ração ${racao.p.kind === 'gato' ? 'do' : 'da'} ${racao.p.name} ${textoDaRacao(racao.r)}` : valorDosPets(dados.pets, dados.tarefas, ctx.hoje)}
            detalhe={racao ? (racao.p.food_name ?? null) : null}
            acoes={racao ? [{ titulo: 'Pôr ração na lista', principal: true, rotulo: `Pôr ${itemDaRacao(racao.p)} na lista`, aoTocar: () => {
              const x = racaoNaLista(racao.p);
              aviso(x.ja ? 'A ração já está na lista' : `Na lista: ${x.titulo ?? itemDaRacao(racao.p)}`, x.desfazer ? { desfazer: x.desfazer } : undefined);
            } }] : []}
          />
        ) : null}

        {/* Mural: o último recado e o Escrever (só com o mural ligado) */}
        {muralLigado && resumoM ? (
          <BlocoResumo icone={MessageSquare} titulo="Mural" aoAbrir={() => router.push('/casa/mural')} frase={resumoM.frase} detalhe={resumoM.detalhe} acoes={[{ titulo: 'Escrever no mural', aoTocar: () => router.push('/casa/mural') }]} />
        ) : null}

        {/* Custo da casa: o mesmo número de Finanças, que abre lá (a Casa não é central de contas, DEC-M-099) */}
        {custo ? (
          <AlvoPasseio nome="casa.custos">
            <BlocoResumo icone={Wallet} titulo="Custo da casa" link="Finanças" aoAbrir={() => router.navigate('/financas')} frase={custo.frase} detalhe={custo.detalhe} />
          </AlvoPasseio>
        ) : null}

        {/* Anotações: ficam sempre (sem nenhuma, o bloco ensina para que servem) */}
        {notasLigado ? (
          <BlocoResumo
            icone={NotebookPen}
            titulo="Anotações"
            aoAbrir={() => router.push('/notas')}
            frase={resumoN?.frase ?? 'Nenhuma anotação ainda'}
            detalhe={resumoN ? resumoN.detalhe : 'senha do wi-fi, contatos, combinados da casa'}
            acoes={resumoN ? [] : [{ titulo: '+ Anotação', aoTocar: () => router.push('/notas') }]}
          />
        ) : null}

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

        {/* criar outra parte da casa: a janela rápida da Casa (tarefa, pet, anotação, projeto…) */}
        <BotaoCriarOutra titulo="Criar outra coisa na casa" aoTocar={() => abrirCriar(secaoDaAba('casa'))} />

        {/* no Grátis, o cartão do resultado da casa (estratégia do Plus, Gus 05/12/2026), só com mais de um morador */}
        {semanaPlus ? (
          <CartaoDoResultado aba="casa" mes={mesChave()} moradores={dados.membros.length}>
            <PreviaNumero rotulo="Nos últimos 7 dias, a casa fez" valor={`${semanaPlus.total} ${semanaPlus.total === 1 ? 'tarefa' : 'tarefas'}`} nota="Quem fez cada parte:" />
            <PreviaDivisao linhas={semanaPlus.linhas.map((l, i) => ({ nome: l.id === eu ? 'Você' : l.nome, parte: l.parte, cor: CORES_DA_PREVIA[i % CORES_DA_PREVIA.length], detalhe: `${l.feitas} ${l.feitas === 1 ? 'tarefa' : 'tarefas'}` }))} />
          </CartaoDoResultado>
        ) : null}

        {/* As outras páginas da Casa (Pontos, Resumo da semana, Quem mora, Editar casa), sem as que já têm bloco acima */}
        <MaisDaCasa seda sem={semNoMais} moradores={varias ? undefined : { valor: 'Chamar alguém', aoTocar: () => router.push('/casa/moradores') }} />
      </View>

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
