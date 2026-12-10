/* O lote 2 das análises (Gus, 10/12/2026, DEC-M-065): os detalhes que o app passou a guardar viram descobertas, sem IA.
   - Água: a hora de cada copo (info.h, minuto do dia, v208) mostra quando a água se concentra no dia.
   - Sono: como acordou (info.a: 1 cansado, 2 normal, 3 descansado) contra o horário de deitar e as horas dormidas.
   - Treino: o esforço de cada exercício (info.e: 1 leve a 4 no limite) e o tempo do treino (info.i, a hora da 1ª série, até o último
     exercício salvo no dia).
   - Hábito comum: a hora em que foi marcado (created_at, só quando marcado no próprio dia).
   Cada uma só aparece com registros suficientes e uma diferença que se nota; nada é inventado. */
import { somarDias, ymd } from '@/lib/datas';
import { num, type Ctx, type Entrada, type Habito } from './base';
import { atraso, noite } from './sono';

export type DescobertaDetalhe = { id: string; titulo: string; detalhe: string; tom: 'bom' | 'atencao' | 'info'; peso: number; ideia?: string };

const meus = (g: Habito, c: Ctx, dias: number) => {
  const de = somarDias(c.hoje, -dias);
  return c.entradas.filter(e => e.goal_id === g.id && e.user_id === c.eu && e.on_day >= de && e.on_day <= c.hoje);
};
const pc = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const hhmm = (m: number) => `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, '0')}`;
const minDe = (t?: string) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
  return m ? +m[1] * 60 + +m[2] : null;
};
/* o minuto do dia em que o registro entrou, só quando entrou no próprio dia (marcar ontem não diz a hora de ontem) */
export const minutoDoRegistro = (e: Entrada) => {
  const d = new Date(e.created_at);
  return isNaN(d.getTime()) || ymd(d) !== e.on_day ? null : d.getHours() * 60 + d.getMinutes();
};
export const PERIODOS = [
  ['manha', 'de manhã', 'antes do meio-dia'],
  ['tarde', 'à tarde', 'entre o meio-dia e as 18h'],
  ['noite', 'à noite', 'depois das 18h'],
] as const;
export const periodoDe = (m: number) => (m < 720 ? 0 : m < 1080 ? 1 : 2);

/* ---------- água: quando a água se concentra ---------- */
export const MIN_COPOS = 30;
function agua(g: Habito, c: Ctx): DescobertaDetalhe | null {
  const es = meus(g, c, 28);
  const horas = es.flatMap(e => (Array.isArray(e.info?.h) ? (e.info!.h as number[]) : []));
  if (horas.length < MIN_COPOS) return null;
  const n = [0, 0, 0];
  horas.forEach(m => n[periodoDe(m)]++);
  const noite = pc(n[2], horas.length),
    manha = pc(n[0], horas.length);
  const primeiros = es.map(e => (Array.isArray(e.info?.h) && e.info!.h.length ? Math.min(...(e.info!.h as number[])) : null)).filter((x): x is number => x !== null);
  const primeiro = primeiros.length ? primeiros.reduce((s, x) => s + x, 0) / primeiros.length : 0;
  const det = `${horas.length} copos com hora nas últimas 4 semanas: ${manha}% de manhã, ${pc(n[1], horas.length)}% à tarde e ${noite}% à noite`;
  if (noite >= 45)
    return {
      id: 'agua-noite',
      titulo: `${noite >= 50 ? 'Mais da metade' : 'Quase metade'} da água fica para a noite`,
      detalhe: det,
      tom: 'atencao',
      peso: noite,
      ideia: 'Um copo ao acordar e outro no almoço tiram o peso da noite e ajudam a dormir sem levantar.',
    };
  if (primeiro >= 600)
    return {
      id: 'agua-tarde',
      titulo: `O seu primeiro copo sai só às ${hhmm(primeiro)}`,
      detalhe: `em média, nos ${primeiros.length} dias com hora. ${det}`,
      tom: 'atencao',
      peso: 40,
      ideia: 'Deixe um copo do lado da cama e beba ao acordar: o dia começa com 1 copo a mais.',
    };
  if (manha >= 40) return { id: 'agua-manha', titulo: 'Você começa o dia bebendo água', detalhe: det, tom: 'bom', peso: 20 };
  return null;
}

