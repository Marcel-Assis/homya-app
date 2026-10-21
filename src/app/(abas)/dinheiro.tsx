/* Dinheiro: posso gastar? No alto, o mês (‹ outubro ›). A capa com o número que decide: o livre para gastar hoje (a sobra do mês
   dividida pelos dias que faltam); sem renda informada, quanto falta pagar. Logo abaixo, dois blocos: falta pagar e o que saiu.
   Depois, o que precisa de ação: A pagar (o círculo paga, com Desfazer; o nome abre a conta), o Dia a dia (mercado e gastos),
   as Pagas recolhidas no fim, o que entrou (a renda) e, morando junto, os Acertos (quem deve a quem, com o Pix).
   Morando junto, o filtro Seu · Da casa · Tudo (abre no Seu, como o homya.app). As contas são as mesmas do homya.app (js/bills.js). */
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import {
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Plus,
  Receipt,
  ShoppingCart,
  Wallet,
} from "lucide-react-native";

import {
  JanelaCarroFeito,
  JanelaConta,
  JanelaGastos,
  JanelaPagar,
  JanelaPix,
  JanelaRenda,
} from "@/components/dinheiro/Janelas";
import {
  Bloco,
  Blocos,
  Botao,
  Capa,
  Grupo,
  Icone,
  Linha,
  LinhaChave,
  LinhaItem,
  Segmentado,
  Tela,
  Texto,
  Vazio,
  useAviso,
} from "@/components/ui";
import { useDadosDinheiro, useDinheiro } from "@/dados/dinheiro";
import { useDados } from "@/dados/dados";
import { carroDe, valorDoItem, type ItemCarro } from "@/dados/regras/carro";
import {
  aPagarDoMes,
  atrasadas,
  ehDividida,
  faltaPagar,
  linhaDaConta,
  livreHoje,
  paga,
  pagaNumToque,
  quemDeve,
  totalDoMes,
  type Valor,
  type Vista,
} from "@/dados/regras/dinheiro";
import type { Conta, Pagamento } from "@/dados/regras/hoje";
import {
  brl,
  curto,
  hojeStr,
  mesChave,
  nomeMes,
  somarDias,
  somarMeses,
} from "@/lib/datas";

const n = (q: number, um: string, varios: string) =>
  `${q} ${q === 1 ? um : varios}`;
const Maiuscula = (s: string) => s[0].toUpperCase() + s.slice(1);
type Linha = { c: Conta; k: string; a: Valor; p?: Pagamento; falta?: number };
const VISTAS: [Vista, string][] = [
  ["eu", "Seu"],
  ["casa", "Da casa"],
  ["tudo", "Tudo"],
];

