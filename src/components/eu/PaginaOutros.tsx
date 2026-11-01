/* As seções próprias dos outros prontos na página do hábito:
   - Humor (Daylio): o Diário, dia a dia com o que pesou; na Evolução, a média e os dias da semana (livres) e o que mais pesa (Plus).
   - Água (WaterMinder): a média e os dias no alvo da semana (livres); a média do mês e o melhor dia (Plus).
   - Parar de (QuitNow): os dias sem e as recaídas da semana (livres); o recorde e as recaídas do mês (Plus).
   - Ciclo (Clue, Flo): os Ciclos, cada um com a duração, a menstruação e os sintomas (o mês atual no Grátis); na Evolução, a
     próxima menstruação e o dia de agora (livres) e as médias e os sintomas mais comuns (Plus). */
import { View } from 'react-native';
import { CalendarDays, Smile } from 'lucide-react-native';

import { Bloco, Blocos, Grupo, Linha, Vazio } from '@/components/ui';
import { fmt, inicio, num, proximo, type Ctx, type Habito } from '@/dados/regras/habitos';
import { aguaDoDia, ml } from '@/dados/regras/habitos/agua';
import { historicoCiclo, infoCiclo, nomeDoSintoma } from '@/dados/regras/habitos/ciclo';
import { HUMORES, leituraHumor, oQuePesa, pesouEm } from '@/dados/regras/habitos/humor';
import { diasSem, recaidas, recorde } from '@/dados/regras/habitos/parar';
import { FRASE_HISTORICO } from '@/dados/regras/planos';
import { curto, diasEntre, somarDias } from '@/lib/datas';
import { diaCurto } from './PaginaCorrida';
import { LinhaPlus, PreviaPlus } from './Plus';

const meus = (g: Habito, c: Ctx) => c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu);
const daSemana = (g: Habito, c: Ctx) => {
  const s0 = inicio('week', c.hoje),
    s1 = proximo('week', s0);
  return meus(g, c).filter(e => e.on_day >= s0 && e.on_day < s1);
};
const nomeDoHumor = (v: number) => HUMORES.find(h => h[0] === Math.round(v))?.[2] ?? '—';
const dias = (n: number) => `${fmt(n)} ${n === 1 ? 'dia' : 'dias'}`;

/* Humor */
export function DiarioDeHumor({ g, c, desde }: { g: Habito; c: Ctx; desde: string | null }) {
  const T = meus(g, c).sort((a, b) => b.on_day.localeCompare(a.on_day)),
    L = desde ? T.filter(e => e.on_day >= desde) : T;
  if (!T.length) return <Vazio icone={Smile} titulo="Nenhum dia anotado" texto="Em Hoje, toque em como foi o seu dia: cada dia entra aqui, com o que pesou." />;
  return (
    <View>
      {L.length ? (
        <Grupo rotulo={desde ? 'Este mês' : 'Diário'}>
          {L.map(e => (
            <Linha key={e.id} titulo={diaCurto(e.on_day)} detalhe={pesouEm(e.note).join(', ') || undefined} valor={nomeDoHumor(num(e.amount))} />
          ))}
        </Grupo>
      ) : null}
      {T.length > L.length ? <LinhaPlus titulo={`Mais ${T.length - L.length} dias antigos com o Plus`} motivo={FRASE_HISTORICO} /> : null}
    </View>
  );
}
export function EvolucaoHumor({ g, c }: { g: Habito; c: Ctx }) {
  const S = daSemana(g, c),
    m = S.length ? S.reduce((a, e) => a + num(e.amount), 0) / S.length : 0,
    P = oQuePesa(g, c);
  return (
    <View>
      <View className="mb-6">
        <Blocos>
          <Bloco className="w-[48.25%]" rotulo="Na semana" valor={S.length ? nomeDoHumor(m) : '—'} detalhe={S.length ? `média ${fmt(Math.round(m * 10) / 10)} de 5` : 'nada anotado'} />
          <Bloco className="w-[48.25%]" rotulo="Dias anotados" valor={String(S.length)} detalhe="nesta semana" quente />
        </Blocos>
      </View>
      {P.length ? (<PreviaPlus titulo="O que mais pesa no seu humor" motivo="O que mais pesa no seu humor é do Homya Plus.">
        <Grupo rotulo="O que mais pesou" nota={leituraHumor(g, c)}>
          {P.map(x => (
            <Linha key={x.k} titulo={x.k} detalhe={`${dias(x.n)} nos últimos 30`} valor={`humor ${fmt(Math.round(x.m * 10) / 10)}`} />
          ))}
        </Grupo>
      </PreviaPlus>) : null}
    </View>
  );
}

