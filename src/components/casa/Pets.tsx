/* Casa › Pets (Gus 13/12/2026, prints aprovados em project-files/pets, DEC-M-135 a DEC-M-138).
   A página responde uma pergunta: "o pet está em dia?". Um pet por ficha no alto; o cartão diz quantos cuidados estão em dia. Os
   cuidados (vacina, vermífugo, banho…) são tarefas que se repetem: a faixa é do tipo, a pílula com as iniciais é de quem cuida e o
   check à direita marca feito. Marcar feito pergunta quanto custou (se quiser): o gasto vai para a Finanças, na categoria Pet. A
   ração mostra quanto falta do pacote e põe na lista com um toque. No Plus, a Mya lê a carteirinha de vacina por foto e o cartão do
   ano mostra quanto o pet custou (no Grátis, a prévia real fica fechada). As regras estão em src/dados/regras/pets.ts; as gravações,
   em src/dados/pets.ts. */
import { useMemo, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import {
  Bird,
  Bone,
  Cake,
  Camera,
  Cat,
  Dog,
  Fish,
  PawPrint,
  Pencil,
  Rabbit,
  Repeat,
  Stethoscope,
  Syringe,
  Users,
  Wallet,
  Weight,
  type LucideIcon,
} from "lucide-react-native";

import { JanelaPlanos } from "@/components/eu/Planos";
import { PreviaPlus, useTravas } from "@/components/eu/Plus";
import {
  JanelaTarefa,
  type AlvoTarefa,
} from "@/components/tarefas/JanelaTarefa";
import {
  BarraSeda,
  Botao,
  BotaoSeda,
  Campo,
  CartaoVidro,
  ChaveQuemVe,
  ContornoNeon,
  DivisorSeda,
  EscolhaExcluir,
  Fichas,
  FichasSeda,
  Janela,
  LinhaAgenda,
  LinhaSeda,
  MaisOpcoes,
  Mya,
  PilulasEscolha,
  PilulasProntas,
  SecaoSeda,
  useAviso,
  Vazio,
} from "@/components/ui";
import { Tela } from "@/components/ui/Tela";
import { lerCarteirinha, type VacinaLida } from "@/dados/carteirinha";
import { jaNaLista } from "@/dados/regras/compras";
import { useDados } from "@/dados/dados";
import { useIALiberada } from "@/dados/homya2";
import { usePets } from "@/dados/pets";
import { iniciais } from "@/dados/regras/casaSeda";
import type { Tarefa } from "@/dados/regras/hoje";
import {
  campoDaData,
  cuidadoSemPet,
  cuidadosDeSempre,
  cuidadosDoPet,
  custoDoAno,
  dataDoCampo,
  descricaoDoPet,
  emDiaDoPet,
  errosDoPet,
  gastoNoMes,
  gruposDoTipo,
  itemDaRacao,
  lembreteDaVacina,
  linhaDoPet,
  nomeDoCuidado,
  numeroDoCampo,
  petDaTarefa,
  primeiraData,
  proximaDoCuidado,
  racaoAcabando,
  racaoDoPet,
  racoesAcabando,
  REPETE_CUIDADO,
  textoDaRacao,
  textoDoRepete,
  TIPOS_CUIDADO,
  TIPOS_PET,
  cuidadoDaCarteirinha,
  type ErrosPet,
  type FormPet,
  type GrupoDeCuidado,
  type NovoCuidado,
  type Pet,
  type TipoCuidado,
  type TipoPet,
} from "@/dados/regras/pets";
import { brl, curto, hojeStr, mesChave, nomeMes, somarDias } from "@/lib/datas";
import { useSeda } from "@/tema/TemaProvider";
import { ESPACO_SEDA, RAIO_SEDA } from "@/tema/seda";
import type { CategoriaSeda } from "@/dados/regras/hojeSeda";
import { FONTE } from "@/tema/tokens";
import { tam } from "@/tema/escala";

export const ICONE_PET: Record<TipoPet, LucideIcon> = {
  cao: Dog,
  gato: Cat,
  passaro: Bird,
  peixe: Fish,
  roedor: Rabbit,
  outro: PawPrint,
};
const CAT_CUIDADO: Record<TipoCuidado, CategoriaSeda> = {
  vacina: "cat-saude",
  vermifugo: "cat-saude",
  pulga: "cat-saude",
  consulta: "cat-saude",
  banho: "cat-limpeza",
  unha: "cat-servicos",
  outro: "cat-outros",
};
const SIGLA = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
const MESES_CURTOS = [
  "JAN",
  "FEV",
  "MAR",
  "ABR",
  "MAI",
  "JUN",
  "JUL",
  "AGO",
  "SET",
  "OUT",
  "NOV",
  "DEZ",
];
/* a coluna da data: o dia da semana até daqui a 6 dias; depois, o mês (o vermífugo de janeiro, a vacina do ano que vem) */
const siglaDaData = (d: string, hoje: string) =>
  d <= somarDias(hoje, 6)
    ? SIGLA[new Date(`${d}T12:00:00`).getDay()]!
    : MESES_CURTOS[Number(d.slice(5, 7)) - 1]!;
const MOTIVO_CARTEIRINHA =
  "Ler a carteirinha de vacina por foto é do Homya Plus. Os cuidados e os lembretes do pet continuam no Grátis.";
const MOTIVO_ANO =
  "Quanto o pet custou no ano é do Homya Plus. Os gastos de cada mês continuam no Grátis.";

/* quem mora na casa, para "quem cuida" e a cor de cada um */
function useMoradores() {
  const { dados, eu } = useDados();
  return useMemo(() => {
    const ms = dados.membros;
    const nome = (u: string | null) =>
      !u
        ? ""
        : u === eu
          ? "Você"
          : (ms.find((m) => m.user_id === u)?.display_name ?? "Alguém").split(
              /\s+/,
            )[0]!;
    const n12 = (u: string) =>
      ((Math.max(
        0,
        ms.findIndex((m) => m.user_id === u),
      ) %
        2) +
        1) as 1 | 2;
    const nomeCheio = (u: string) =>
      ms.find((m) => m.user_id === u)?.display_name ?? "Você";
    return { ms, nome, n12, nomeCheio, sozinho: ms.length < 2 };
  }, [dados.membros, eu]);
}

/* a linha da Mya com o contorno da IA, logo abaixo do bloco a que se refere */
function LinhaMya({
  texto,
  aoTocar,
  plus,
}: {
  texto: string;
  aoTocar: () => void;
  plus?: boolean;
}) {
  const { cores } = useSeda();
  return (
    <ContornoNeon raio={RAIO_SEDA.campo}>
      <Pressable
        onPress={aoTocar}
        accessibilityRole="button"
        accessibilityLabel={texto}
        style={({ pressed }) => [
          s.mya,
          { backgroundColor: cores.vidro },
          pressed && { opacity: 0.7 },
        ]}
      >
        <Mya tamanho={tam(30)} />
        <Text style={[s.myaTexto, { color: cores.texto }]}>{texto}</Text>
        {plus ? (
          <Text style={[s.mini, { color: cores.marca }]}>PLUS</Text>
        ) : null}
      </Pressable>
    </ContornoNeon>
  );
}

/* o círculo com o bicho */
function Rosto({ kind, tamanho = 52 }: { kind: TipoPet; tamanho?: number }) {
  const { cores } = useSeda();
  const I = ICONE_PET[kind];
  return (
    <View
      style={[
        s.rosto,
        {
          width: tam(tamanho),
          height: tam(tamanho),
          borderRadius: tam(tamanho) / 2,
          backgroundColor: cores.superficie,
          borderColor: cores.borda,
        },
      ]}
    >
      <I color={cores.texto} size={tam(tamanho / 2)} strokeWidth={2} />
    </View>
  );
}

/* ======================= a página ======================= */
export function PaginaPets() {
  const { cores } = useSeda();
  const router = useRouter();
  const { dados } = useDados();
  const aviso = useAviso();
  const { cuidadoFeito, racaoNaLista } = usePets();
  const { gratis } = useTravas();
  const comIA = useIALiberada();
  const { nome, n12, nomeCheio } = useMoradores();
  const hoje = hojeStr();
  const [sel, setSel] = useState<string | null>(null);
  const [novo, setNovo] = useState(false);
  const [editar, setEditar] = useState<Pet | null>(null);
  const [cuidado, setCuidado] = useState(false);
  const [feito, setFeito] = useState<{ t: Tarefa; volta: () => void } | null>(
    null,
  );
  const [racao, setRacao] = useState<"contar" | "comprei" | null>(null);
  const [alvo, setAlvo] = useState<AlvoTarefa>(null);
  const [carteirinha, setCarteirinha] = useState(false);
  const [planos, setPlanos] = useState<string | null>(null);

  const pets = dados.pets;
  const pet = pets.find((p) => p.id === sel) ?? pets[0] ?? null;

  if (!pet) {
    return (
      <Tela titulo="Pets" voltar={["Casa", "/casa"]} aba="casa">
        <Vazio
          icone={PawPrint}
          titulo="Os pets da casa"
          texto="Cadastre o pet e o Homya lembra da vacina, do vermífugo e do banho, avisa antes de a ração acabar e soma quanto ele custa. Quem cuida recebe o aviso."
          botao={{ titulo: "Cadastrar o pet", aoTocar: () => setNovo(true) }}
        />
        <JanelaPet
          aberta={novo}
          aoFechar={() => setNovo(false)}
          aoSalvar={(p) => setSel(p.id)}
        />
      </Tela>
    );
  }

  const cuidados = cuidadosDoPet(dados.tarefas, pet.id);
  const estado = emDiaDoPet(dados.tarefas, pet.id, hoje);
  const r = racaoDoPet(pet, hoje);
  const mes = hoje.slice(0, 7);
  const noMes = gastoNoMes(dados.gastosPets, pet.id, mes);
  const ultimos = dados.gastosPets
    .filter((g) => g.pet_id === pet.id)
    .slice(0, 3);
  const ano = custoDoAno(dados.gastosPets, pet.id, hoje);

  const marcar = (t: Tarefa) => setFeito({ t, volta: cuidadoFeito(t) });
  const porNaLista = () => {
    const x = racaoNaLista(pet);
    aviso(
      x.ja
        ? "A ração já está na lista"
        : `Na lista: ${x.titulo ?? itemDaRacao(pet)}`,
      x.desfazer ? { desfazer: x.desfazer } : undefined,
    );
  };
  const abrirCarteirinha = () =>
    gratis ? setPlanos(MOTIVO_CARTEIRINHA) : setCarteirinha(true);

  return (
    <Tela titulo="Pets" voltar={["Casa", "/casa"]} aba="casa">
      <View style={s.pilha}>
        <FichasSeda<string>
          rotulo="Escolher o pet"
          opcoes={pets.map((p) => [p.id, p.name] as [string, string])}
          icones={Object.fromEntries(
            pets.map((p) => [p.id, ICONE_PET[p.kind]]),
          )}
          valor={pet.id}
          aoMudar={setSel}
          mais={{ rotulo: "Novo pet", aoTocar: () => setNovo(true) }}
        />

        {/* 1. o cartão do pet: em dia? */}
        <CartaoVidro>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${pet.name}: editar`}
            onPress={() => setEditar(pet)}
            style={({ pressed }) => [s.cabeca, pressed && { opacity: 0.7 }]}
          >
            <Rosto kind={pet.kind} />
            <View style={s.texto}>
              <Text
                style={[s.nomePet, { color: cores.texto }]}
                numberOfLines={1}
              >
                {pet.name}
              </Text>
              <Text
                style={[s.detalhe, { color: cores["texto-suave"] }]}
                numberOfLines={1}
              >
                {[descricaoDoPet(pet, hoje), pet.private ? "só você vê" : ""]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
            <Pencil
              color={cores["texto-suave"]}
              size={tam(18)}
              strokeWidth={2}
            />
          </Pressable>
          {estado.total ? (
            <>
              <View style={s.linhaBase}>
                <Text
                  style={[s.grande, { color: cores.texto }]}
                >{`${estado.emDia} de ${estado.total}`}</Text>
                <Text style={[s.rotulo, { color: cores["texto-suave"] }]}>
                  {estado.total === 1 ? "cuidado em dia" : "cuidados em dia"}
                </Text>
              </View>
              <View
                style={s.segmentos}
                accessibilityRole="progressbar"
                accessibilityValue={{
                  min: 0,
                  max: estado.total,
                  now: estado.emDia,
                }}
              >
                {cuidados.slice(0, 14).map((t) => (
                  <View
                    key={t.id}
                    style={[
                      s.segmento,
                      {
                        backgroundColor:
                          t.due_date < hoje ? cores.alerta : cores.ok,
                      },
                    ]}
                  />
                ))}
              </View>
            </>
          ) : (
            <View style={s.altoBotao}>
              <Text style={[s.frase, { color: cores["texto-suave"] }]}>
                Nenhum cuidado ainda. Ponha a vacina, o vermífugo e o banho e o
                Homya avisa quem cuida.
              </Text>
              <View style={s.altoBotao}>
                <BotaoSeda
                  titulo="Pôr um cuidado"
                  onPress={() => setCuidado(true)}
                />
              </View>
            </View>
          )}
        </CartaoVidro>

        {/* 2. os próximos cuidados (tarefas que se repetem) */}
        {cuidados.length ? (
          <SecaoSeda
            titulo="Próximos cuidados"
            acao={{
              titulo: "+ Cuidado",
              aoTocar: () => setCuidado(true),
              rotulo: `Novo cuidado de ${pet.name}`,
            }}
          >
            <CartaoVidro>
              {cuidados.map((t, i) => {
                const k = petDaTarefa(t)?.k ?? "outro";
                const atrasada = t.due_date < hoje;
                return (
                  <View key={t.id}>
                    {i ? <DivisorSeda /> : null}
                    <LinhaAgenda
                      semana={siglaDaData(t.due_date, hoje)}
                      dia={String(+t.due_date.slice(8, 10))}
                      categoria={atrasada ? "cat-saude" : CAT_CUIDADO[k]}
                      nome={cuidadoSemPet(t, pet)}
                      detalhe={[
                        atrasada
                          ? "atrasado"
                          : t.due_date === hoje
                            ? "hoje"
                            : "",
                        textoDoRepete(t.recurrence_days),
                        Array.isArray((t.opts as { r?: unknown } | null)?.r)
                          ? "revezam"
                          : t.assigned_to
                            ? nome(t.assigned_to)
                            : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                      morador={
                        t.assigned_to
                          ? {
                              iniciais: iniciais(nomeCheio(t.assigned_to)),
                              n: n12(t.assigned_to),
                            }
                          : undefined
                      }
                      feito={false}
                      aoMarcar={() => marcar(t)}
                      aoTocar={() => setAlvo({ t })}
                      rotuloTocar={`Abrir ${t.title}`}
                    />
                  </View>
                );
              })}
            </CartaoVidro>
          </SecaoSeda>
        ) : null}
        {comIA && cuidados.length ? (
          <LinhaMya
            texto={`Peça à Mya: “dei banho ${pet.kind === "gato" ? "no" : "na"} ${pet.name}, 60 reais”`}
            aoTocar={() =>
              router.push({
                pathname: "/pedir",
                params: {
                  pedido: `Dei banho em ${pet.name} hoje, foi 60 reais`,
                  vez: String(Date.now()),
                },
              })
            }
          />
        ) : null}

        {/* 3. a ração */}
        {r ? (
          <CartaoVidro>
            <View style={s.linhaEntre}>
              <Text style={[s.nome, { color: cores.texto }]}>Ração</Text>
              <Text
                style={[
                  s.detalhe,
                  {
                    color: racaoAcabando(r)
                      ? cores.alerta
                      : cores["texto-suave"],
                  },
                ]}
              >
                {textoDaRacao(r)}
              </Text>
            </View>
            <View style={s.barra}>
              <BarraSeda
                parte={r.parte}
                tom={racaoAcabando(r) ? "alerta" : "ok"}
                rotulo={`Ração: ${Math.round(r.parte * 100)}% do pacote já foi`}
              />
            </View>
            <View style={s.linhaEntre}>
              <Text
                style={[s.detalhe, { color: cores["texto-suave"] }]}
              >{`${pet.food_name ?? "O pacote"} dura uns ${pet.food_days} dias`}</Text>
              {pet.food_price ? (
                <Text style={[s.detalhe, { color: cores["texto-suave"] }]}>
                  {brl(pet.food_price)}
                </Text>
              ) : null}
            </View>
            <View style={[s.duplo, s.altoBotao]}>
              <View style={s.metade}>
                <BotaoSeda
                  titulo="Pôr na lista"
                  onPress={porNaLista}
                  contorno={!racaoAcabando(r)}
                />
              </View>
              <View style={s.metade}>
                <BotaoSeda
                  titulo="Comprei"
                  onPress={() => setRacao("comprei")}
                  contorno
                />
              </View>
            </View>
            <Botao
              titulo="Mudar o pacote"
              tipo="texto"
              className="mt-2"
              onPress={() => setRacao("contar")}
            />
          </CartaoVidro>
        ) : (
          <CartaoVidro>
            <LinhaSeda
              icone={Bone}
              titulo="Contar a ração"
              detalhe="O Homya avisa uns dias antes de acabar"
              aoTocar={() => setRacao("contar")}
            />
          </CartaoVidro>
        )}

        {/* 4. os gastos do mês e, no Plus, o ano */}
        <SecaoSeda titulo={`Gastos em ${nomeMes(mesChave())}`}>
          <CartaoVidro>
            <View style={s.linhaEntre}>
              <Text style={[s.medio, { color: cores.texto }]}>
                {brl(noMes)}
              </Text>
              <Text style={[s.detalhe, { color: cores["texto-suave"] }]}>
                {pet.private ? "só seus" : "entram nos gastos da casa"}
              </Text>
            </View>
            {ultimos.length ? (
              ultimos.map((g) => (
                <View key={g.id} style={s.linhaEntre}>
                  <Text
                    style={[
                      s.detalhe,
                      s.texto,
                      { color: cores["texto-suave"] },
                    ]}
                    numberOfLines={1}
                  >{`${curto(g.day)} · ${cuidadoSemPet(g, pet)}`}</Text>
                  <Text style={[s.detalhe, { color: cores.texto }]}>
                    {brl(g.amount)}
                  </Text>
                </View>
              ))
            ) : (
              <Text style={[s.frase, { color: cores["texto-suave"] }]}>
                Ao marcar um cuidado feito, o Homya pergunta quanto custou. O
                gasto vai para a Finanças, na categoria Pet.
              </Text>
            )}
          </CartaoVidro>
        </SecaoSeda>
        {ano.total > 0 ? (
          <PreviaPlus
            titulo={`Quanto ${pet.name} custou no ano`}
            motivo={MOTIVO_ANO}
            perda={`Já está somado com os gastos de ${pet.name}. No Grátis, fica fechado.`}
          >
            <CartaoVidro>
              <Text style={[s.rotulo, { color: cores["texto-suave"] }]}>
                Nos últimos 12 meses
              </Text>
              <Text style={[s.grande, { color: cores.texto }]}>
                {brl(ano.total)}
              </Text>
              {ano.partes.map((p) => (
                <View key={p.k} style={s.parte}>
                  <View style={s.linhaEntre}>
                    <Text style={[s.detalhe, { color: cores.texto }]}>
                      {p.titulo}
                    </Text>
                    <Text
                      style={[s.detalhe, { color: cores["texto-suave"] }]}
                    >{`${brl(p.valor)} · ${Math.round(p.parte * 100)}%`}</Text>
                  </View>
                  <BarraSeda
                    parte={p.parte}
                    rotulo={`${p.titulo}: ${Math.round(p.parte * 100)}%`}
                  />
                </View>
              ))}
            </CartaoVidro>
          </PreviaPlus>
        ) : null}

        {/* 5. a carteirinha por foto (Plus) */}
        {pet.kind === "cao" || pet.kind === "gato" ? (
          <LinhaMya
            texto="Tire foto da carteirinha de vacina: a Mya cria os lembretes"
            aoTocar={abrirCarteirinha}
            plus={gratis}
          />
        ) : null}
      </View>

      <JanelaPet
        aberta={novo}
        aoFechar={() => setNovo(false)}
        aoSalvar={(p) => setSel(p.id)}
      />
      <JanelaPet
        aberta={!!editar}
        pet={editar}
        aoFechar={() => setEditar(null)}
      />
      <JanelaCuidado
        aberta={cuidado}
        pet={pet}
        aoFechar={() => setCuidado(false)}
      />
      <JanelaFeito alvo={feito} pet={pet} aoFechar={() => setFeito(null)} />
      <JanelaRacao modo={racao} pet={pet} aoFechar={() => setRacao(null)} />
      <JanelaCarteirinha
        aberta={carteirinha}
        pet={pet}
        aoFechar={() => setCarteirinha(false)}
      />
      <JanelaTarefa alvo={alvo} aoFechar={() => setAlvo(null)} />
      <JanelaPlanos
        aberta={planos != null}
        motivo={planos ?? undefined}
        aoFechar={() => setPlanos(null)}
      />
    </Tela>
  );
}

/* ======================= na Casa: "Precisa de atenção" ======================= */
/* a ração acabando (até 5 dias) sobe para a Casa, com a ação na linha (DEC-M-066: "Precisa de atenção" só quando há). Os cuidados
   atrasados já aparecem em "Próximas", como toda tarefa */
export function PetsNaCasa() {
  const { cores } = useSeda();
  const router = useRouter();
  const { dados } = useDados();
  const aviso = useAviso();
  const { racaoNaLista } = usePets();
  const hoje = hojeStr();
  const lista = racoesAcabando(dados.pets, hoje).filter(
    (x) => !jaNaLista(itemDaRacao(x.p), dados.compras),
  );
  if (!lista.length) return null;
  return (
    <SecaoSeda titulo="Precisa de atenção">
      <CartaoVidro>
        {lista.map(({ p, r }, i) => (
          <View key={p.id}>
            {i ? <DivisorSeda /> : null}
            <LinhaSeda
              icone={Bone}
              titulo={`Ração ${p.kind === "gato" ? "do" : "da"} ${p.name}: ${textoDaRacao(r)}`}
              detalhe={p.food_name ?? undefined}
              aoTocar={() => router.push("/casa/pets")}
              fim={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Pôr ${itemDaRacao(p)} na lista`}
                  onPress={() => {
                    const x = racaoNaLista(p);
                    aviso(
                      x.ja
                        ? "A ração já está na lista"
                        : `Na lista: ${x.titulo ?? itemDaRacao(p)}`,
                      x.desfazer ? { desfazer: x.desfazer } : undefined,
                    );
                  }}
                  style={({ pressed }) => [
                    s.fichaAcao,
                    { borderColor: cores.borda },
                    pressed && { opacity: 0.6 },
                  ]}
                >
                  <Text style={[s.detalhe, { color: cores.texto }]}>
                    Pôr na lista
                  </Text>
                </Pressable>
              }
            />
          </View>
        ))}
      </CartaoVidro>
    </SecaoSeda>
  );
}

