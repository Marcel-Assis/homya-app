/* Hoje: o que eu faço hoje? O bom-dia grande e fino, com o nome em negrito; logo abaixo, a capa Agora (o cartão preto
   com o sol) com a próxima coisa e o botão que resolve; depois, o resto do dia numa lista só (o que venceu, o que tem hora,
   o resto), até 8 linhas e "Ver mais", com o gasto do carro que venceu e os hábitos de hoje (o toque do dia na linha, como
   "+ copo"); o pedido que vence hoje, inteiro, acima da lista; a linha do mercado e a "Para você responder (N)",
   que abre o sino; o que você já fez hoje, recolhido; as anotações (até 3 e a Nova); depois das 20h, o Amanhã; o Próximo passo; e, no fim, a linha da casa
   e o Editar (os blocos que a pessoa liga). Só o que é seu. */
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { useMetas } from "@/dados/metas";
import { metaNoHoje } from "@/dados/regras/metas";
import { Pressable, ScrollView, View } from "react-native";
import { cn } from "@/lib/cn";
import { COR_DO_ASSUNTO } from "@/tema/tokens";
import { useRouter } from "expo-router";
import {
  Bell,
  CalendarDays,
  Check,
  Film,
  Flag,
  ListChecks,
  ShoppingCart,
  Wallet,
} from "lucide-react-native";

import { useAbrirAnotar } from "@/components/Anotar";
import { LinhaPedido } from "@/components/casa/Pedido";
import { JanelaCarroFeito, JanelaPagar } from "@/components/dinheiro/Janelas";
import { ResultadoDaLiga } from "@/components/casa/ResultadoDaLiga";
import { useResultadoDaLiga } from "@/dados/liga";
import {
  BlocoAmanha,
  EditarHoje,
  LinhaDaCasa,
  LinhaDaSurpresa,
  NaCasa,
  PassarParaAlguem,
  PrimeirosPassos,
  ProximoPasso,
  ProximosDias,
  ResumosDeUmaVez,
  SuaSemana,
  useBlocosDoHoje,
  usePrimeirosPassos,
} from "@/components/hoje/Blocos";
import { LinhaHabito } from "@/components/eu/LinhaHabito";
import { useHojeDoDia } from "@/components/hoje/useHojeDoDia";
import { useSino } from "@/components/Sino";
import {
  JanelaCompromisso,
  type AlvoCompromisso,
} from "@/components/tarefas/JanelaCompromisso";
import {
  JanelaTarefa,
  type AlvoTarefa,
} from "@/components/tarefas/JanelaTarefa";
import { LinhaAtrasadas } from "@/components/tarefas/LinhaAtrasadas";
import { useAcoesDaTarefa } from "@/components/tarefas/acoes";
import { useTarefas } from "@/dados/tarefas";
import { LinhaBloco, concluirBloco } from "@/components/tarefas/LinhaBloco";
import {
  Abre,
  Anel,
  CaixaDoIcone,
  Capa,
  EtiquetaNovoLugar,
  Grupo,
  Icone,
  Linha,
  LinhaItem,
  SetaQueGira,
  Texto,
  nivelDaComemoracao,
  useAviso,
  useComemorar,
  useNovoLugar,
} from "@/components/ui";
import { OQueMudou } from "@/components/hoje/OQueMudou";
import { AvisoInstalar } from "@/components/hoje/Instalar";
import { useDicas } from "@/dados/dicas";
import { Tela } from "@/components/ui/Tela";
import { pedidosDoHoje } from "@/dados/regras/pedidos";
import { MOEDAS } from "@/dados/regras/dinheiro";
import { useDados } from "@/dados/dados";
import { useHabitos } from "@/dados/habitos";
import { feitas } from "@/dados/regras/habitos/dieta";
import {
  cortar,
  ehMinha,
  type Conta,
  type ItemHoje,
} from "@/dados/regras/hoje";
import {
  atrasadasDe,
  filtrar,
  fmtMin,
  previsaoDoDia,
} from "@/dados/regras/tarefas";
import { segundosNaTarefa, useCronometro } from "@/dados/cronometro";
import { linhaDoMercado } from "@/dados/regras/hoje-mais";
import type { ItemCarro } from "@/dados/regras/carro";
import { useSessao } from "@/dados/sessao";
import { useFocoEu, useTela } from "@/dados/telas";
import {
  sobraDaVerba,
  totalCarrinho,
  ultimosPrecos,
} from "@/dados/regras/compras";
import {
  brl,
  DIAS_SEMANA,
  diaPorExtenso,
  hojeStr,
  saudacao,
} from "@/lib/datas";
import { DiaEscolhido } from "@/components/hoje/DiaEscolhido";