/* ---------- sono: como acordou ---------- */
export const MIN_NOITES = 8;
function sono(g: Habito, c: Ctx): DescobertaDetalhe | null {
  const ns = meus(g, c, 56)
    .filter(e => [1, 2, 3].includes(num(e.info?.a)))
    .map(e => ({ ...noite(e), a: num(e.info!.a) }));
  if (ns.length < MIN_NOITES) return null;
  const taxa = (l: typeof ns) => pc(l.filter(x => x.a === 3).length, l.length);
  /* 1. deitar no horário contra deitar tarde */
  const comHora = ns.filter(x => x.bed);
  const cedo = comHora.filter(x => atraso(g, x.bed!) <= 30),
    tarde = comHora.filter(x => atraso(g, x.bed!) > 30);
  if (cedo.length >= 3 && tarde.length >= 3) {
    const a = taxa(cedo),
      b = taxa(tarde);
    if (a - b >= 25)
      return {
        id: 'acordou-horario',
        titulo: 'Deitar no horário faz você acordar melhor',
        detalhe: `acordou descansado em ${a}% das noites em que deitou no horário, contra ${b}% quando deitou mais tarde`,
        tom: 'bom',
        peso: a - b + 20,
        ideia: 'Um lembrete 30 min antes do horário de deitar, para começar a desligar.',
      };
  }
  /* 2. as horas dormidas: 7h ou mais contra menos */
  const muito = ns.filter(x => x.h >= 7),
    pouco = ns.filter(x => x.h > 0 && x.h < 7);
  if (muito.length >= 3 && pouco.length >= 3) {
    const a = taxa(muito),
      b = taxa(pouco);
    if (a - b >= 25)
      return {
        id: 'acordou-horas',
        titulo: 'Com 7h ou mais, você acorda bem mais descansado',
        detalhe: `descansado em ${a}% das noites de 7h ou mais, contra ${b}% nas mais curtas`,
        tom: 'bom',
        peso: a - b + 15,
        ideia: 'Nas noites antes de dia puxado, deite 30 min mais cedo para chegar nas 7h.',
      };
  }
  /* 3. acordando cansado na maior parte das noites */
  const cansado = ns.filter(x => x.a === 1).length;
  if (pc(cansado, ns.length) >= 50)
    return {
      id: 'acordou-cansado',
      titulo: 'Você tem acordado cansado',
      detalhe: `em ${cansado} das ${ns.length} noites que anotou nas últimas 8 semanas`,
      tom: 'atencao',
      peso: pc(cansado, ns.length),
      ideia: 'Tente o mesmo horário de deitar por 7 noites seguidas, até no fim de semana.',
    };
  return null;
}

/* ---------- treino: esforço e tempo ---------- */
export const MIN_ESFORCOS = 6;
function treino(g: Habito, c: Ctx): DescobertaDetalhe[] {
  const out: DescobertaDetalhe[] = [];
  const ex = meus(g, c, 28).filter(e => Array.isArray(e.info?.s));
  const comE = ex.filter(e => [1, 2, 3, 4].includes(num(e.info?.e)));
  if (comE.length >= MIN_ESFORCOS) {
    const limite = comE.filter(e => num(e.info!.e) === 4).length,
      leve = comE.filter(e => num(e.info!.e) === 1).length;
    if (pc(limite, comE.length) >= 50)
      out.push({
        id: 'esforco-limite',
        titulo: 'Você tem ido no limite quase sempre',
        detalhe: `${limite} de ${comE.length} exercícios nas últimas 4 semanas foram no limite`,
        tom: 'atencao',
        peso: pc(limite, comE.length),
        ideia: 'Uma semana mais leve (menos carga ou uma série a menos) ajuda o corpo a recuperar e a subir depois.',
      });
    else if (pc(leve, comE.length) >= 50)
      out.push({
        id: 'esforco-leve',
        titulo: 'Está sobrando fôlego',
        detalhe: `${leve} de ${comE.length} exercícios nas últimas 4 semanas pareceram leves`,
        tom: 'info',
        peso: 30,
        ideia: 'Suba um pouco a carga no exercício que pareceu mais leve.',
      });
  }
  /* o tempo do treino: da 1ª série marcada até o último exercício salvo no dia (de 10 min a 4 h) */
  const porDia = new Map<string, { ini: number; fim: number }>();
  for (const e of ex) {
    const i = minDe(e.info?.i as string | undefined),
      f = minutoDoRegistro(e);
    const d = porDia.get(e.on_day) ?? { ini: Infinity, fim: -Infinity };
    porDia.set(e.on_day, { ini: i === null ? d.ini : Math.min(d.ini, i), fim: f === null ? d.fim : Math.max(d.fim, f) });
  }
  const tempos = [...porDia.values()].map(d => d.fim - d.ini).filter(m => Number.isFinite(m) && m >= 10 && m <= 240);
  if (tempos.length >= 3) {
    const m = Math.round(tempos.reduce((s, x) => s + x, 0) / tempos.length);
    out.push({
      id: 'treino-tempo',
      titulo: `Seus treinos duram ${m} min em média`,
      detalhe: `nos ${tempos.length} últimos treinos com hora, de ${Math.min(...tempos)} a ${Math.max(...tempos)} min`,
      tom: 'info',
      peso: 12,
    });
  }
  return out;
}

/* ---------- hábito comum: a hora em que acontece ---------- */
export const MIN_MARCADOS = 6;
function habito(g: Habito, c: Ctx): DescobertaDetalhe | null {
  const ms = meus(g, c, 56)
    .map(minutoDoRegistro)
    .filter((m): m is number => m !== null);
  if (ms.length < MIN_MARCADOS) return null;
  const n = [0, 0, 0];
  ms.forEach(m => n[periodoDe(m)]++);
  const top = n.indexOf(Math.max(...n));
  if (pc(n[top], ms.length) < 60) return null;
  return {
    id: 'habito-hora',
    titulo: `Costuma acontecer ${PERIODOS[top][1]}`,
    detalhe: `${n[top]} das ${ms.length} vezes que você marcou no próprio dia foram ${PERIODOS[top][2]}`,
    tom: 'info',
    peso: 18,
    ideia: `Deixe o lembrete ${PERIODOS[top][1]}, que é quando você mais faz.`,
  };
}

export function descobertasDosDetalhes(g: Habito, c: Ctx): DescobertaDetalhe[] {
  const um = (x: DescobertaDetalhe | null) => (x ? [x] : []);
  if (g.kind === 'water') return um(agua(g, c));
  if (g.kind === 'sleep') return um(sono(g, c));
  if (g.kind === 'gym') return treino(g, c);
  if (g.kind === 'habit') return um(habito(g, c));
  return [];
}
