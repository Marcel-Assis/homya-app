/* O formulário da dieta (dietForm do PWA): as refeições com o que come por dia em cada uma (nome, quantidade e g, un ou ml),
   os dias, quantas pessoas, o período e a verba. O Homya multiplica pelo período e acha o preço nas compras da casa;
   o preço e as kcal de cada alimento ficam na janela da dieta, não aqui. */
import { useState } from "react";
import { Pressable, View } from "react-native";
import { Plus, Trash2 } from "lucide-react-native";

import {
  Botao,
  CabecaDoPasso,
  Campo,
  Escolha,
  PeDoPasso,
  Fichas,
  Grupo,
  Icone,
  LinhaChave,
  Segmentado,
  Texto,
  useAviso,
} from "@/components/ui";
import { useDados } from "@/dados/dados";
import { useHabitos } from "@/dados/habitos";
import { lerNumero, MAX_ATIVOS, type Habito } from "@/dados/regras/habitos";
import {
  alvoCalculado,
  corpoDe,
  macros,
  OBJETIVOS,
  SEXOS,
  type Objetivo,
} from "@/dados/regras/habitos/energia";
import { meusAtivos } from "@/dados/regras/habitos/progresso";
import {
  cfgDieta,
  kcal,
  montarDieta,
  medidaSugerida,
  MEDIDAS,
  MOSTRAR_DIETA,
  OPCOES_MEDIDA,
  OPCOES_PERIODO_DIETA,
  pesoDaMedida,
  PASSOS_DIETA,
  passoDoErro,
  PERIODOS_DIETA,
  REFEICOES_INICIAIS,
  unidadeDaMedida,
  VERBAS_DIETA,
  type Alimento,
  type ErroDieta,
  type FormDieta as Form,
  type PeriodoDieta,
  type Refeicao,
} from "@/dados/regras/habitos/dieta";
import { alternar, DIAS_FICHAS, Erro, Rotulo } from "./campos";
import { macrosTexto, SugestoesAlimento } from "./Alimentos";

const novoId = () => Math.random().toString(36).slice(2, 8);
const escrito = (v: unknown) =>
  v == null || v === "" ? "" : String(v).replace(".", ",");

/* rascunho: a dieta de uma meta; "Pronto" devolve a linha montada e a meta cria junto (curadoria 31/10) */
/* a hora de exemplo de cada refeição (café, almoço, lanche, jantar): antes, todas mostravam 12:00 (curadoria 01/11) */
const HORA_SUGERIDA = ['07:00', '12:00', '16:00', '20:00'];