/* ======================= novo pet ou editar ======================= */
export function JanelaPet({
  aberta,
  pet,
  aoFechar,
  aoSalvar,
}: {
  aberta: boolean;
  pet?: Pet | null;
  aoFechar: () => void;
  aoSalvar?: (p: Pet) => void;
}) {
  return (
    <Janela
      aberta={aberta}
      titulo={pet ? `Editar ${pet.name}` : "Novo pet"}
      aoFechar={aoFechar}
    >
      {aberta ? (
        <FormPet pet={pet ?? null} aoFechar={aoFechar} aoSalvar={aoSalvar} />
      ) : null}
    </Janela>
  );
}

function FormPet({
  pet,
  aoFechar,
  aoSalvar,
}: {
  pet: Pet | null;
  aoFechar: () => void;
  aoSalvar?: (p: Pet) => void;
}) {
  const aviso = useAviso();
  const { eu } = useDados();
  const { salvarPet, criarCuidados, excluirPet } = usePets();
  const { ms, sozinho } = useMoradores();
  const hoje = hojeStr();
  const [f, setF] = useState<FormPet>(() => ({
    nome: pet?.name ?? "",
    kind: pet?.kind ?? "cao",
    nascimento: campoDaData(pet?.birth ?? null),
    peso: pet?.weight ? String(pet.weight).replace(".", ",") : "",
    raca: pet?.breed ?? "",
    vet: pet?.vet ?? "",
    soEu: pet?.private ?? false,
  }));
  const [grupos, setGrupos] = useState<GrupoDeCuidado[]>(() =>
    gruposDoTipo("cao").map((g) => g[0]),
  );
  const [quem, setQuem] = useState<string>(eu ?? "");
  const [erros, setErros] = useState<ErrosPet>({});
  const [apagar, setApagar] = useState(false);
  const mudar = (p: Partial<FormPet>) => (
    setF((x) => ({ ...x, ...p })),
    setErros({})
  );
  const doTipo = gruposDoTipo(f.kind);
  const marcados = grupos.filter((g) => doTipo.some((d) => d[0] === g));
  const revezar = quem === "__reveza";

  const salvar = () => {
    const e = errosDoPet(f, hoje);
    if (Object.keys(e).length) return setErros(e);
    const r = salvarPet(linhaDoPet(f), pet);
    if (!r.p) return;
    let n = 0,
      voltaCuidados: (() => void) | null = null;
    if (!pet && marcados.length) {
      const sempre = cuidadosDeSempre(f.kind);
      const lista: NovoCuidado[] = marcados.flatMap((g) =>
        sempre[g].map((c) => ({
          k: c.k,
          titulo: c.titulo,
          dia: primeiraData(c.k, hoje),
          cada: c.cada,
          quem: revezar ? null : quem || null,
          revezar: revezar ? ms.map((m) => m.user_id) : [],
        })),
      );
      const c = criarCuidados(r.p, lista);
      n = c.n;
      voltaCuidados = c.desfazer;
    }
    aviso(
      pet
        ? "Pet mudado"
        : n
          ? `${r.p.name} cadastrado, com ${n} ${n === 1 ? "cuidado" : "cuidados"}`
          : `${r.p.name} cadastrado`,
      {
        desfazer: () => (voltaCuidados?.(), r.desfazer?.()),
      },
    );
    aoFechar();
    aoSalvar?.(r.p);
  };

  if (apagar && pet)
    return (
      <EscolhaExcluir
        frase={`Excluir ${pet.name}? Os cuidados que ainda não foram feitos saem junto. Os gastos ficam na Finanças.`}
        ligados={[]}
        opcoes={[
          {
            titulo: `Excluir ${pet.name}`,
            tipo: "perigo",
            aoTocar: () => {
              excluirPet(pet);
              aviso(`${pet.name} saiu`);
              aoFechar();
            },
          },
        ]}
        aoCancelar={() => setApagar(false)}
      />
    );

  return (
    <View>
      {!sozinho && !pet ? (
        <ChaveQuemVe
          soEu={f.soEu}
          aoMudar={(v) => mudar({ soEu: v })}
          notaCasa="Todos da casa veem e cuidam."
          notaEu="Só você vê este pet e os cuidados dele."
        />
      ) : null}
      <Campo
        rotulo="Nome"
        value={f.nome}
        onChangeText={(x) => mudar({ nome: x })}
        placeholder="Ex.: Mel"
        maxLength={40}
        erro={erros.nome}
      />
      <PilulasEscolha<TipoPet>
        rotulo="É um"
        opcoes={TIPOS_PET.map(([v, titulo]) => ({ v, titulo }))}
        valor={f.kind}
        aoEscolher={(v) => (
          mudar({ kind: v }),
          setGrupos(gruposDoTipo(v).map((g) => g[0]))
        )}
      />
      {!pet && doTipo.length ? (
        <View style={s.bloco}>
          <Fichas<GrupoDeCuidado>
            rotulo="Lembrar de"
            opcoes={doTipo}
            valores={marcados}
            aoTocar={(g) =>
              setGrupos((x) =>
                x.includes(g) ? x.filter((y) => y !== g) : [...x, g],
              )
            }
          />
          <Text style={[s.nota]}>
            {marcados.length
              ? "Viram tarefas que se repetem, no Hoje de quem cuida. As datas você ajusta depois."
              : "Sem lembretes por enquanto. Dá para pôr depois."}
          </Text>
        </View>
      ) : null}
      <PilulasProntas
        itens={[
          {
            id: "n",
            rotulo: "Nascimento",
            valor: f.nascimento.trim() ? f.nascimento : "Nascimento",
            icone: Cake,
            conteudo: (fechar) => (
              <Campo
                rotulo="Nasceu em"
                value={f.nascimento}
                onChangeText={(x) => mudar({ nascimento: x })}
                mascara="data"
                placeholder="15/03/2022"
                returnKeyType="done"
                onSubmitEditing={fechar}
                erro={erros.nascimento}
              />
            ),
          },
          {
            id: "p",
            rotulo: "Peso",
            valor: f.peso.trim() ? `${f.peso} kg` : "Peso",
            icone: Weight,
            conteudo: (fechar) => (
              <Campo
                rotulo="Peso em kg"
                value={f.peso}
                onChangeText={(x) => mudar({ peso: x })}
                keyboardType="decimal-pad"
                placeholder="12"
                returnKeyType="done"
                onSubmitEditing={fechar}
                erro={erros.peso}
              />
            ),
          },
          !pet && !sozinho && !f.soEu && marcados.length
            ? {
                id: "q",
                rotulo: "Quem cuida",
                valor: revezar
                  ? "Revezando"
                  : quem === eu
                    ? "Você cuida"
                    : `${ms.find((m) => m.user_id === quem)?.display_name.split(/\s+/)[0] ?? "Alguém"} cuida`,
                icone: Users,
                conteudo: (fechar) => (
                  <PilulasEscolha<string>
                    rotulo="Quem cuida"
                    opcoes={[
                      ...ms.map((m) => ({
                        v: m.user_id,
                        titulo:
                          m.user_id === eu
                            ? "Você"
                            : m.display_name.split(/\s+/)[0]!,
                        rosto: {
                          nome: m.display_name,
                          uid: m.user_id,
                          foto: m.avatar,
                        },
                      })),
                      { v: "__reveza", titulo: "Revezar" },
                    ]}
                    valor={quem}
                    aoEscolher={(v) => (setQuem(v), fechar())}
                  />
                ),
              }
            : null,
        ]}
      />
      <MaisOpcoes
        resumo="Raça e veterinário"
        valor={[f.raca, f.vet].filter(Boolean).join(" · ") || undefined}
      >
        <Campo
          rotulo="Raça"
          value={f.raca}
          onChangeText={(x) => mudar({ raca: x })}
          placeholder="Ex.: vira-lata"
          maxLength={60}
        />
        <Campo
          rotulo="Veterinário"
          value={f.vet}
          onChangeText={(x) => mudar({ vet: x })}
          placeholder="Ex.: Dra. Ana, (11) 99999-0000"
          maxLength={120}
        />
      </MaisOpcoes>
      <Botao
        titulo={
          pet
            ? "Salvar"
            : f.nome.trim()
              ? `Salvar ${f.nome.trim().split(/\s+/)[0]}`
              : "Salvar"
        }
        onPress={salvar}
      />
      {pet ? (
        <Botao
          titulo={`Excluir ${pet.name}`}
          tipo="texto"
          className="mt-2"
          onPress={() => setApagar(true)}
        />
      ) : null}
    </View>
  );
}

