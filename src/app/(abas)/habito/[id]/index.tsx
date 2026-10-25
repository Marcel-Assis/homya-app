/* A página do hábito (no lugar da janela longa, Gus 25/10; o padrão no documento "Páginas dedicadas"): voltar leva para onde a
   pessoa estava (Hoje ou Eu), "Editar" no alto, a capa com o número do período e até 3 seções no segmentado, a primeira sempre "o que
   faço agora" e a última o Acompanhamento. Tudo o que se faz é livre; no Grátis, gráfico, média, recorde e o histórico antes de
   3 meses ficam no lugar com "Ver com o Plus" (useTravas). Treino (Hevy, Strong): Treino · Histórico · Evolução, com a página do
   exercício. Dieta (MyFitnessPal, Yazio): Hoje · Plano · Evolução. Os outros: Hoje · Histórico · Evolução. */
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CalendarDays, Target, Trophy } from "lucide-react-native";

import {
  Bloco,
  Blocos,
  Capa,
  Grupo,
  Linha,
  Segmentado,
  Texto,
  Vazio,
} from "@/components/ui";
import { Tela } from "@/components/ui/Tela";
import { JanelaHabito, VerHabito } from "@/components/eu/JanelaHabito";
import { LinhaPlus, useTravas } from "@/components/eu/Plus";
import { Luta } from "@/components/eu/Luta";
import { Respirar } from "@/components/eu/Respirar";
import { Corridas, EvolucaoCorrida } from "@/components/eu/PaginaCorrida";
import { useHabitos } from "@/dados/habitos";
import {
  fmt,
  GPLU,
  GPER,
  inicio,
  sequencia,
  type Ctx,
  type Habito,
} from "@/dados/regras/habitos";
import { diarioDaDieta, kcalDoDia } from "@/dados/regras/habitos/dieta";
import { progresso } from "@/dados/regras/habitos/progresso";
import {
  exercicios,
  recordeDe,
  series,
  todosDoTreino,
  nomeDoExercicio,
  type Anotado,
} from "@/dados/regras/habitos/treino";
import { curto } from "@/lib/datas";

const DIA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const diaDe = (d: string) =>
  `${DIA[new Date(d + "T12:00:00").getDay()]}, ${curto(d)}`;
const peso = (kg: number) =>
  kg >= 1000
    ? `${fmt(Math.round(kg / 100) / 10)} t`
    : `${fmt(Math.round(kg))} kg`;
const nf = (v: number) => Math.round(v).toLocaleString("pt-BR");

type Secao = "hoje" | "meio" | "evolucao";