export function FormDieta({
  g,
  aoFim,
  rascunho,
}: {
  g: Habito | null;
  aoFim: (id: string | null) => void;
  rascunho?: (row: Record<string, unknown>) => void;
}) {
  const { dados } = useDados();
  const { ctx, criar, salvar } = useHabitos();
  const aviso = useAviso();
  const [f, setF] = useState<Form>(() => {
    const c = cfgDieta(g || { cfg: null });
    return {
      meals: g
        ? c.meals.map((m) => ({
            ...m,
            foods: m.foods.map((x) => ({
              ...x,
              q: escrito(x.q),
              mq: escrito(x.mq),
            })),
          }))
        : REFEICOES_INICIAIS.map((n) => ({
            id: novoId(),
            n,
            at: "",
            foods: [],
          })),
      per: c.per,
      bud: escrito(c.bud),
      wd: c.wd,
      ppl: String(c.ppl || 1),
      warn: c.warn !== false,
      show: c.show || "ref",
      kt: escrito(g?.cfg?.kt),
      kg: escrito(g?.cfg?.body?.kg),
      cm: escrito(g?.cfg?.body?.cm),
      age: escrito(g?.cfg?.body?.age),
      sex: g?.cfg?.body?.sex === "m" ? "m" : "f",
      obj: g?.cfg?.body?.obj || "manter",
    };
  });
  const [erro, setErro] = useState<ErroDieta | null>(null);
  /* a linha de medida aberta (uma por vez), pelo id do alimento */
  const [medAberta, setMedAberta] = useState<string | null>(null);
  /* os alimentos com o campo das kcal aberto ("Mudar kcal") */
  const [kcAberto, setKcAberto] = useState<string[]>([]);
  /* o alvo calculado pelo corpo, enquanto a pessoa escreve (fica à vista embaixo dos campos) */
  const calc = ((b) => (b ? alvoCalculado(b) : null))(
    corpoDe({
      body: {
        kg: lerNumero(f.kg),
        cm: lerNumero(f.cm),
        age: lerNumero(f.age),
        sex: f.sex,
        obj: f.obj,
      },
    }),
  );
  const mudar = <K extends keyof Form>(k: K, v: Form[K]) => (
    setF((x) => ({ ...x, [k]: v })),
    setErro(null)
  );
  const refeicao = (i: number, patch: Partial<Refeicao>) =>
    mudar(
      "meals",
      f.meals.map((m, j) => (j === i ? { ...m, ...patch } : m)),
    );
  const alimento = (i: number, j: number, patch: Partial<Alimento>) =>
    refeicao(i, {
      foods: f.meals[i].foods.map((x, k) => (k === j ? { ...x, ...patch } : x)),
    });
  const erroDe = (i: number, j: number) =>
    erro && erro.refeicao === i && erro.alimento === j ? erro.frase : null;

  const salvarForm = () => {
    if (!g && !rascunho && ctx && meusAtivos(ctx).length >= MAX_ATIVOS)
      return setErro({
        campo: "add",
        frase: `Você já tem ${MAX_ATIVOS} hábitos ativos. Pause ou conclua um para começar outro.`,
      });
    const r = montarDieta(f, g?.cfg ?? null);
    if ("erro" in r) return setErro(r.erro);
    if (rascunho)
      return rascunho({
        kind: "diet",
        title: "Dieta",
        emoji: null,
        private: true,
        ...r.row,
      });
    if (g) {
      const desfazer = salvar(g, r.row);
      aoFim(g.id);
      return aviso("Dieta salva", { desfazer });
    }
    const priv = dados.membros.length <= 1;
    const { g: novo, desfazer } = criar({
      kind: "diet",
      title: "Dieta",
      emoji: null,
      private: priv,
      ...r.row,
    });
    aoFim(novo?.id ?? null);
    aviso("Dieta começou", { desfazer });
  };

  const P = PERIODOS_DIETA[f.per];
  /* a dieta nova vai em etapas (Gus, 31/10): refeições → dias → alvo de kcal → compra → o anel. Continuar confere só até a etapa de
     agora (o erro de uma etapa adiante espera por ela); o erro de uma etapa que já passou volta para ela. Editar fica numa página só */
  const emPassos = !g && !rascunho;
  const [p, setP] = useState(0);
  const ve = (k: number) => !emPassos || p === k;
  const continuar = () => {
    const r = montarDieta(f, null);
    if ("erro" in r) {
      const k = passoDoErro(r.erro);
      if (k <= p) return (setErro(r.erro), setP(k));
    }
    setErro(null);
    setP(p + 1);
  };
  const pular = () => {
    if (p === 2) setF((x) => ({ ...x, kg: "", cm: "", age: "", kt: "" }));
    if (p === 3) setF((x) => ({ ...x, bud: "" }));
    setErro(null);
    setP(p + 1);
  };
  const [pergunta, sub] = PASSOS_DIETA[p];
  return (
    <View>
      {emPassos ? (
        <CabecaDoPasso
          i={p}
          n={PASSOS_DIETA.length}
          pergunta={pergunta}
          sub={sub}
        />
      ) : null}
      {ve(0) ? (
        <>
          {f.meals.map((m, i) => (
            <View key={m.id} className="mb-5">
              <View className="flex-row items-end gap-2">
                <View className="flex-1">
                  <Campo
                    rotulo={`Refeição ${i + 1}`}
                    value={m.n}
                    onChangeText={(t) => refeicao(i, { n: t })}
                    maxLength={30}
                  />
                </View>
                <View className="w-24">
                  <Campo
                    rotulo="Hora"
                    value={m.at}
                    onChangeText={(t) => refeicao(i, { at: t })}
                    placeholder={HORA_SUGERIDA[i] ?? '12:00'}
                    keyboardType="numbers-and-punctuation"
                    maxLength={5}
                  />
                </View>
              </View>
              <Grupo>
                {m.foods.map((x, j) => (
                  <View key={x.id} className="px-4 pt-3">
                    <View className="flex-row items-center gap-2">
                      <View className="flex-1">
                        <Campo
                          rotulo="Alimento"
                          value={x.n}
                          onChangeText={(t) => alimento(i, j, { n: t })}
                          maxLength={40}
                          placeholder="Arroz"
                        />
                      </View>
                      <View className="w-24">
                        {x.m ? (
                          <Campo
                            rotulo="Quantas"
                            value={String(x.mq ?? "")}
                            onChangeText={(t) => alimento(i, j, { mq: t })}
                            keyboardType="decimal-pad"
                            placeholder="2"
                          />
                        ) : (
                          <Campo
                            rotulo="Por dia"
                            value={String(x.q ?? "")}
                            onChangeText={(t) => alimento(i, j, { q: t })}
                            keyboardType="decimal-pad"
                            placeholder="150"
                          />
                        )}
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Tirar ${x.n || "o alimento"}`}
                        onPress={() =>
                          refeicao(i, {
                            foods: m.foods.filter((_, k) => k !== j),
                          })
                        }
                        className="mt-3 min-h-toque min-w-toque items-center justify-center"
                      >
                        <Icone
                          icone={Trash2}
                          tamanho={18}
                          cor="muted-foreground"
                        />
                      </Pressable>
                    </View>
                    <SugestoesAlimento
                      texto={x.n}
                      aoEscolher={(b) =>
                        alimento(i, j, {
                          n: b.n,
                          u: b.u,
                          q: String(b.q),
                          m: undefined,
                          mq: undefined,
                          kc: undefined,
                        })
                      }
                    />
                    <View className="-mt-1 mb-3">
                      <Segmentado
                        rotulo={`Medida de ${x.n || "o alimento"}`}
                        opcoes={[
                          ["g", "gramas"],
                          ["un", "unid."],
                          ["ml", "ml"],
                          ["med", "medida"],
                        ]}
                        valor={x.m ? "med" : x.u}
                        aoMudar={(u) =>
                          u === "med"
                            ? alimento(i, j, { m: medidaSugerida(x.n), mq: "" })
                            : alimento(i, j, {
                                u: u as "g" | "un" | "ml",
                                m: undefined,
                                mq: undefined,
                              })
                        }
                      />
                    </View>
                    {/* a medida caseira (colher, concha, fatia…): o Homya guarda o peso para a compra e as kcal */}
                    {x.m && MEDIDAS[x.m] ? (
                      <View className="-mx-4 mb-3">
                        <Escolha
                          titulo="Medida"
                          opcoes={OPCOES_MEDIDA}
                          valor={x.m}
                          aoEscolher={(m) => (
                            alimento(i, j, { m }),
                            setMedAberta(null)
                          )}
                          aberta={medAberta === x.id}
                          aoAbrir={() =>
                            setMedAberta((a) => (a === x.id ? null : x.id))
                          }
                        />
                        <Texto estilo="detalhe" tom="suave" className="px-4">
                          {`1 ${MEDIDAS[x.m][0]} de ${x.n.trim().toLowerCase() || "alimento"} ≈ ${pesoDaMedida(x.n, x.m)} ${unidadeDaMedida(x.n)}. O Homya usa o peso na compra e nas kcal.`}
                        </Texto>
                      </View>
                    ) : null}
                    <KcalDoAlimento
                      x={x}
                      aberto={kcAberto.includes(x.id)}
                      aoAbrir={() => setKcAberto((L) => [...L, x.id])}
                      aoMudar={(t) => alimento(i, j, { kc: t })}
                      erro={
                        erro &&
                        erro.refeicao === i &&
                        erro.alimento === j &&
                        erro.campo === "kc"
                          ? erro.frase
                          : null
                      }
                    />
                    <Erro frase={erro?.campo === "kc" ? null : erroDe(i, j)} />
                  </View>
                ))}
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    refeicao(i, {
                      foods: [
                        ...m.foods,
                        { id: novoId(), n: "", q: "", u: "g" },
                      ],
                    })
                  }
                  className="min-h-toque flex-row items-center gap-3 px-4 active:bg-accent"
                >
                  <Icone icone={Plus} tamanho={18} cor="destaque" />
                  <Texto>{`Alimento no ${m.n.toLowerCase() || "refeição"}`}</Texto>
                </Pressable>
              </Grupo>
            </View>
          ))}
          {f.meals.length < 8 ? (
            <Botao
              titulo="Adicionar refeição"
              tipo="contorno"
              icone={Plus}
              className="mb-5"
              onPress={() =>
                mudar("meals", [
                  ...f.meals,
                  { id: novoId(), n: "", at: "", foods: [] },
                ])
              }
            />
          ) : null}
          <Erro frase={erro?.campo === "add" ? erro.frase : null} />
        </>
      ) : null}

      {ve(1) ? (
        <>
          <Rotulo>Em que dias</Rotulo>
          <Fichas
            rotulo="Dias da dieta"
            className="mb-2"
            opcoes={DIAS_FICHAS}
            valores={f.wd}
            aoTocar={(d) => mudar("wd", alternar(f.wd, d))}
          />
          <Erro frase={erro?.campo === "wd" ? erro.frase : null} />
          <Campo
            rotulo="Quantas pessoas comem"
            value={f.ppl}
            onChangeText={(t) => mudar("ppl", t)}
            keyboardType="number-pad"
            maxLength={2}
          />
        </>
      ) : null}

      {ve(2) ? (
        <>
          {emPassos ? null : <Rotulo>Alvo de kcal (opcional)</Rotulo>}
          <View className="mb-3">
            <Segmentado
              rotulo="Objetivo"
              opcoes={OBJETIVOS}
              valor={f.obj || "manter"}
              aoMudar={(v: Objetivo) => mudar("obj", v)}
            />
          </View>
          <View className="mb-3">
            <Segmentado
              rotulo="Sexo"
              opcoes={SEXOS}
              valor={f.sex || "f"}
              aoMudar={(v: "f" | "m") => mudar("sex", v)}
            />
          </View>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Campo
                rotulo="Peso (kg)"
                value={f.kg}
                onChangeText={(t) => mudar("kg", t)}
                keyboardType="decimal-pad"
                maxLength={5}
                erro={erro?.campo === "kg" ? erro.frase : null}
              />
            </View>
            <View className="flex-1">
              <Campo
                rotulo="Altura (cm)"
                value={f.cm}
                onChangeText={(t) => mudar("cm", t)}
                keyboardType="number-pad"
                maxLength={3}
                erro={erro?.campo === "cm" ? erro.frase : null}
              />
            </View>
            <View className="flex-1">
              <Campo
                rotulo="Idade"
                value={f.age}
                onChangeText={(t) => mudar("age", t)}
                keyboardType="number-pad"
                maxLength={3}
                erro={erro?.campo === "age" ? erro.frase : null}
              />
            </View>
          </View>
          <Campo
            rotulo="Ou escreva o alvo (kcal por dia)"
            value={f.kt}
            onChangeText={(t) => mudar("kt", t)}
            keyboardType="number-pad"
            maxLength={5}
            placeholder={calc ? String(calc) : "2000"}
            erro={erro?.campo === "kt" ? erro.frase : null}
          />
          <Texto estilo="detalhe" tom="suave" className="-mt-2 mb-5 px-2">
            {calc
              ? `Pelo seu corpo: ${calc.toLocaleString("pt-BR")} kcal por dia. O treino e a corrida do dia somam a esse alvo.`
              : "Com o peso, a altura e a idade, o Homya calcula o alvo. O treino e a corrida do dia somam a ele."}
          </Texto>
        </>
      ) : null}

      {ve(3) ? (
        <>
          <Rotulo>Período da compra</Rotulo>
          <View className="mb-5">
            <Segmentado
              rotulo="Período da compra"
              opcoes={OPCOES_PERIODO_DIETA}
              valor={f.per}
              aoMudar={(v: PeriodoDieta) => mudar("per", v)}
            />
          </View>
          <Rotulo>{`Verba ${P[3]} (opcional)`}</Rotulo>
          <Fichas
            rotulo="Verba"
            className="mb-3"
            opcoes={VERBAS_DIETA[f.per].map(
              (v) => [String(v), `R$ ${v}`] as [string, string],
            )}
            valor={f.bud.replace(",00", "")}
            aoTocar={(v) => mudar("bud", v)}
          />
          <Campo
            rotulo="Outro valor (R$)"
            value={f.bud}
            onChangeText={(t) => mudar("bud", t)}
            keyboardType="decimal-pad"
            placeholder="0,00"
            erro={erro?.campo === "bud" ? erro.frase : null}
          />
        </>
      ) : null}

      {ve(4) ? (
        <>
          <Rotulo>O anel mostra</Rotulo>
          <Fichas
            rotulo="O anel mostra"
            className="mb-5"
            opcoes={Object.entries(MOSTRAR_DIETA) as [string, string][]}
            valor={f.show || "ref"}
            aoTocar={(v) => mudar("show", v)}
          />
          <Grupo nota="Avisa quando o que falta comprar passa da verba.">
            <LinhaChave
              titulo="Avisar da verba"
              ligado={f.warn}
              aoMudar={(v) => mudar("warn", v)}
            />
          </Grupo>
        </>
      ) : null}
      {emPassos && p < PASSOS_DIETA.length - 1 ? (
        <PeDoPasso
          botao="Continuar"
          aoContinuar={continuar}
          aoVoltar={p ? () => (setErro(null), setP(p - 1)) : undefined}
          aoPular={p === 2 || p === 3 ? pular : undefined}
        />
      ) : (
        <>
          <Botao
            titulo={g ? "Salvar" : rascunho ? "Pronto" : "Começar"}
            onPress={salvarForm}
          />
          {emPassos ? (
            <Botao
              titulo="Voltar"
              tipo="texto"
              onPress={() => (setErro(null), setP(p - 1))}
            />
          ) : null}
        </>
      )}
    </View>
  );
}

/* as kcal e os macros pela quantidade; "Mudar kcal" abre o campo das kcal (por 100 g ou ml, ou por unidade) */
function KcalDoAlimento({
  x,
  aberto,
  aoAbrir,
  aoMudar,
  erro,
}: {
  x: Alimento;
  aberto: boolean;
  aoAbrir: () => void;
  aoMudar: (t: string) => void;
  erro: string | null;
}) {
  if (!x.n.trim()) return null;
  const k = kcal(x),
    m = macros(x),
    escrito = x.kc != null && x.kc !== "",
    por = x.u === "un" ? "por unidade" : `em 100 ${x.u === "ml" ? "ml" : "g"}`;
  return (
    <View className="mb-3">
      {k != null && k > 0 ? (
        <Texto estilo="detalhe" tom="suave" className="px-2">
          {macrosTexto({ k, ...m })}
        </Texto>
      ) : k == null ? (
        <Texto estilo="detalhe" tom="suave" className="px-2">
          O Homya não conhece este alimento: escreva as kcal para ele entrar na
          conta do dia.
        </Texto>
      ) : null}
      {aberto || escrito || k == null ? (
        <View className="mt-2">
          <Campo
            rotulo={`Kcal ${por}`}
            value={String(x.kc ?? "")}
            onChangeText={aoMudar}
            keyboardType="number-pad"
            maxLength={4}
            placeholder="250"
            erro={erro}
          />
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={aoAbrir}
          className="min-h-toque justify-center px-2"
        >
          <Texto estilo="detalhe" tom="destaque">
            Mudar kcal
          </Texto>
        </Pressable>
      )}
    </View>
  );
}