/* ======================= novo cuidado ======================= */
const QUANDO: [string, string][] = [
  ["0", "Hoje"],
  ["1", "Amanhã"],
  ["7", "Em 7 dias"],
  ["30", "Em 30 dias"],
  ["x", "Outro dia"],
];
const CADA_PADRAO: Record<TipoCuidado, number> = {
  vacina: 365,
  vermifugo: 90,
  banho: 15,
  pulga: 30,
  consulta: 365,
  unha: 30,
  outro: 0,
};
function JanelaCuidado({
  aberta,
  pet,
  aoFechar,
}: {
  aberta: boolean;
  pet: Pet;
  aoFechar: () => void;
}) {
  return (
    <Janela
      aberta={aberta}
      titulo={`Cuidado de ${pet.name}`}
      aoFechar={aoFechar}
    >
      {aberta ? <FormCuidado pet={pet} aoFechar={aoFechar} /> : null}
    </Janela>
  );
}
function FormCuidado({ pet, aoFechar }: { pet: Pet; aoFechar: () => void }) {
  const aviso = useAviso();
  const { eu } = useDados();
  const { criarCuidados } = usePets();
  const { ms, sozinho } = useMoradores();
  const hoje = hojeStr();
  const [k, setK] = useState<TipoCuidado>("vacina");
  const [titulo, setTitulo] = useState("");
  const [quando, setQuando] = useState("0");
  const [outroDia, setOutroDia] = useState("");
  const [cada, setCada] = useState<number>(CADA_PADRAO.vacina);
  const [quem, setQuem] = useState<string>(eu ?? "");
  const [erro, setErro] = useState<{ campo: "t" | "d"; frase: string } | null>(
    null,
  );
  const nomePadrao = nomeDoCuidado(k);
  const dia =
    quando === "x" ? dataDoCampo(outroDia) : somarDias(hoje, Number(quando));
  const salvar = () => {
    const t = (titulo.trim() || nomePadrao).replace(/\s+/g, " ");
    if (k === "outro" && !titulo.trim())
      return setErro({
        campo: "t",
        frase: "Escreva o cuidado, como “Remédio do coração”.",
      });
    if (!dia)
      return setErro({ campo: "d", frase: "Escreva o dia como 20/12/2026." });
    const revezar = quem === "__reveza" && !!cada;
    const c = criarCuidados(pet, [
      {
        k,
        titulo: t,
        dia,
        cada,
        quem: revezar ? null : quem || null,
        revezar: revezar ? ms.map((m) => m.user_id) : [],
      },
    ]);
    aviso(
      `${t}: ${dia === hoje ? "hoje" : curto(dia)}${cada ? `, ${textoDoRepete(cada)}` : ""}`,
      { desfazer: c.desfazer },
    );
    aoFechar();
  };
  return (
    <View>
      <PilulasEscolha<TipoCuidado>
        rotulo="O que é"
        opcoes={TIPOS_CUIDADO.map(([v, t]) => ({ v, titulo: t }))}
        valor={k}
        aoEscolher={(v) => (setK(v), setCada(CADA_PADRAO[v]), setErro(null))}
      />
      <Campo
        rotulo="Nome (se quiser)"
        value={titulo}
        onChangeText={(x) => (setTitulo(x), setErro(null))}
        placeholder={
          k === "vacina"
            ? "Ex.: Vacina V10"
            : k === "outro"
              ? "Ex.: Remédio do coração"
              : nomePadrao
        }
        maxLength={60}
        erro={erro?.campo === "t" ? erro.frase : undefined}
      />
      <PilulasProntas
        itens={[
          {
            id: "d",
            rotulo: "Quando",
            valor:
              quando === "x"
                ? outroDia || "Outro dia"
                : QUANDO.find((q) => q[0] === quando)![1],
            icone: Stethoscope,
            conteudo: (fechar) => (
              <View>
                <PilulasEscolha<string>
                  rotulo="Quando"
                  opcoes={QUANDO.map(([v, t]) => ({ v, titulo: t }))}
                  valor={quando}
                  aoEscolher={(v) => (
                    setQuando(v),
                    setErro(null),
                    v !== "x" && fechar()
                  )}
                />
                {quando === "x" ? (
                  <Campo
                    rotulo="Dia"
                    value={outroDia}
                    onChangeText={(x) => (setOutroDia(x), setErro(null))}
                    mascara="data"
                    placeholder="20/12/2026"
                    returnKeyType="done"
                    onSubmitEditing={fechar}
                    erro={erro?.campo === "d" ? erro.frase : undefined}
                  />
                ) : null}
              </View>
            ),
          },
          {
            id: "r",
            rotulo: "Repete",
            valor:
              REPETE_CUIDADO.find((x) => x[0] === cada)?.[1] ??
              textoDoRepete(cada),
            icone: Repeat,
            conteudo: (fechar) => (
              <PilulasEscolha<string>
                rotulo="Repete"
                opcoes={REPETE_CUIDADO.map(([v, t]) => ({
                  v: String(v),
                  titulo: t,
                }))}
                valor={String(cada)}
                aoEscolher={(v) => (setCada(+v), fechar())}
              />
            ),
          },
          !sozinho && !pet.private
            ? {
                id: "q",
                rotulo: "Quem cuida",
                valor:
                  quem === "__reveza"
                    ? "Revezando"
                    : quem === eu
                      ? "Você cuida"
                      : `${ms.find((m) => m.user_id === quem)?.display_name.split(/\s+/)[0] ?? "Alguém"} cuida`,
                icone: Users,
                conteudo: (fechar) => (
                  <PilulasEscolha<string>
                    rotulo="Quem cuida"
                    opcoes={[
                      ...ms.map((m) => ({
                        v: m.user_id,
                        titulo:
                          m.user_id === eu
                            ? "Você"
                            : m.display_name.split(/\s+/)[0]!,
                        rosto: {
                          nome: m.display_name,
                          uid: m.user_id,
                          foto: m.avatar,
                        },
                      })),
                      ...(cada ? [{ v: "__reveza", titulo: "Revezar" }] : []),
                    ]}
                    valor={quem}
                    aoEscolher={(v) => (setQuem(v), fechar())}
                  />
                ),
              }
            : null,
        ]}
      />
      <Botao titulo="Salvar o cuidado" onPress={salvar} />
    </View>
  );
}