export default function PaginaHabito() {
  const { id, de } = useLocalSearchParams<{ id: string; de?: string }>();
  const router = useRouter();
  const { ctx } = useHabitos();
  const travas = useTravas();
  const [sec, setSec] = useState<Secao>("hoje");
  const [editar, setEditar] = useState<"editar" | "pausar" | null>(null);
  const [calma, setCalma] = useState(false);
  const [luta, setLuta] = useState<Habito | null>(null);
  const g = ctx?.habitos.find((x) => x.id === id);
  const deHoje = de === "hoje";
  const voltar: [string, "/" | "/eu"] = deHoje ? ["Hoje", "/"] : ["Eu", "/eu"];
  if (!ctx) return null;
  if (!g)
    return (
      <Tela titulo="Hábito" voltar={voltar} aba={deHoje ? "index" : "eu"}>
        <Vazio
          icone={Target}
          titulo="Não existe mais"
          texto="Este hábito foi excluído."
        />
      </Tela>
    );
  const P = progresso(g, ctx);
  const seq = sequencia(g, ctx).n;
  const per = String(g.period || "week");
  const editarBtn =
    g.status === "done" ? (
      <View />
    ) : (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Editar ${g.title}`}
        onPress={() => setEditar("editar")}
        className="min-h-toque justify-center px-2"
      >
        <Texto estilo="botao" tom="destaque">
          Editar
        </Texto>
      </Pressable>
    );
  const abrirEx = (ex: string) =>
    router.navigate({
      pathname: "/habito/[id]/[ex]",
      params: { id: g.id, ex },
    });
  const meio =
    g.kind === "diet" ? "Plano" : g.kind === "run" ? "Corridas" : "Histórico";
  const sair = () =>
    router.canGoBack() ? router.back() : router.navigate(voltar[1]);
  const ver = (
    so: Parameters<typeof VerHabito>[0]["so"],
    extra?: Partial<Parameters<typeof VerHabito>[0]>,
  ) => (
    <VerHabito
      g={g}
      c={ctx}
      so={so}
      aoEditar={() => setEditar("editar")}
      aoPausar={() => setEditar("pausar")}
      aoFechar={sair}
      aoRespirar={() => setCalma(true)}
      aoLutar={() => setLuta(g)}
      {...extra}
    />
  );
  return (
    <Tela
      titulo={g.title}
      voltar={voltar}
      aba={deHoje ? "index" : "eu"}
      direita={editarBtn}
    >
      <Capa className="mb-5">
        <Texto estilo="rotulo" className="text-capa-texto opacity-75">
          {P.anel && g.kind === "fast"
            ? "Agora"
            : per === "day"
              ? "Hoje"
              : per === "month"
                ? "Este mês"
                : "Esta semana"}
        </Texto>
        <Texto
          estilo="tituloGrande"
          className="mt-2 text-capa-texto"
          numberOfLines={1}
        >
          {P.de ? `${P.val} de ${String(P.de).split(" ")[0]}` : String(P.val)}
        </Texto>
        <Texto estilo="detalhe" className="mt-1 text-capa-texto opacity-80">
          {[
            P.de ? String(P.de).split(" ").slice(1).join(" ") : "",
            P.falta,
            seq
              ? `${seq} ${seq === 1 ? (GPER[per] || GPER.week)[0].toLowerCase() : GPLU[per] || "semanas"} seguid${seq === 1 ? "a" : "as"}`
              : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </Texto>
      </Capa>
      <View className="mb-5">
        <Segmentado
          rotulo="Seções do hábito"
          opcoes={[
            ["hoje", g.kind === "gym" ? "Treino" : "Hoje"],
            ["meio", meio],
            ["evolucao", "Evolução"],
          ]}
          valor={sec}
          aoMudar={setSec}
        />
      </View>

      {sec === "hoje" ? (
        <View>
          {ver(["registrar"], {
            aoExercicio: g.kind === "gym" ? abrirEx : undefined,
            ...(g.kind === "diet" ? { parte: "hoje" as const } : {}),
          })}
          {g.kind === "gym" ? <NumerosDoTreino g={g} c={ctx} /> : null}
          {/* zona 7: o raro, no fim do que se faz */}
          {ver(["acoes"])}
        </View>
      ) : sec === "meio" ? (
        g.kind === "diet" ? (
          ver(["registrar"], { parte: "plano" })
        ) : g.kind === "run" ? (
          <Corridas g={g} c={ctx} desde={travas.histDesde} />
        ) : g.kind === "gym" ? (
          <Sessoes g={g} c={ctx} desde={travas.histDesde} />
        ) : (
          <Historico g={g} c={ctx} ver={ver} />
        )
      ) : (
        <View>
          {g.kind === "gym" ? (
            <EvolucaoTreino
              g={g}
              c={ctx}
              aoEx={abrirEx}
              plus={travas.graficos}
            />
          ) : g.kind === "diet" ? (
            <EvolucaoDieta
              g={g}
              c={ctx}
              desde={travas.histDesde}
              plus={travas.graficos}
            />
          ) : g.kind === "run" ? (
            <EvolucaoCorrida g={g} c={ctx} plus={travas.graficos} />
          ) : (
            <NumerosDoMes g={g} c={ctx} />
          )}
          {ver(["calendario", "desempenho"])}
        </View>
      )}

      {editar ? (
        <JanelaHabito
          alvo={{ id: g.id }}
          inicio={editar}
          aoFechar={() => setEditar(null)}
        />
      ) : null}
      <Respirar aberta={calma} g={g} aoFechar={() => setCalma(false)} />
      <Luta g={luta} aoFechar={() => setLuta(null)} />
    </Tela>
  );
}

/* o Histórico dos outros hábitos: os registros dos últimos 3 meses (todos com o Plus) */
function Historico({
  g,
  c,
  ver,
}: {
  g: Habito;
  c: Ctx;
  ver: (so: ["registros"], extra: { desde: string | null }) => React.ReactNode;
}) {
  const travas = useTravas();
  const tem = c.entradas.some((e) => e.goal_id === g.id);
  if (!tem)
    return (
      <Vazio
        icone={CalendarDays}
        titulo="Nenhum registro ainda"
        texto="Registre em Hoje: cada vez aparece aqui, com Desfazer."
      />
    );
  return <View>{ver(["registros"], { desde: travas.histDesde })}</View>;
}

/* os números do mês, livres: em quantos dias registrou e a melhor sequência de agora */
function NumerosDoMes({ g, c }: { g: Habito; c: Ctx }) {
  const mes = inicio("month", c.hoje);
  const dias = new Set(
    c.entradas
      .filter(
        (e) => e.goal_id === g.id && e.user_id === c.eu && e.on_day >= mes,
      )
      .map((e) => e.on_day),
  ).size;
  const per = String(g.period || "week"),
    seq = sequencia(g, c).n;
  return (
    <View className="mb-6">
      <Blocos>
        <Bloco
          className="w-[48.5%]"
          rotulo="Dias no mês"
          valor={String(dias)}
          detalhe="com registro"
        />
        <Bloco
          className="w-[48.5%]"
          rotulo="Sequência"
          valor={String(seq)}
          detalhe={
            seq === 1
              ? (GPER[per] || GPER.week)[0].toLowerCase()
              : GPLU[per] || "semanas"
          }
          quente
        />
      </Blocos>
    </View>
  );
}

/* embaixo do treino de hoje: o volume da semana e o último treino */
function NumerosDoTreino({ g, c }: { g: Habito; c: Ctx }) {
  const T = todosDoTreino(g, c);
  const semana = T.filter((x) => x.dia >= inicio("week", c.hoje));
  const ult = T.map((x) => x.dia)
    .sort()
    .at(-1);
  return (
    <View className="mb-6">
      <Blocos>
        <Bloco
          className="w-[48.5%]"
          rotulo="Volume na semana"
          valor={peso(semana.reduce((t, x) => t + x.vol, 0))}
          detalhe={`${semana.reduce((t, x) => t + x.s.length, 0)} séries`}
        />
        <Bloco
          className="w-[48.5%]"
          rotulo="Último treino"
          valor={ult ? curto(ult) : "—"}
          detalhe={
            ult
              ? `${new Set(T.map((x) => x.dia)).size} treinos no total`
              : "nenhum ainda"
          }
          quente
        />
      </Blocos>
    </View>
  );
}

/* o histórico do treino, como no Hevy: cada dia, os exercícios com as séries e o volume (os últimos 3 meses no Grátis) */
function Sessoes({ g, c, desde }: { g: Habito; c: Ctx; desde: string | null }) {
  const porDia = new Map<string, Anotado[]>();
  const T = todosDoTreino(g, c);
  T.filter((x) => !desde || x.dia >= desde).forEach((x) =>
    porDia.set(x.dia, [...(porDia.get(x.dia) ?? []), x]),
  );
  const dias = [...porDia.keys()].sort().reverse();
  const antigos = desde
    ? new Set(T.filter((x) => x.dia < desde).map((x) => x.dia)).size
    : 0;
  if (!dias.length && !antigos)
    return (
      <Vazio
        icone={Target}
        titulo="Nenhum treino ainda"
        texto="Anote as séries em Treino: cada dia aparece aqui."
      />
    );
  return (
    <View>
      {dias.map((d) => {
        const L = porDia.get(d)!;
        return (
          <Grupo
            key={d}
            rotulo={`${diaDe(d)} · ${peso(L.reduce((t, x) => t + x.vol, 0))}`}
          >
            {L.map((x) => (
              <Linha
                key={x.id}
                titulo={nomeDoExercicio(g, x.ex)}
                detalhe={series(x)}
              />
            ))}
          </Grupo>
        );
      })}
      {antigos ? (
        <LinhaPlus
          titulo={`Mais ${antigos} ${antigos === 1 ? "treino antigo" : "treinos antigos"} com o Plus`}
          motivo="O histórico antes de 3 meses é do Homya Plus."
        />
      ) : null}
    </View>
  );
}

/* a evolução do treino: treinos e volume do mês (livres) e os recordes de cada exercício (Strong, do Plus) */
function EvolucaoTreino({
  g,
  c,
  aoEx,
  plus,
}: {
  g: Habito;
  c: Ctx;
  aoEx: (ex: string) => void;
  plus: boolean;
}) {
  const T = todosDoTreino(g, c).filter((x) => x.dia >= inicio("month", c.hoje));
  return (
    <View>
      <View className="mb-6">
        <Blocos>
          <Bloco
            className="w-[48.5%]"
            rotulo="Treinos no mês"
            valor={String(new Set(T.map((x) => x.dia)).size)}
            detalhe={`${T.reduce((t, x) => t + x.s.length, 0)} séries`}
          />
          <Bloco
            className="w-[48.5%]"
            rotulo="Volume no mês"
            valor={peso(T.reduce((t, x) => t + x.vol, 0))}
            detalhe="peso × repetições"
            quente
          />
        </Blocos>
      </View>
      {plus ? (
        <LinhaPlus
          titulo="Recordes de cada exercício com o Plus"
          motivo="Os recordes e a evolução do treino são do Homya Plus."
        />
      ) : (
        <Grupo
          rotulo="Recordes"
          nota="O maior peso de cada exercício. Toque para ver as séries e cada vez que foi feito."
        >
          {exercicios(g).map((x) => {
            const r = recordeDe(g, c, x.id);
            return (
              <Linha
                key={x.id}
                icone={Trophy}
                titulo={x.n}
                valor={r ? `${fmt(r)} kg` : "—"}
                aoTocar={() => aoEx(x.id)}
              />
            );
          })}
        </Grupo>
      )}
    </View>
  );
}

/* a evolução da dieta: as kcal de hoje e da semana e o diário dos últimos 3 meses (livres); o gráfico de kcal e macros é do Plus */
function EvolucaoDieta({
  g,
  c,
  desde,
  plus,
}: {
  g: Habito;
  c: Ctx;
  desde: string | null;
  plus: boolean;
}) {
  const sem = inicio("week", c.hoje);
  const D = diarioDaDieta(g, c, desde);
  const daSemana = D.filter((x) => x.dia >= sem);
  const antigos = desde ? diarioDaDieta(g, c, null).length - D.length : 0;
  return (
    <View>
      <View className="mb-6">
        <Blocos>
          <Bloco
            className="w-[48.5%]"
            rotulo="Kcal hoje"
            valor={nf(kcalDoDia(g, c, c.hoje))}
            detalhe="das refeições e de fora"
          />
          <Bloco
            className="w-[48.5%]"
            rotulo="Kcal na semana"
            valor={nf(daSemana.reduce((t, x) => t + x.k, 0))}
            detalhe={`${daSemana.length} ${daSemana.length === 1 ? "dia anotado" : "dias anotados"}`}
            quente
          />
        </Blocos>
      </View>
      {plus ? (
        <LinhaPlus
          titulo="Gráfico de kcal e macros com o Plus"
          motivo="O gráfico de kcal, proteína, carboidrato e gordura é do Homya Plus."
        />
      ) : null}
      {D.length ? (
        <Grupo rotulo={desde ? "Diário dos últimos 3 meses" : "Diário"}>
          {D.map((x) => (
            <Linha
              key={x.dia}
              titulo={diaDe(x.dia)}
              detalhe={[
                `${x.ref} ${x.ref === 1 ? "refeição" : "refeições"}`,
                x.fora ? `${x.fora} fora do plano` : "",
              ]
                .filter(Boolean)
                .join(" · ")}
              valor={`${nf(x.k)} kcal`}
            />
          ))}
        </Grupo>
      ) : (
        <Vazio
          icone={CalendarDays}
          titulo="Nada anotado ainda"
          texto="Marque as refeições em Hoje: cada dia aparece aqui, com as kcal."
        />
      )}
      {antigos > 0 ? (
        <LinhaPlus
          titulo={`Mais ${antigos} ${antigos === 1 ? "dia antigo" : "dias antigos"} com o Plus`}
          motivo="O histórico antes de 3 meses é do Homya Plus."
        />
      ) : null}
    </View>
  );
}