/* Água */
export function EvolucaoAgua({ g, c }: { g: Habito; c: Ctx }) {
  const T = num(g.target),
    s0 = inicio('week', c.hoje),
    D = Array.from({ length: Math.min(7, diasEntre(s0, c.hoje) + 1) }, (_, i) => aguaDoDia(g, c, somarDias(s0, i))),
    U = Array.from({ length: 30 }, (_, i) => ({ dia: somarDias(c.hoje, -i), v: aguaDoDia(g, c, somarDias(c.hoje, -i)) })).filter(x => x.v > 0),
    melhor = U.reduce<{ dia: string; v: number } | null>((a, x) => (!a || x.v > a.v ? x : a), null);
  return (
    <View>
      <View className="mb-6">
        <Blocos>
          <Bloco className="w-[48.25%]" rotulo="Média da semana" valor={ml(D.reduce((a, x) => a + x, 0) / D.length)} detalhe={`alvo: ${ml(T)}`} />
          <Bloco className="w-[48.25%]" rotulo="No alvo" valor={`${D.filter(x => T && x >= T).length} de ${D.length}`} detalhe="dias da semana" quente />
        </Blocos>
      </View>
      {U.length ? (<PreviaPlus titulo="A média e o melhor dia dos últimos 30" motivo="As análises da água são do Homya Plus.">
        <Grupo rotulo="Últimos 30 dias">
          <Linha titulo="Média por dia" valor={ml(U.reduce((a, x) => a + x.v, 0) / U.length)} detalhe={`em ${dias(U.length)} com registro`} />
          {melhor ? <Linha titulo="Melhor dia" valor={ml(melhor.v)} detalhe={curto(melhor.dia)} /> : null}
        </Grupo>
      </PreviaPlus>) : null}
    </View>
  );
}

/* Parar de… */
export function EvolucaoParar({ g, c }: { g: Habito; c: Ctx }) {
  const R = recaidas(g, c),
    s0 = inicio('week', c.hoje),
    m0 = inicio('month', c.hoje);
  return (
    <View>
      <View className="mb-6">
        <Blocos>
          <Bloco className="w-[48.25%]" rotulo="Dias sem" valor={fmt(diasSem(g, c))} detalhe="desde a última vez" quente />
          <Bloco className="w-[48.25%]" rotulo="Na semana" valor={String(R.filter(e => e.on_day >= s0).length)} detalhe="recaídas" />
        </Blocos>
      </View>
      <PreviaPlus titulo="O recorde e as recaídas do mês" motivo="As análises do hábito são do Homya Plus.">
        <Grupo rotulo="Seu histórico">
          <Linha titulo="Maior sequência sem" valor={dias(recorde(g, c))} />
          <Linha titulo="Recaídas no mês" valor={String(R.filter(e => e.on_day >= m0).length)} />
        </Grupo>
      </PreviaPlus>
    </View>
  );
}

/* Ciclo */
export function Ciclos({ g, c, desde }: { g: Habito; c: Ctx; desde: string | null }) {
  const H = historicoCiclo(g, c),
    L = desde ? H.filter(x => x.s >= desde || !x.len) : H;
  if (!H.length) return <Vazio icone={CalendarDays} titulo="Nenhum ciclo ainda" texto="Em Hoje, marque o primeiro dia da menstruação: cada ciclo entra aqui, com a duração." />;
  return (
    <View>
      <Grupo rotulo={desde ? 'Este mês' : 'Ciclos'} nota="A previsão é uma estimativa e não é método para evitar gravidez.">
        {L.map(x => (
          <Linha
            key={x.s}
            titulo={`Começou em ${curto(x.s)}`}
            detalhe={[x.run ? `menstruação de ${dias(x.run)}` : '', x.sym.map(nomeDoSintoma).join(', ')].filter(Boolean).join(' · ') || undefined}
            valor={x.len ? dias(x.len) : 'agora'}
          />
        ))}
      </Grupo>
      {H.length > L.length ? <LinhaPlus titulo={`Mais ${H.length - L.length} ciclos antigos com o Plus`} motivo={FRASE_HISTORICO} /> : null}
    </View>
  );
}
export function EvolucaoCiclo({ g, c }: { g: Habito; c: Ctx }) {
  const I = infoCiclo(g, c),
    H = historicoCiclo(g, c, I),
    sy: Record<string, number> = {};
  H.forEach(x => x.sym.forEach(k => (sy[k] = (sy[k] || 0) + 1)));
  const top = Object.entries(sy)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(x => nomeDoSintoma(x[0]));
  return (
    <View>
      <View className="mb-6">
        <Blocos>
          <Bloco className="w-[48.25%]" rotulo="Hoje" valor={I.day ? `Dia ${I.day}` : '—'} detalhe={I.phase || 'do ciclo'} />
          <Bloco className="w-[48.25%]" rotulo="Próxima" valor={I.next ? curto(I.next) : '—'} detalhe={I.next ? `em ${dias(Math.max(0, diasEntre(c.hoje, I.next)))}` : 'anote um ciclo'} quente />
        </Blocos>
      </View>
      {H.length > 1 ? (<PreviaPlus titulo="As médias dos seus ciclos e os sintomas mais comuns" motivo="As análises do ciclo são do Homya Plus.">
        <Grupo rotulo="Seus ciclos" nota={I.irregular ? 'Seus ciclos variam bastante: a previsão fica menos certa.' : undefined}>
          <Linha titulo="Ciclo em média" valor={dias(I.len)} />
          <Linha titulo="Menstruação em média" valor={dias(I.dur)} />
          {top.length ? <Linha titulo="Sintomas mais comuns" detalhe={top.join(', ')} /> : null}
        </Grupo>
      </PreviaPlus>) : null}
    </View>
  );
}