/* ======================= marcou feito: quanto custou? ======================= */
function JanelaFeito({
  alvo,
  pet,
  aoFechar,
}: {
  alvo: { t: Tarefa; volta: () => void } | null;
  pet: Pet;
  aoFechar: () => void;
}) {
  const { cores } = useSeda();
  const aviso = useAviso();
  const { anotarGastoDoPet } = usePets();
  const [valor, setValor] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const fechar = () => (setValor(""), setErro(null), aoFechar());
  if (!alvo)
    return (
      <Janela aberta={false} titulo="" aoFechar={aoFechar} children={null} />
    );
  const nomeDoCuidadoFeito = cuidadoSemPet(alvo.t, pet);
  const proxima = proximaDoCuidado(alvo.t, hojeStr());
  const pronto = () => {
    const v = numeroDoCampo(valor);
    if (valor.trim() && (v == null || v <= 0 || v > 100000))
      return setErro("Escreva o valor, como 120 ou 59,90.");
    const voltaGasto = v ? anotarGastoDoPet(pet, nomeDoCuidadoFeito, v) : null;
    const volta = alvo.volta;
    aviso(
      v
        ? `${nomeDoCuidadoFeito}: feito, ${brl(v)} na Finanças`
        : `${nomeDoCuidadoFeito}: feito`,
      { desfazer: () => (voltaGasto?.(), volta()) },
    );
    fechar();
  };
  return (
    <Janela aberta titulo={`${nomeDoCuidadoFeito}: feito`} aoFechar={pronto}>
      <Campo
        rotulo="Quanto custou? (se quiser)"
        value={valor}
        onChangeText={(x) => (setValor(x), setErro(null))}
        mascara="decimal"
        keyboardType="decimal-pad"
        placeholder="R$ 0,00"
        returnKeyType="done"
        onSubmitEditing={pronto}
        erro={erro ?? undefined}
      />
      <CartaoVidro>
        <LinhaSeda
          icone={Wallet}
          titulo="Entra na Finanças, em Pet"
          detalhe={
            pet.private
              ? "Só seu, pago por você"
              : "Nos gastos da casa, pago por você"
          }
        />
        {proxima ? (
          <LinhaSeda
            icone={Syringe}
            titulo={`Próximo: ${curto(proxima)}${proxima.slice(0, 4) !== hojeStr().slice(0, 4) ? `/${proxima.slice(0, 4)}` : ""}`}
            detalhe="Quem cuida recebe o aviso no dia"
          />
        ) : null}
      </CartaoVidro>
      <View style={s.altoBotao}>
        <Botao titulo="Pronto" onPress={pronto} />
      </View>
      <Botao
        titulo="Ainda não fiz"
        tipo="texto"
        className="mt-2"
        onPress={() => {
          alvo.volta();
          fechar();
        }}
      />
      <Text style={[s.nota, { color: cores["texto-suave"] }]}>
        Sem o valor, fica só marcado como feito.
      </Text>
    </Janela>
  );
}

