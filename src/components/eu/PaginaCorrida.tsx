/* A corrida na página do hábito (Strava, Nike Run Club): Corridas, cada uma com km, tempo e ritmo (abre a página dela), e a Evolução,
   com os km da semana e do mês e a maior corrida (livres) e o ritmo do mês e os recordes de 5 e 10 km (do Plus). */
import { View } from "react-native";
import { useRouter } from "expo-router";
import { Footprints, Trophy } from "lucide-react-native";

import { Bloco, Blocos, Grupo, Linha, Vazio } from "@/components/ui";
import { inicio, num, type Ctx, type Habito } from "@/dados/regras/habitos";
import {
  corridas,
  km,
  ritmo,
  ritmoDoMes,
  ritmoSeg,
  segParaRitmo,
  semanaDeCorrida,
  tempoComoSeDigita,
} from "@/dados/regras/habitos/corrida";
import { curto } from "@/lib/datas";
import { LinhaPlus } from "./Plus";

const DIA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const diaDaCorrida = (d: string) =>
  `${DIA[new Date(d + "T12:00:00").getDay()]}, ${curto(d)}`;
export const detalheDaCorrida = (e: { amount: number; note: string | null }) =>
  num(e.note) > 0
    ? `${tempoComoSeDigita(num(e.note))} · ${ritmo(num(e.note), num(e.amount)).replace(" por km", "/km")}`
    : "sem tempo";

/* o melhor ritmo entre as corridas de pelo menos d km (o recorde de 5 e de 10 km) */
export function recordeDeDistancia(g: Habito, c: Ctx, d: number) {
  const L = corridas(g, c).filter((e) => num(e.amount) >= d && num(e.note) > 0);
  if (!L.length) return null;
  const b = L.reduce((a, e) =>
    ritmoSeg(num(e.note), num(e.amount)) < ritmoSeg(num(a.note), num(a.amount))
      ? e
      : a,
  );
  return { dia: b.on_day, seg: ritmoSeg(num(b.note), num(b.amount)) };
}

export function Corridas({
  g,
  c,
  desde,
}: {
  g: Habito;
  c: Ctx;
  desde: string | null;
}) {
  const router = useRouter();
  const T = corridas(g, c).sort((a, b) => b.on_day.localeCompare(a.on_day));
  const L = desde ? T.filter((e) => e.on_day >= desde) : T;
  if (!T.length)
    return (
      <Vazio
        icone={Footprints}
        titulo="Nenhuma corrida ainda"
        texto="Anote a distância e o tempo em Registrar: cada corrida aparece aqui, com o ritmo."
      />
    );
  return (
    <View>
      <Grupo rotulo={desde ? "Últimos 3 meses" : "Corridas"}>
        {L.map((e) => (
          <Linha
            key={e.id}
            titulo={diaDaCorrida(e.on_day)}
            detalhe={detalheDaCorrida(e)}
            valor={km(num(e.amount))}
            aoTocar={() =>
              router.navigate({
                pathname: "/habito/[id]/corrida/[dia]",
                params: { id: g.id, dia: e.on_day },
              })
            }
          />
        ))}
      </Grupo>
      {T.length > L.length ? (
        <LinhaPlus
          titulo={`Mais ${T.length - L.length} corridas antigas com o Plus`}
          motivo="O histórico antes de 3 meses é do Homya Plus."
        />
      ) : null}
    </View>
  );
}

export function EvolucaoCorrida({
  g,
  c,
  plus,
}: {
  g: Habito;
  c: Ctx;
  plus: boolean;
}) {
  const sem = semanaDeCorrida(g, c, inicio("week", c.hoje)),
    mes = corridas(g, c).filter((e) => e.on_day >= inicio("month", c.hoje)),
    maior = corridas(g, c).reduce<{ amount: number; on_day: string } | null>(
      (a, e) => (!a || num(e.amount) > num(a.amount) ? e : a),
      null,
    );
  const R = ritmoDoMes(g, c),
    r5 = recordeDeDistancia(g, c, 5),
    r10 = recordeDeDistancia(g, c, 10);
  return (
    <View>
      <View className="mb-6">
        <Blocos>
          <Bloco
            className="w-[48.5%]"
            rotulo="Na semana"
            valor={km(sem.km)}
            detalhe={`${sem.dias} ${sem.dias === 1 ? "corrida" : "corridas"}`}
          />
          <Bloco
            className="w-[48.5%]"
            rotulo="No mês"
            valor={km(mes.reduce((t, e) => t + num(e.amount), 0))}
            detalhe={`${mes.length} ${mes.length === 1 ? "corrida" : "corridas"}`}
          />
          <Bloco
            className="w-full"
            rotulo="Maior corrida"
            valor={maior ? km(num(maior.amount)) : "—"}
            detalhe={maior ? curto(maior.on_day) : "nenhuma ainda"}
            quente
          />
        </Blocos>
      </View>
      {plus ? (
        <LinhaPlus
          titulo="Ritmo do mês e recordes de 5 e 10 km com o Plus"
          motivo="O ritmo, a comparação com o mês passado e os recordes são do Homya Plus."
        />
      ) : (
        <Grupo
          rotulo="Ritmo e recordes"
          nota="O ritmo conta só as corridas com o tempo anotado."
        >
          <Linha
            titulo="Ritmo nos últimos 30 dias"
            valor={R.p1 ? `${segParaRitmo(R.p1)}/km` : "—"}
            detalhe={
              R.p1 && R.p0
                ? R.p1 < R.p0
                  ? `${segParaRitmo(R.p0 - R.p1)} mais rápido que antes`
                  : R.p1 > R.p0
                    ? `${segParaRitmo(R.p1 - R.p0)} mais lento que antes`
                    : "igual aos 30 dias antes"
                : undefined
            }
          />
          <Linha
            icone={Trophy}
            titulo="Melhor ritmo em 5 km ou mais"
            valor={r5 ? `${segParaRitmo(r5.seg)}/km` : "—"}
            detalhe={r5 ? curto(r5.dia) : undefined}
          />
          {r10 ? (
            <Linha
              icone={Trophy}
              titulo="Melhor ritmo em 10 km ou mais"
              valor={r10 ? `${segParaRitmo(r10.seg)}/km` : "—"}
              detalhe={r10 ? curto(r10.dia) : undefined}
            />
          ) : null}
        </Grupo>
      )}
    </View>
  );
}