/* o valor da conta na linha e no Agora: em real, ou em dólar e euro quando a conta é nessa moeda */
const valorDaConta = (i: Extract<ItemHoje, { tipo: "conta" }>) =>
  (i.est ? "~" : "") +
  (i.moeda && MOEDAS[i.moeda]
    ? brl(i.valor!).replace("R$", MOEDAS[i.moeda])
    : brl(i.valor!));

export default function Hoje() {
  const { casa, sessao } = useSessao();
  const { dados, eu, carregando, concluir, desconcluir, pagar, feita } =
    useDados();
  const aviso = useAviso();
  const comemorar = useComemorar();
  const acoes = useAcoesDaTarefa();
  const { moverAtrasadas } = useTarefas();
  const anotar = useAbrirAnotar();
  const router = useRouter();
  /* a página da conta (Dinheiro), no mês da linha; o voltar diz Hoje */
  const abrirConta = (c: Conta, mes?: string) =>
    router.push({
      pathname: "/conta/[id]",
      params: { id: c.id, de: "hoje", ...(mes ? { mes } : {}) },
    });
  const sino = useSino();
  /* o pedido que vence hoje vai inteiro no alto; os outros viram a linha "Para você responder", que abre o sino */
  const P = pedidosDoHoje(sino.pedidos);
  const [verMais, setVerMais] = useState(false);
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const [verFeitas, setVerFeitas] = useState(false);
  /* a conta que varia, dividida ou em outra moeda abre a mesma janela de pagar de Dinheiro */
  const [pagarConta, setPagarConta] = useState<{ c: Conta; k: string } | null>(
    null,
  );
  const bloco = useBlocosDoHoje();
  const passos = usePrimeirosPassos();
  const focoEu = useFocoEu();
  /* o fechamento do mês da liga, uma vez (Gus, 01/11) */
  const [resultado, fecharResultado] = useResultadoDaLiga();
  const [alvo, setAlvo] = useState<AlvoTarefa>(null);
  const [comp, setComp] = useState<AlvoCompromisso>(null);
  /* o dia tocado na semana do alto (Gus, 01/11); null = hoje */
  const [diaSel, setDiaSel] = useState<string | null>(null);
  const outroDia = diaSel && diaSel !== hojeStr() ? diaSel : null;
  const nome = casa?.display_name ?? "você";
  const diasComFeito = useMemo(() => {
    const eu = sessao?.user.id;
    const ds = new Set<string>();
    for (const c of dados.conclusoes ?? [])
      if (c.user_id === eu && c.completed_at)
        ds.add(diaLocal(new Date(c.completed_at)));
    return ds;
  }, [dados.conclusoes, sessao?.user.id]);
  const dia = diaPorExtenso();
  const { definirDia, registrar } = useHabitos();
  const [carroItem, setCarroItem] = useState<ItemCarro | null>(null);
  /* o seu dia (o mesmo do widget Hoje): a lista, o resumo e o texto da capa */
  const { h, R, TR, ctxH } = useHojeDoDia();

  /* o círculo: conclui a tarefa ou paga a conta, com Desfazer no aviso */
  const resolver = (i: ItemHoje) => {
    if (i.tipo === "tarefa") {
      const desfazer = concluir(i.t);
      const faltam =
        (h?.itens.filter(
          (x) =>
            x.tipo !== "compromisso" &&
            x.tipo !== "filme" &&
            !(x.tipo === "bloco" && !x.dentro.length),
        ).length ?? 1) - 1;
      /* a última do dia: a comemoração inteira (o cartão já diz "Dia fechado"; o aviso fica com o Desfazer) */
      const festa = !faltam && nivelDaComemoracao() >= 3;
      aviso(faltam || festa ? feita(i.t) : "Dia fechado! Tudo feito por hoje", {
        desfazer,
      });
      if (festa) comemorar();
    } else if (i.tipo === "bloco" && i.dentro.length) {
      concluirBloco(i, concluir, aviso);
    } else if (i.tipo === "conta") {
      if (!i.simples || i.valor == null)
        return setPagarConta({ c: i.c, k: i.mes });
      aviso(`${i.titulo}: paga, ${brl(i.valor)}`, { desfazer: pagar(i) });
    } else if (i.tipo === "etapa") {
      aviso(`Etapa feita: ${i.titulo}`, {
        desfazer: registrar(i.g, 1, { note: i.x.id }).desfazer,
      });
    } else if (i.tipo === "refeicao" && ctxH) {
      const L = [...feitas(i.g, ctxH), i.m];
      aviso(`Refeição marcada: ${i.titulo}`, {
        desfazer: definirDia(i.g, L.length, ctxH.hoje, null, { m: L }),
      });
    }
  };
  const linha = (i: ItemHoje) =>
    i.tipo === "bloco" ? (
      <LinhaBloco key={i.id} i={i} aoAbrir={(t) => setAlvo({ t })} />
    ) : i.tipo === "habito" && ctxH ? (
      <LinhaHabito
        key={i.id}
        g={i.g}
        c={ctxH}
        rapido
        aoAbrir={() =>
          router.navigate({
            pathname: "/habito/[id]",
            params: { id: i.g.id, de: "hoje" },
          })
        }
      />
    ) : i.tipo === "carro" ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        direita={i.valor != null ? brl(i.valor) : undefined}
        cor={COR_DO_ASSUNTO.conta}
        rotuloConcluir={`Marcar ${i.titulo} como feita`}
        abreAntes
        aoConcluir={() => setCarroItem(i.it)}
        aoTocar={() => router.navigate("/carro")}
        rotuloTocar={`Abrir o carro: ${i.titulo}`}
      />
    ) : i.tipo === "refeicao" && ctxH ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        cor={COR_DO_ASSUNTO.habito}
        rotuloConcluir={`Marcar ${i.titulo}`}
        aoConcluir={() => resolver(i)}
        aoTocar={() =>
          router.navigate({
            pathname: "/habito/[id]",
            params: { id: i.g.id, de: "hoje" },
          })
        }
        rotuloTocar={`Abrir a dieta: ${i.titulo}`}
      />
    ) : i.tipo === "etapa" ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        cor={COR_DO_ASSUNTO.tarefa}
        rotuloConcluir={`Marcar a etapa ${i.titulo} como feita`}
        aoConcluir={() => resolver(i)}
        aoTocar={() =>
          router.navigate({ pathname: "/projeto/[id]", params: { id: i.g.id } })
        }
        rotuloTocar={`Abrir o projeto ${i.g.title}`}
      />
    ) : i.tipo === "filme" ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        icone={Film}
        cor={COR_DO_ASSUNTO.casa}
        aoTocar={() =>
          router.navigate({
            pathname: "/casa/filme/[id]",
            params: { id: i.ref },
          })
        }
        rotuloTocar={`Filme ${i.titulo}`}
      />
    ) : i.tipo === "atrasadas" ? (
      /* a carteira e o › no lugar do círculo: a linha abre Dinheiro, não paga as contas de uma vez */
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        icone={Wallet}
        cor={COR_DO_ASSUNTO.conta}
        seta
        detalhe={i.detalhe}
        estado={i.estado}
        direita={(i.est ? "~" : "") + brl(i.valor)}
        aoTocar={() => router.navigate("/dinheiro")}
        rotuloTocar={`${i.titulo}, ${brl(i.valor)}: abrir em Dinheiro`}
      />
    ) : i.tipo === "compromisso" ? (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        icone={CalendarDays}
        cor={COR_DO_ASSUNTO.compromisso}
        aoTocar={() => setComp({ e: i.e })}
      />
    ) : (
      <LinhaItem
        key={i.id}
        titulo={i.titulo}
        detalhe={i.detalhe}
        estado={i.estado}
        direita={
          i.tipo === "conta" && i.valor != null ? valorDaConta(i) : undefined
        }
        cor={i.tipo === "conta" ? COR_DO_ASSUNTO.conta : COR_DO_ASSUNTO.tarefa}
        rotuloConcluir={
          i.tipo === "conta" ? `Pagar ${i.titulo}` : `Concluir ${i.titulo}`
        }
        aoConcluir={() => resolver(i)}
        abreAntes={i.tipo === "conta" && (!i.simples || i.valor == null)}
        aoTocar={
          i.tipo === "tarefa"
            ? () => setAlvo({ t: i.t })
            : i.tipo === "conta"
              ? () => abrirConta(i.c, i.mes)
              : undefined
        }
        rotuloTocar={i.tipo === "conta" ? `Abrir ${i.titulo}` : undefined}
        acoes={i.tipo === "tarefa" ? acoes(i.t) : undefined}
      />
    );

  const resto = h?.itens ?? [];
  /* a previsão do que falta hoje, pela média de cada tarefa, menos o cronômetro que já rodou; só quando todas têm média */
  useCronometro(); // redesenha quando o cronômetro liga, pausa ou para
  const prev = previsaoDoDia(
    resto.flatMap((i) =>
      i.tipo === "tarefa" ? [i.t] : i.tipo === "bloco" ? i.dentro : [],
    ),
    dados.conclusoes,
    (id) => segundosNaTarefa(id) ?? 0,
  );
  const minHoje = (h?.feitas ?? []).reduce((s, c) => s + (c.minutes ?? 0), 0);
  const atrasadas = eu
    ? atrasadasDe(
        dados.tarefas.filter((t) => ehMinha(t, eu, dados.membros)),
        hojeStr(),
        eu,
        dados.membros,
      )
    : [];
  const { vis, resto: nMais } = cortar(resto);
  /* a última atrasada que aparece na lista: a linha de mover vem logo abaixo dela */
  const ultimaAtrasada = [...(verMais ? resto : vis)]
    .reverse()
    .find(
      (i) => i.tipo === "tarefa" && atrasadas.some((t) => t.id === i.id),
    )?.id;
  const passoNoAlto = resto.length <= 3;
  /* a meta mais atrás do ritmo, com a próxima ação, no fim de "Para hoje" (fora quando a ação já está na lista) */
  const { metas, fontes } = useMetas();
  const naMeta = useMemo(
    () =>
      eu
        ? metaNoHoje(
            metas,
            fontes,
            new Set(
              resto.flatMap((i) => [
                i.id,
                ...(i.tipo === "habito" ? [i.g.id] : []),
                ...(i.tipo === "tarefa" ? [i.t.id] : []),
              ]),
            ),
            eu,
          )
        : null,
    [metas, fontes, resto, eu],
  );
  const linhaDaMeta = naMeta ? (
    <LinhaItem
      key={naMeta.id}
      titulo={naMeta.titulo}
      detalhe={naMeta.detalhe}
      icone={Flag}
      seta
      aoTocar={() =>
        router.navigate({ pathname: "/meta/[id]", params: { id: naMeta.m.id } })
      }
      rotuloTocar={`${naMeta.titulo}, próximo passo da meta ${naMeta.m.title}. Abrir a meta`}
    />
  ) : null;
  /* a verba e o dia do mercado seguem o Editar de Compras (as mesmas chaves do PWA) */
  const telaCompras = useTela("compras");
  const precos = useMemo(
    () => ultimosPrecos(dados.itensIdas, dados.idas),
    [dados.itensIdas, dados.idas],
  );
  const verba = telaCompras.ligado("verba", true)
    ? sobraDaVerba(
        dados.mercado,
        totalCarrinho(dados.compras),
        dados.idas,
        hojeStr(),
      )
    : null;
  const novoTarefas = useNovoLugar("dicatarefas");
  const { marcar: marcarDica } = useDicas();
  const mercado = linhaDoMercado(
    dados.mercado,
    dados.compras,
    precos,
    verba?.sobra ?? null,
    hojeStr(),
  );

  return (
    <Tela
      rolagem={rolagem}
      titulo="Hoje"
      tituloBarra={`Hoje · ${dia.split(",")[0].slice(0, 3)} ${new Date().getDate()}`}
      contexto={dia[0].toUpperCase() + dia.slice(1)}
      cabecalho={
        <View>
          {/* Suave (Gus, 01/11): a saudação com o seu nome em lilás e a semana logo abaixo, como no Lóvi */}
          <Texto estilo="chamada" accessibilityRole="header">
            {saudacao()},{" "}
            <Texto estilo="chamada" className="text-nome">
              {nome}
            </Texto>
          </Texto>
          <SemanaDoTopo
            feitos={diasComFeito}
            escolhido={outroDia ?? hojeStr()}
            aoEscolher={(d) => (
              setDiaSel(d === hojeStr() ? null : d),
              rolagem.current?.scrollTo?.({ y: 0, animated: true })
            )}
          />
        </View>
      }
    >
      {outroDia ? (
        <DiaEscolhido
          dia={outroDia}
          aoHoje={() => setDiaSel(null)}
          aoTarefa={(t, d) => setAlvo({ t, dia: d })}
          aoCompromisso={(e, d) => setComp({ e, dia: d })}
        />
      ) : (
        <>
          {/* na web do celular: instalar na tela inicial, ou trocar o ícone do Homya antigo (some no X, por um tempo) */}
          <AvisoInstalar />
          {/* 1. O resumo do dia (Gus, 25/10): quanto do seu dia já foi feito, num anel, e o que ainda espera você */}
          <Capa className="mb-6" rotulo="Seu dia">
            <View className="flex-row items-center gap-4">
              {R && R.total ? (
                <Anel
                  pct={R.feitas / R.total}
                  sobreCapa
                  rotulo={`${R.feitas} de ${R.total} feitas hoje`}
                  tamanho={64}
                />
              ) : null}
              <View className="flex-1">
                <Texto estilo="titulo" className="font-regular text-capa-texto">
                  {carregando && !R?.total ? "Abrindo o seu dia…" : TR.titulo}
                </Texto>
                {TR.linha ? (
                  <Texto
                    estilo="detalhe"
                    className="mt-1 text-capa-texto opacity-80"
                  >
                    {TR.linha}
                  </Texto>
                ) : null}
              </View>
            </View>
            {TR.botao && !carregando ? (
              <View className="mt-4 flex-row">
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    TR.botao === "tarefas"
                      ? router.navigate("/tarefas")
                      : anotar()
                  }
                  className="min-h-toque flex-row items-center gap-2 rounded-full bg-primary px-5 active:opacity-80"
                >
                  <Texto estilo="botao" className="text-primary-foreground">
                    {TR.botao === "tarefas" ? "Abrir Tarefas" : "Anotar"}
                  </Texto>
                </Pressable>
              </View>
            ) : null}
          </Capa>

          {/* casa nova ou dia com pouca coisa (até 3 linhas): o Próximo passo logo abaixo do Seu dia, sem ficar atrás do + e abaixo
          da dobra (curadoria 01/11, aprovado pelo Gus); com o dia cheio, ele volta para o fim */}
          {bloco("passo") && !passos && passoNoAlto ? <ProximoPasso /> : null}

          {/* quem já usava o site: o que mudou de lugar, até o "Entendi" */}
          <OQueMudou />

          {/* casa nova: os primeiros passos, que ensinam o Anotar */}
          {passos ? <PrimeirosPassos p={passos} /> : null}

          {/* 2. O pedido que vence hoje (votação que fecha, surpresa, sequência), com a resposta na linha */}
          {P.alto ? (
            <Grupo rotulo={P.alto.k === "parado" ? "Para você" : "Vence hoje"}>
              <LinhaPedido p={P.alto} />
            </Grupo>
          ) : null}

          {/* 3. O resto do dia */}
          {resto.length ? (
            <View>
              <Grupo
                rotulo={`Para hoje · ${resto.length}`}
                nota={
                  prev && prev.known === prev.n
                    ? `Previsão: ~${fmtMin(prev.min)} para o que falta hoje`
                    : undefined
                }
              >
                {/* com uma atrasada já aparece: mover para amanhã num toque tira o peso do vermelho (aversão à perda, curadoria 01/11).
                    Logo abaixo da última atrasada, para a pessoa ver o que vai mudar de data (Gus 01/11: no alto da lista confundia) */}
                {(verMais ? resto : vis).flatMap((i) => {
                  const l = vis.includes(i) ? (
                    linha(i)
                  ) : (
                    <Abre key={i.id}>{linha(i)}</Abre>
                  );
                  return i.tipo === "tarefa" && i.id === ultimaAtrasada
                    ? [
                        l,
                        <LinhaAtrasadas
                          key="mover-atrasadas"
                          ts={atrasadas}
                          mover={moverAtrasadas}
                        />,
                      ]
                    : [l];
                })}
                {atrasadas.length && !ultimaAtrasada ? (
                  <LinhaAtrasadas ts={atrasadas} mover={moverAtrasadas} />
                ) : null}
                {/* a meta fica sempre à vista, antes do Ver mais */}
                {linhaDaMeta}
                {nMais ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: verMais }}
                    onPress={() => setVerMais((v) => !v)}
                    className="min-h-toque flex-row items-center px-4 py-3"
                  >
                    <Texto className="flex-1 font-media">
                      {verMais ? "Ver menos" : `Ver mais ${nMais}`}
                    </Texto>
                    <SetaQueGira aberta={verMais} />
                  </Pressable>
                ) : null}
              </Grupo>
            </View>
          ) : linhaDaMeta ? (
            <Grupo rotulo="Para hoje">{linhaDaMeta}</Grupo>
          ) : null}

          <PassarParaAlguem />

          {/* 4. O mercado, todas as tarefas e o que espera a sua resposta, a um toque */}
          <Grupo>
            {mercado && bloco("mercado") ? (
              <LinhaItem
                titulo={mercado.titulo}
                detalhe={mercado.detalhe}
                estado={mercado.estado}
                icone={ShoppingCart}
                cor={COR_DO_ASSUNTO.mercado}
                seta
                aoTocar={() => router.navigate("/compras")}
                rotuloTocar={`${mercado.titulo}: ${mercado.detalhe.join(", ")}. Abrir Compras`}
              />
            ) : bloco("mercado") ? (
              /* a lista vazia continua à vista: é o caminho mais curto para Compras, que mora na Casa (avaliação de iniciantes, 30/10) */
              <Linha
                icone={ShoppingCart}
                cor={COR_DO_ASSUNTO.mercado}
                titulo="Lista de compras"
                valor="vazia"
                aoTocar={() => router.navigate("/compras")}
              />
            ) : null}
            <Linha
              icone={ListChecks}
              cor={COR_DO_ASSUNTO.tarefa}
              titulo="Suas tarefas"
              valor={String(
                filtrar(dados.tarefas, "seu", eu ?? "", dados.membros).length,
              )}
              direita={novoTarefas ? <EtiquetaNovoLugar /> : null}
              aoTocar={() => (
                novoTarefas && marcarDica("dicatarefas"),
                router.navigate("/tarefas")
              )}
            />
            {P.resto.length ? (
              <Linha
                icone={Bell}
                titulo="Para você responder"
                valor={String(P.n)}
                aoTocar={sino.abrir}
              />
            ) : null}
            {/* a surpresa do dia, para todo mundo saber que existe (Gus, 01/11) */}
            <LinhaDaSurpresa />
            {/* o que já foi feito, recolhido na última linha dos atalhos */}
            {h?.feitas.length ? (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: verFeitas }}
                onPress={() => setVerFeitas((v) => !v)}
                className="min-h-toque flex-row items-center gap-3 px-4 py-3"
              >
                <CaixaDoIcone>
                  <Icone icone={Check} tamanho={20} cor="success" />
                </CaixaDoIcone>
                <Texto className="flex-1">
                  {h.feitas.length} {h.feitas.length === 1 ? "feita" : "feitas"}{" "}
                  hoje{minHoje ? ` · ${fmtMin(minHoje)}` : ""}
                </Texto>
                <SetaQueGira aberta={verFeitas} />
              </Pressable>
            ) : null}
            {verFeitas && h
              ? h.feitas.map((c) => (
                  <Abre key={c.id}>
                    <LinhaItem
                      titulo={c.title}
                      feito
                      rotuloConcluir={`Desmarcar ${c.title}`}
                      aoDesmarcar={() => (
                        desconcluir(c),
                        aviso(`${c.title}: volta para a lista`)
                      )}
                    />
                  </Abre>
                ))
              : null}
          </Grupo>

          {/* 5. As anotações, a um toque (Gus, 26/10) */}

          {/* 6. Planejar amanhã à noite, o Próximo passo e, no fim, a porta da Casa */}
          {bloco("proximos") ? <ProximosDias /> : null}
          {bloco("amanha") ? <BlocoAmanha /> : null}
          {bloco("passo") && !passos && !passoNoAlto ? <ProximoPasso /> : null}
          {/* a porta da casa: morando sozinho(a), a Sua semana; com "O que é meu", a Sua semana e a casa a par; senão, a linha da casa */}
          {bloco("casa") && !passos && (dados.casa.sozinho || focoEu) ? (
            <SuaSemana />
          ) : null}
          {bloco("casa") && !passos && !dados.casa.sozinho && focoEu ? (
            <NaCasa />
          ) : null}
          {bloco("casa") && !passos && !dados.casa.sozinho && !focoEu ? (
            <LinhaDaCasa />
          ) : null}
          <ResumosDeUmaVez casaToda={!dados.casa.sozinho && !focoEu} />
          <EditarHoje />
        </>
      )}

      <JanelaPagar
        alvo={pagarConta}
        aoFechar={() => setPagarConta(null)}
        aoAbrirConta={(c) => (
          setPagarConta(null),
          abrirConta(c, pagarConta?.k)
        )}
      />
      <JanelaCarroFeito item={carroItem} aoFechar={() => setCarroItem(null)} />
      <JanelaTarefa alvo={alvo} aoFechar={() => setAlvo(null)} />
      <JanelaCompromisso alvo={comp} aoFechar={() => setComp(null)} />
      <ResultadoDaLiga r={resultado} aoFechar={fecharResultado} />
    </Tela>
  );
}

const diaLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const SIGLAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

/* a semana no alto do Hoje (Suave): hoje na cor de destaque, o dia escolhido num quadradinho com sombra e um ponto embaixo dos dias
   em que você fez algo. Cada dia se toca (Gus, 01/11): o que passou mostra como foi, o que vem mostra o que espera você; deslizar
   para os lados anda 7 dias (4 vezes para trás e 4 para a frente). Hoje fica sempre no meio, com 3 dias antes e 3 depois (Gus, 01/11) */
const SEMANAS = 4;
function SemanaDoTopo({
  feitos,
  escolhido,
  aoEscolher,
}: {
  feitos: Set<string>;
  escolhido: string;
  aoEscolher: (d: string) => void;
}) {
  const h = new Date();
  /* o primeiro dia da faixa: 3 antes de hoje, para hoje cair no centro */
  const ini = new Date(h.getFullYear(), h.getMonth(), h.getDate() - 3);
  const hoje = diaLocal(h);
  const [larg, setLarg] = useState(0);
  const rolar = useRef<ComponentRef<typeof ScrollView>>(null);
  /* abre na faixa de hoje (a do meio) */
  useEffect(() => {
    if (larg) rolar.current?.scrollTo({ x: larg * SEMANAS, animated: false });
  }, [larg]);
  return (
    /* a faixa vai de borda a borda (a sombra do dia escolhido não corta), com a margem de 16 px dentro de cada semana */
    <View
      className="-mx-4 mt-1"
      onLayout={(e) => setLarg(Math.round(e.nativeEvent.layout.width))}
    >
      {larg ? (
        <ScrollView
          ref={rolar}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: larg * SEMANAS, y: 0 }}
          accessibilityLabel="Dias da semana: toque num dia para ver como foi ou o que vem"
        >
          {Array.from({ length: SEMANAS * 2 + 1 }, (_, w) => (
            <View
              key={w}
              style={{ width: larg }}
              className="flex-row justify-between px-4 py-3"
            >
              {Array.from({ length: 7 }, (_, i) => {
                const d = new Date(
                  ini.getFullYear(),
                  ini.getMonth(),
                  ini.getDate() + (w - SEMANAS) * 7 + i,
                );
                const sigla = SIGLAS[d.getDay()];
                const k = diaLocal(d);
                const eHoje = k === hoje,
                  sel = k === escolhido,
                  futuro = k > hoje;
                return (
                  <Pressable
                    key={k}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sel }}
                    accessibilityLabel={`${eHoje ? "Hoje, " : ""}${DIAS_SEMANA[d.getDay()]}, ${d.getDate()}${feitos.has(k) ? ", com algo feito" : ""}`}
                    onPress={() => aoEscolher(k)}
                    className={cn(
                      "h-[58px] w-[44px] items-center justify-center rounded-[16px] active:opacity-70",
                      sel && "bg-background",
                    )}
                    style={
                      sel
                        ? {
                            shadowColor: "#3C3C6E",
                            shadowOpacity: 0.14,
                            shadowRadius: 12,
                            shadowOffset: { width: 0, height: 4 },
                            elevation: 3,
                          }
                        : undefined
                    }
                  >
                    <Texto
                      estilo="detalhe"
                      className={cn(
                        "text-micro",
                        eHoje ? "text-destaque" : "text-muted-foreground",
                      )}
                    >
                      {sigla}
                    </Texto>
                    <Texto
                      className={cn(
                        "font-media",
                        eHoje
                          ? "text-destaque"
                          : futuro
                            ? "text-muted-foreground opacity-60"
                            : "text-foreground",
                      )}
                    >
                      {d.getDate()}
                    </Texto>
                    <View
                      className={cn(
                        "mt-0.5 h-1 w-1 rounded-full",
                        feitos.has(k) && !sel ? "bg-primary" : "bg-transparent",
                      )}
                    />
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>
      ) : (
        <View className="h-[82px]" />
      )}
    </View>
  );
}