/* ======================= a ração: contar o pacote ou "comprei" ======================= */
const DURA: [number, string][] = [
  [15, "15 dias"],
  [30, "30 dias"],
  [45, "45 dias"],
  [60, "60 dias"],
  [90, "90 dias"],
];
function JanelaRacao({
  modo,
  pet,
  aoFechar,
}: {
  modo: "contar" | "comprei" | null;
  pet: Pet;
  aoFechar: () => void;
}) {
  return (
    <Janela
      aberta={!!modo}
      titulo={modo === "comprei" ? "Comprei ração" : "A ração"}
      aoFechar={aoFechar}
    >
      {modo ? (
        <FormRacao comprei={modo === "comprei"} pet={pet} aoFechar={aoFechar} />
      ) : null}
    </Janela>
  );
}
function FormRacao({
  comprei,
  pet,
  aoFechar,
}: {
  comprei: boolean;
  pet: Pet;
  aoFechar: () => void;
}) {
  const aviso = useAviso();
  const { salvarRacao, comprouRacao } = usePets();
  const hoje = hojeStr();
  const [nome, setNome] = useState(pet.food_name ?? "");
  const [dura, setDura] = useState<number>(pet.food_days ?? 30);
  const [desde, setDesde] = useState<"0" | "x">(
    pet.food_since && pet.food_since !== hoje && !comprei ? "x" : "0",
  );
  const [outroDia, setOutroDia] = useState(campoDaData(pet.food_since));
  const [preco, setPreco] = useState(
    pet.food_price ? String(pet.food_price.toFixed(2)).replace(".", ",") : "",
  );
  const [erro, setErro] = useState<{ campo: "d" | "p"; frase: string } | null>(
    null,
  );
  const salvar = () => {
    const v = numeroDoCampo(preco);
    if (preco.trim() && (v == null || v < 0 || v > 100000))
      return setErro({
        campo: "p",
        frase: "Escreva o preço, como 129 ou 129,90.",
      });
    if (comprei) {
      const volta = comprouRacao(pet, v);
      aviso(
        v ? `Ração nova contada, ${brl(v)} na Finanças` : "Ração nova contada",
        { desfazer: volta },
      );
      return aoFechar();
    }
    const d = desde === "0" ? hoje : dataDoCampo(outroDia);
    if (!d || d > hoje)
      return setErro({
        campo: "d",
        frase: "Escreva o dia em que abriu o pacote, como 01/12/2026.",
      });
    const volta = salvarRacao(pet, {
      food_name: nome.replace(/\s+/g, " ").trim().slice(0, 60) || null,
      food_days: dura,
      food_since: d,
      food_price: v ?? null,
    });
    aviso("Ração contada", { desfazer: volta });
    aoFechar();
  };
  return (
    <View>
      {comprei ? (
        <Campo
          rotulo="Quanto pagou? (se quiser)"
          value={preco}
          onChangeText={(x) => (setPreco(x), setErro(null))}
          mascara="decimal"
          keyboardType="decimal-pad"
          placeholder="R$ 0,00"
          returnKeyType="done"
          onSubmitEditing={salvar}
          erro={erro?.campo === "p" ? erro.frase : undefined}
          dica="O pacote novo começa a contar hoje."
        />
      ) : (
        <>
          <Campo
            rotulo="Qual ração (como aparece na lista)"
            value={nome}
            onChangeText={setNome}
            placeholder={`Ex.: Ração da ${pet.name} 10 kg`}
            maxLength={60}
          />
          <PilulasEscolha<string>
            rotulo="Um pacote dura"
            opcoes={DURA.map(([v, t]) => ({ v: String(v), titulo: t }))}
            valor={String(dura)}
            aoEscolher={(v) => setDura(+v)}
          />
          <PilulasProntas
            itens={[
              {
                id: "d",
                rotulo: "Aberto em",
                valor: desde === "0" ? "Aberto hoje" : outroDia || "Outro dia",
                icone: Bone,
                conteudo: (fechar) => (
                  <View>
                    <PilulasEscolha<"0" | "x">
                      rotulo="Abriu o pacote"
                      opcoes={[
                        { v: "0", titulo: "Hoje" },
                        { v: "x", titulo: "Outro dia" },
                      ]}
                      valor={desde}
                      aoEscolher={(v) => (
                        setDesde(v),
                        setErro(null),
                        v === "0" && fechar()
                      )}
                    />
                    {desde === "x" ? (
                      <Campo
                        rotulo="Dia"
                        value={outroDia}
                        onChangeText={(x) => (setOutroDia(x), setErro(null))}
                        mascara="data"
                        placeholder="01/12/2026"
                        returnKeyType="done"
                        onSubmitEditing={fechar}
                        erro={erro?.campo === "d" ? erro.frase : undefined}
                      />
                    ) : null}
                  </View>
                ),
              },
              {
                id: "p",
                rotulo: "Preço",
                valor: preco.trim() ? `R$ ${preco}` : "Preço",
                icone: Wallet,
                conteudo: (fechar) => (
                  <Campo
                    rotulo="Preço do pacote"
                    value={preco}
                    onChangeText={(x) => (setPreco(x), setErro(null))}
                    mascara="decimal"
                    keyboardType="decimal-pad"
                    placeholder="R$ 0,00"
                    returnKeyType="done"
                    onSubmitEditing={fechar}
                    erro={erro?.campo === "p" ? erro.frase : undefined}
                  />
                ),
              },
            ]}
          />
        </>
      )}
      <Botao
        titulo={comprei ? "Contar a ração nova" : "Salvar"}
        onPress={salvar}
      />
    </View>
  );
}