export default function Dinheiro() {
  const { dados, eu, carregando } = useDados();
  const d = useDadosDinheiro();
  const { pagarMes, despagar, acertar, dividirMercado } = useDinheiro();
  const aviso = useAviso();
  const router = useRouter();
  const hoje = hojeStr(),
    agora = mesChave();
  const [k, setK] = useState(agora);
  const [conta, setConta] = useState<{ c: Conta | null } | null>(null);
  const [pagar, setPagar] = useState<{ c: Conta; k: string } | null>(null);
  const [gastos, setGastos] = useState<"lista" | "novo" | null>(null);
  const [renda, setRenda] = useState(false);
  const [verPagas, setVerPagas] = useState(false);
  const [pix, setPix] = useState(false);
  const [carroItem, setCarroItem] = useState<ItemCarro | null>(null);
  const [acerto, setAcerto] = useState<{ id: string; copiou: boolean } | null>(
    null,
  );
  const [vistaSel, setVista] = useState<Vista>("eu");
  const varios = dados.membros.length > 1,
    vista: Vista = varios ? vistaSel : "tudo";
  const euU = eu ?? "",
    eus = dados.membros.find((m) => m.user_id === eu),
    dep = eus?.role === "dependent";

  const T = useMemo(
    () => totalDoMes(d, k, euU, hoje, vista),
    [d, k, euU, hoje, vista],
  );
  const M = T.M;
  const velhas = useMemo(
    () => (k === agora ? atrasadas(d, hoje, euU, vista) : []),
    [d, k, agora, hoje, euU, vista],
  );
  const abertas = useMemo(
    () => aPagarDoMes(d, M, euU, hoje),
    [d, M, euU, hoje],
  );
  const falta = faltaPagar(abertas, velhas, M.carroPrev);
  const livre = M.renda > 0 ? livreHoje(T.sobra, k, hoje) : null;
  const passou = k < agora,
    mes = nomeMes(k);
  const dividas = useMemo(
    () => (varios && vista !== "eu" && k <= agora ? quemDeve(d, k, hoje) : []),
    [d, k, hoje, varios, vista, agora],
  );
  const carro0 = carroDe(dados.carros),
    carro =
      carro0 && (vista === "tudo" || (vista === "eu") === !!carro0.private)
        ? carro0
        : null,
    carroGasto = Math.round((M.carro - M.carroPrev) * 100) / 100;
  const carroAbast = carro
    ? dados.abastecimentos.filter(
        (l) => l.car_id === carro.id && l.on_day.slice(0, 7) === k.slice(0, 7),
      ).length
    : 0;

  const aPagar: Linha[] = [
    ...velhas.map((x) => ({ c: x.c, k: x.k, a: x.a, falta: x.falta })),
    ...abertas,
  ];
  const pagas: Linha[] = M.lista
    .map((c, i) => ({ c, k, a: M.vals[i], p: M.pgs[i] }))
    .filter((x) => paga(x.p));
  const minhaRenda = dados.rendas.find((r) => r.user_id === eu);
  const nome = (u: string, cap = false) =>
    u === eu
      ? cap
        ? "Você"
        : "você"
      : (dados.membros.find((m) => m.user_id === u)?.display_name ?? "Alguém");

  /* o círculo: paga num toque quando o valor é certo; senão abre a janela de pagar */
  const tocarCirculo = (x: Linha) => {
    if (paga(x.p))
      return aviso(`${x.c.title}: pagamento desfeito`, {
        desfazer: despagar(x.p!),
      });
    if (!pagaNumToque(x.c, x.a) || x.p) return setPagar({ c: x.c, k: x.k });
    aviso(`${x.c.title}: paga`, { desfazer: pagarMes(x.c, x.k, x.a.v) });
  };
  const linha = (x: Linha) => {
    const l = linhaDaConta(x.c, x.k, x.a, x.p, hoje, eu ?? "", dados.membros);
    // na dividida (e na sua parte da casa, em "Seu"), o que falta pagar dela
    const parte =
      !x.p &&
      x.falta != null &&
      (ehDividida(x.c) || ("daCasa" in x && x.daCasa));
    const valor = x.p
      ? brl(Number(x.p.amount))
      : x.a.nada
        ? "—"
        : `${x.a.est ? "~" : ""}${brl(parte ? x.falta! : x.a.v)}`;
    return (
      <LinhaItem
        key={`${x.c.id}${x.k}`}
        titulo={x.c.title}
        detalhe={l.detalhe}
        estado={l.estado}
        direita={valor}
        feito={paga(x.p)}
        abreAntes={!pagaNumToque(x.c, x.a) || !!x.p}
        rotuloConcluir={
          paga(x.p)
            ? `Desfazer o pagamento de ${x.c.title}`
            : `Pagar ${x.c.title}`
        }
        aoConcluir={() => tocarCirculo(x)}
        aoDesmarcar={() => tocarCirculo(x)}
        aoTocar={() => setConta({ c: x.c })}
        rotuloTocar={`Abrir ${x.c.title}`}
      />
    );
  };

  /* o gasto do carro que vence no mês (troca de óleo, revisão): o círculo e a linha abrem "Marcar como feita" */
  const linhaCarro = ({ it, vence }: { it: ItemCarro; vence: string }) => {
    const v = valorDoItem(it),
      atrasado = vence < hoje;
    const quando = atrasado
      ? vence.slice(0, 7) === hoje.slice(0, 7)
        ? `venceu dia ${+vence.slice(8)}`
        : `venceu ${curto(vence)}`
      : vence === hoje
        ? "vence hoje"
        : vence === somarDias(hoje, 1)
          ? "vence amanhã"
          : `vence dia ${+vence.slice(8)}`;
    return (
      <LinhaItem
        key={it.id}
        titulo={it.title}
        detalhe={[quando, carro?.name ?? "Carro"]}
        estado={
          atrasado
            ? "atrasado"
            : vence <= somarDias(hoje, 1)
              ? "hoje"
              : "normal"
        }
        direita={v ? `~${brl(v)}` : undefined}
        abreAntes
        rotuloConcluir={`Marcar ${it.title} como feita`}
        aoConcluir={() => setCarroItem(it)}
        aoTocar={() => setCarroItem(it)}
        rotuloTocar={`Abrir ${it.title}`}
      />
    );
  };

  /* Acertar: copia a chave Pix de quem recebe e pergunta se pagou (acertar e acertook do homya.app) */
  const tocarAcertar = async (id: string, para: string) => {
    const chave = dados.membros.find((m) => m.user_id === para)?.pix;
    let copiou = false;
    if (chave)
      try {
        await Clipboard.setStringAsync(chave);
        copiou = true;
      } catch {
        copiou = false;
      }
    setAcerto({ id, copiou });
  };
  const anotarAcerto = (u: string, v: number, recebi: boolean) => {
    setAcerto(null);
    aviso(
      recebi
        ? `Acerto anotado: ${nome(u)} te pagou ${brl(v)}`
        : `Acerto anotado: você pagou ${brl(v)} a ${nome(u)}`,
      { desfazer: acertar(u, v, recebi) },
    );
  };
  const linhaDivida = (x: { de: string; para: string; v: number }) => {
    const id = `${x.de === eu ? x.para : x.de}|${x.v}`;
    if (acerto?.id === id) {
      const chave = dados.membros.find((m) => m.user_id === x.para)?.pix;
      return (
        <View key={id} className="px-4 py-3">
          <Texto>
            {acerto.copiou
              ? `Chave Pix de ${nome(x.para)} copiada. Pagou ${brl(x.v)}?`
              : `Pagou ${brl(x.v)} para ${nome(x.para)}?`}
          </Texto>
          {!acerto.copiou ? (
            <Texto estilo="detalhe" tom="suave" className="mt-1">
              {chave
                ? `Chave: ${chave}`
                : `${nome(x.para, true)} não pôs a chave Pix no Homya.`}
            </Texto>
          ) : null}
          <View className="mt-3 flex-row gap-2">
            <Botao
              titulo="Paguei"
              pequeno
              onPress={() => anotarAcerto(x.para, x.v, false)}
            />
            <Botao
              titulo="Ainda não"
              tipo="contorno"
              pequeno
              onPress={() => setAcerto(null)}
            />
          </View>
        </View>
      );
    }
    const txt =
      x.de === eu
        ? `Você deve ${brl(x.v)} a ${nome(x.para)}`
        : x.para === eu
          ? `${nome(x.de, true)} te deve ${brl(x.v)}`
          : `${nome(x.de, true)} deve ${brl(x.v)} a ${nome(x.para)}`;
    return (
      <View
        key={id}
        className="min-h-toque flex-row items-center gap-3 px-4 py-2"
      >
        <Texto className="flex-1">{txt}</Texto>
        {dep ? null : x.de === eu ? (
          <Botao
            titulo="Acertar"
            pequeno
            onPress={() => tocarAcertar(id, x.para)}
          />
        ) : x.para === eu ? (
          <Botao
            titulo="Recebi"
            tipo="contorno"
            pequeno
            onPress={() => anotarAcerto(x.de, x.v, true)}
          />
        ) : null}
      </View>
    );
  };

  /* a capa: o número que decide */
  const capa = (() => {
    if (carregando && !dados.contas.length)
      return { rotulo: "Dinheiro", numero: "", frase: "Abrindo as contas…" };
    if (livre && T.sobra > 0)
      return {
        rotulo: "Livre para gastar hoje",
        numero: brl(livre.hoje),
        frase: `${brl(T.sobra)} até o dia ${livre.ate}, já sem as contas${T.mercadoPrevisto ? " e o mercado previsto" : ""}`,
      };
    if (M.renda > 0)
      return passou
        ? {
            rotulo: T.sobra >= 0 ? `Sobrou em ${mes}` : `Faltou em ${mes}`,
            numero: brl(Math.abs(T.sobra)),
            frase: `Entrou ${brl(M.renda)}, saiu ${brl(T.saiu)}`,
          }
        : {
            rotulo: T.sobra >= 0 ? `Sobra em ${mes}` : `Falta em ${mes}`,
            numero: brl(Math.abs(T.sobra)),
            frase:
              T.sobra >= 0
                ? "Já sem as contas e o mercado previsto"
                : `As contas e os gastos passam da renda de ${mes}`,
          };
    return {
      rotulo: passou ? `Ficou sem pagar em ${mes}` : `Falta pagar em ${mes}`,
      numero: brl(falta.v),
      frase: falta.n
        ? `${n(falta.n, "conta", "contas")}${falta.semValor ? `, ${falta.semValor} sem valor` : ""}`
        : M.lista.length
          ? "Tudo pago"
          : "Nenhuma conta no mês",
    };
  })();

  return (
    <Tela
      titulo="Dinheiro"
      contexto={
        vista === "eu"
          ? "O que é seu"
          : vista === "casa"
            ? "Da casa"
            : varios
              ? "Da casa e seu"
              : "Seu dinheiro"
      }
    >
      {/* o mês: anterior e próximo */}
      <View className="mb-3 flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mês anterior"
          onPress={() => setK(somarMeses(k, -1))}
          className="min-h-toque min-w-toque items-center justify-center"
        >
          <Icone icone={ChevronLeft} tamanho={22} />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar ao mês de hoje"
          disabled={k === agora}
          onPress={() => setK(agora)}
          className="min-h-toque justify-center px-3"
        >
          <Texto className="font-semi">{`${Maiuscula(mes)} ${k.slice(0, 4)}`}</Texto>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Próximo mês"
          disabled={k >= somarMeses(agora, 12)}
          onPress={() => setK(somarMeses(k, 1))}
          className="min-h-toque min-w-toque items-center justify-center"
        >
          <Icone icone={ChevronRight} tamanho={22} />
        </Pressable>
      </View>

      {/* morando junto: Seu · Da casa · Tudo */}
      {varios ? (
        <View className="mb-4">
          <Segmentado
            rotulo="O que mostrar"
            opcoes={VISTAS}
            valor={vista}
            aoMudar={(v) => (setVista(v), setAcerto(null))}
          />
        </View>
      ) : null}

      {/* 1. O número que decide */}
      <Capa className="mb-2.5">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          {capa.rotulo}
        </Texto>
        {capa.numero ? (
          <Texto
            estilo="tituloGrande"
            className="mt-2 text-capa-texto"
            accessibilityLiveRegion="polite"
          >
            {capa.numero}
          </Texto>
        ) : null}
        <Texto
          estilo="detalhe"
          className="mt-1 text-capa-texto opacity-80"
          numberOfLines={2}
        >
          {capa.frase}
        </Texto>
        {!M.renda && !passou ? (
          <View className="mt-4 flex-row">
            <Pressable
              accessibilityRole="button"
              onPress={() => setRenda(true)}
              className="min-h-toque flex-row items-center gap-2 rounded-full bg-capa-texto px-5 active:opacity-80"
            >
              <Icone icone={Wallet} tamanho={18} cor="capa" />
              <Texto estilo="botao" className="text-capa">
                Informar a renda
              </Texto>
            </Pressable>
          </View>
        ) : null}
      </Capa>
      {!M.renda && !passou ? (
        <Texto estilo="detalhe" tom="suave" className="mb-4 px-4">
          Com a renda, o Homya mostra quanto você pode gastar por dia até o fim
          do mês.
        </Texto>
      ) : (
        <View className="h-2.5" />
      )}

      {/* 2. Falta pagar e o que saiu (com a renda: a capa já é o livre; sem ela, o bloco da esquerda vira a renda) */}
      <Blocos>
        {M.renda ? (
          <Bloco
            className="w-[48.5%]"
            quente={
              velhas.length > 0 ||
              aPagar.some(
                (x) =>
                  linhaDaConta(
                    x.c,
                    x.k,
                    x.a,
                    undefined,
                    hoje,
                    eu ?? "",
                    dados.membros,
                  ).estado === "atrasado",
              )
            }
            rotulo={passou ? "Ficou sem pagar" : "Falta pagar"}
            valor={brl(falta.v)}
            detalhe={falta.n ? n(falta.n, "conta", "contas") : "Tudo pago"}
          />
        ) : (
          <Bloco
            className="w-[48.5%]"
            rotulo="Contas do mês"
            valor={brl(M.contas)}
            detalhe={`${brl(M.pago)} pago`}
          />
        )}
        <Bloco
          className="w-[48.5%]"
          rotulo={passou ? `Saiu em ${mes}` : "Saiu no mês"}
          valor={brl(T.saiu)}
          detalhe={
            vista === "eu"
              ? M.parteCasa
                ? "a sua parte da casa e o seu"
                : "contas e gastos"
              : M.carro
                ? "contas, mercado e carro"
                : M.gastos
                  ? "contas, gastos e mercado"
                  : "contas e mercado"
          }
        />
      </Blocos>

      {/* 3. A pagar: o que venceu primeiro, depois pelo vencimento */}
      {aPagar.length || M.carroVenc.length ? (
        <Grupo
          rotulo={`A pagar · ${aPagar.length + M.carroVenc.length}`}
          nota={
            velhas.length
              ? `Inclui ${n(velhas.length, "conta", "contas")} de meses anteriores.`
              : undefined
          }
        >
          {M.carroVenc.filter((x) => x.vence < hoje).map(linhaCarro)}
          {aPagar.map(linha)}
          {M.carroVenc.filter((x) => x.vence >= hoje).map(linhaCarro)}
          <Linha
            titulo="Nova conta"
            icone={Plus}
            aoTocar={() => setConta({ c: null })}
          />
        </Grupo>
      ) : !carregando ? (
        <Grupo rotulo="A pagar">
          {M.lista.length ? (
            <Vazio
              icone={Wallet}
              titulo={`Tudo pago em ${mes}`}
              texto="As contas pagas estão no fim da tela."
            />
          ) : (
            <Vazio
              icone={Wallet}
              titulo="Nenhuma conta no mês"
              texto="Cadastre aluguel, luz, internet: o Homya avisa antes de vencer e conta quanto falta pagar."
            />
          )}
          <Linha
            titulo="Nova conta"
            icone={Plus}
            aoTocar={() => setConta({ c: null })}
          />
        </Grupo>
      ) : null}

      {/* 4. Dia a dia: o mercado (do Histórico de Compras) e os gastos */}
      <Grupo rotulo="Dia a dia">
        {vista === "eu" ? null : (
          <Linha
            titulo="Mercado"
            icone={ShoppingCart}
            detalhe={
              M.idas.length
                ? n(M.idas.length, "compra", "compras")
                : T.mercadoPrevisto
                  ? `previsto ${brl(T.mercado)}`
                  : "nenhuma compra no mês"
            }
            valor={brl(M.mercado)}
            aoTocar={() => router.navigate("/historico")}
          />
        )}
        {M.gs.length ? (
          <Linha
            titulo="Gastos"
            icone={Receipt}
            detalhe={n(M.gs.length, "gasto", "gastos")}
            valor={brl(M.gastos)}
            aoTocar={() => setGastos("lista")}
          />
        ) : null}
        {carro && (carroGasto || carroAbast) ? (
          <Linha
            titulo={carro.name || "Carro"}
            icone={Car}
            detalhe={
              carroAbast
                ? n(carroAbast, "abastecimento", "abastecimentos")
                : "gastos do carro"
            }
            valor={brl(carroGasto)}
          />
        ) : null}
        <Linha
          titulo="Novo gasto"
          icone={Plus}
          detalhe={M.gs.length ? undefined : "padaria, Uber, farmácia…"}
          aoTocar={() => setGastos("novo")}
        />
      </Grupo>

      {/* 5. As pagas, recolhidas no fim */}
      {pagas.length ? (
        <View className="mb-6">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: verPagas || !aPagar.length }}
            onPress={() => setVerPagas(!verPagas)}
            className="mb-2 min-h-toque flex-row items-center justify-between px-4"
          >
            <Texto estilo="rotulo" tom="suave">
              {`${aPagar.length ? "Pagas" : "Todas pagas"} · ${pagas.length}`}
            </Texto>
            <Icone
              icone={verPagas || !aPagar.length ? ChevronUp : ChevronDown}
              tamanho={18}
              cor="muted-foreground"
            />
          </Pressable>
          {verPagas || !aPagar.length ? (
            <Grupo className="mb-0">{pagas.map(linha)}</Grupo>
          ) : null}
        </View>
      ) : null}

      {/* 6. O que entrou */}
      <Grupo
        rotulo="Entrou"
        nota={
          M.extra ? `Inclui ${brl(M.extra)} de entradas extras.` : undefined
        }
      >
        <Linha
          titulo={dados.membros.length > 1 ? "Renda da casa" : "Sua renda"}
          icone={Wallet}
          detalhe={
            minhaRenda
              ? `a sua: ${brl(Number(minhaRenda.amount))}${minhaRenda.shared ? "" : " · só você vê"}`
              : "toque para informar"
          }
          valor={M.renda ? brl(M.renda) : undefined}
          aoTocar={() => setRenda(true)}
        />
      </Grupo>

      {/* 7. Acertos: quem deve a quem (contas e gastos divididos, e o mercado se a casa ligou) */}
      {varios && vista !== "eu" && k <= agora ? (
        <Grupo
          rotulo="Acertos"
          nota={`Contas e gastos divididos dos últimos 12 meses${d.dividirMercado ? " e o mercado (dividido entre os responsáveis, pago por quem registrou a compra)" : ""}, menos o que já foi acertado.`}
        >
          {dividas.length ? (
            dividas.map(linhaDivida)
          ) : (
            <View className="min-h-toque flex-row items-center gap-3 px-4 py-2">
              <Icone icone={Check} tamanho={18} cor="muted-foreground" />
              <Texto tom="suave">Ninguém deve nada</Texto>
            </View>
          )}
          {dep ? null : (
            <>
              <LinhaChave
                titulo="Dividir o mercado"
                icone={ShoppingCart}
                ligado={d.dividirMercado}
                aoMudar={(on) =>
                  aviso(
                    on
                      ? "O mercado entra no acerto, em partes iguais entre os responsáveis"
                      : "O mercado saiu do acerto",
                    { desfazer: dividirMercado(on) },
                  )
                }
              />
              <Linha
                titulo="Sua chave Pix"
                icone={Wallet}
                valor={eus?.pix ? "Salva" : "Nenhuma"}
                aoTocar={() => setPix(true)}
              />
            </>
          )}
        </Grupo>
      ) : null}

      <JanelaConta
        aberta={!!conta}
        conta={conta?.c ?? null}
        mes={k}
        aoFechar={() => setConta(null)}
      />
      <JanelaPagar
        alvo={pagar}
        aoFechar={() => setPagar(null)}
        aoAbrirConta={(c) => setConta({ c })}
      />
      <JanelaGastos
        aberta={!!gastos}
        mes={k}
        novo={gastos === "novo"}
        aoFechar={() => setGastos(null)}
      />
      <JanelaRenda aberta={renda} aoFechar={() => setRenda(false)} />
      <JanelaPix aberta={pix} aoFechar={() => setPix(false)} />
      <JanelaCarroFeito item={carroItem} aoFechar={() => setCarroItem(null)} />
    </Tela>
  );
}