/* ======================= a carteirinha por foto (Plus) ======================= */
function JanelaCarteirinha({
  aberta,
  pet,
  aoFechar,
}: {
  aberta: boolean;
  pet: Pet;
  aoFechar: () => void;
}) {
  const { cores } = useSeda();
  const aviso = useAviso();
  const { eu } = useDados();
  const { criarCuidados } = usePets();
  const hoje = hojeStr();
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [lidas, setLidas] = useState<VacinaLida[] | null>(null);
  const [fora, setFora] = useState<Set<number>>(new Set());
  const fechar = () => (
    setLidas(null),
    setErro(null),
    setFora(new Set()),
    aoFechar()
  );
  const ler = async (camera: boolean) => {
    setErro(null);
    setLendo(true);
    const r = await lerCarteirinha(camera, pet.kind);
    setLendo(false);
    if (!r) return;
    if (!r.ok) return setErro(r.erro);
    setLidas(r.vacinas);
  };
  const criar = () => {
    if (!lidas) return;
    const escolhidas = lidas.filter((_, i) => !fora.has(i));
    const c = criarCuidados(
      pet,
      escolhidas.map((v) => {
        const c = cuidadoDaCarteirinha(v.nome);
        return {
          k: c.k,
          titulo: c.titulo,
          dia: lembreteDaVacina(v, hoje, c.cada),
          cada: c.cada,
          quem: pet.private ? null : eu,
          revezar: [],
        };
      }),
    );
    aviso(`${c.n} ${c.n === 1 ? "lembrete criado" : "lembretes criados"}`, {
      desfazer: c.desfazer,
    });
    fechar();
  };
  return (
    <Janela aberta={aberta} titulo="Foto da carteirinha" aoFechar={fechar}>
      {!lidas ? (
        <View>
          <Text
            style={[s.frase, { color: cores["texto-suave"] }]}
          >{`Tire foto da página das vacinas de ${pet.name}, com boa luz. A Mya lê as vacinas e as datas, e você confere antes de criar os lembretes.`}</Text>
          {erro ? (
            <Text style={[s.frase, { color: cores.erro }]}>{erro}</Text>
          ) : null}
          <View style={s.altoBotao}>
            {Platform.OS !== "web" ? (
              <Botao
                titulo={lendo ? "A Mya está lendo…" : "Tirar foto"}
                icone={Camera}
                enviando={lendo}
                onPress={() => ler(true)}
              />
            ) : null}
            <Botao
              titulo={
                Platform.OS === "web"
                  ? lendo
                    ? "A Mya está lendo…"
                    : "Escolher a foto"
                  : "Escolher da galeria"
              }
              tipo={Platform.OS === "web" ? "principal" : "texto"}
              enviando={Platform.OS === "web" && lendo}
              className="mt-2"
              onPress={() => ler(false)}
            />
          </View>
        </View>
      ) : (
        <View>
          <Text style={[s.frase, { color: cores["texto-suave"] }]}>
            Toque para tirar o que não quer lembrar. Vacina vira lembrete de
            todo ano; vermífugo, a cada 3 meses; antipulgas, todo mês.
          </Text>
          <CartaoVidro>
            {lidas.map((v, i) => {
              const c = cuidadoDaCarteirinha(v.nome),
                dia = lembreteDaVacina(v, hoje, c.cada);
              return (
                <View key={`${v.nome}${i}`}>
                  {i ? <DivisorSeda /> : null}
                  <LinhaAgenda
                    semana={siglaDaData(dia, hoje)}
                    dia={String(+dia.slice(8, 10))}
                    categoria="cat-saude"
                    nome={c.titulo}
                    detalhe={[
                      v.ultima
                        ? `última: ${curto(v.ultima)}/${v.ultima.slice(0, 4)}`
                        : "sem a data da última",
                      dia === hoje ? "atrasada" : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    feito={!fora.has(i)}
                    aoMarcar={() =>
                      setFora((x) =>
                        x.has(i)
                          ? new Set([...x].filter((y) => y !== i))
                          : new Set([...x, i]),
                      )
                    }
                  />
                </View>
              );
            })}
          </CartaoVidro>
          <View style={s.altoBotao}>
            <Botao
              titulo={`Criar ${lidas.length - fora.size} ${lidas.length - fora.size === 1 ? "lembrete" : "lembretes"}`}
              disabled={lidas.length === fora.size}
              onPress={criar}
            />
          </View>
          <Botao
            titulo="Ler outra foto"
            tipo="texto"
            className="mt-2"
            onPress={() => setLidas(null)}
          />
        </View>
      )}
    </Janela>
  );
}

const s = StyleSheet.create({
  pilha: { gap: ESPACO_SEDA[5] },
  cabeca: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO_SEDA[3],
    minHeight: ESPACO_SEDA.toque,
  },
  rosto: { alignItems: "center", justifyContent: "center", borderWidth: 1 },
  texto: { flex: 1, justifyContent: "center" },
  nomePet: { fontSize: tam(20), lineHeight: tam(26), fontFamily: FONTE.media },
  rotulo: { fontSize: tam(14), fontFamily: FONTE.regular },
  linhaBase: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: ESPACO_SEDA[2],
    marginTop: ESPACO_SEDA[4],
  },
  grande: {
    fontSize: tam(32),
    lineHeight: tam(38),
    fontFamily: FONTE.media,
    letterSpacing: -0.6,
  },
  medio: { fontSize: tam(24), lineHeight: tam(30), fontFamily: FONTE.media },
  frase: {
    fontSize: tam(15),
    lineHeight: tam(21),
    fontFamily: FONTE.regular,
    marginTop: ESPACO_SEDA[2],
  },
  altoBotao: { marginTop: ESPACO_SEDA[4] },
  segmentos: { flexDirection: "row", gap: 4, marginTop: ESPACO_SEDA[3] },
  segmento: { flex: 1, height: 6, borderRadius: 3 },
  mya: {
    flexDirection: "row",
    alignItems: "center",
    gap: ESPACO_SEDA[3],
    minHeight: ESPACO_SEDA.toque,
    paddingHorizontal: ESPACO_SEDA[4],
    paddingVertical: ESPACO_SEDA[3],
    borderRadius: RAIO_SEDA.campo,
  },
  myaTexto: {
    flex: 1,
    fontSize: tam(15),
    lineHeight: tam(20),
    fontFamily: FONTE.regular,
  },
  mini: { fontSize: tam(12), letterSpacing: tam(1.2), fontFamily: FONTE.semi },
  nome: { fontSize: tam(16), fontFamily: FONTE.media },
  detalhe: {
    fontSize: tam(14),
    lineHeight: tam(19),
    fontFamily: FONTE.regular,
  },
  nota: {
    fontSize: tam(14),
    lineHeight: tam(19),
    fontFamily: FONTE.regular,
    marginTop: ESPACO_SEDA[2],
  },
  linhaEntre: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: ESPACO_SEDA[3],
    marginTop: ESPACO_SEDA[2],
  },
  barra: { marginTop: ESPACO_SEDA[3] },
  parte: { marginTop: ESPACO_SEDA[3], gap: ESPACO_SEDA[1] },
  duplo: { flexDirection: "row", gap: ESPACO_SEDA[3] },
  metade: { flex: 1 },
  bloco: { marginBottom: ESPACO_SEDA[4] },
  fichaAcao: {
    minHeight: ESPACO_SEDA.toque,
    justifyContent: "center",
    paddingHorizontal: ESPACO_SEDA[4],
    borderRadius: RAIO_SEDA.pilula,
    borderWidth: 1,
  },
});
