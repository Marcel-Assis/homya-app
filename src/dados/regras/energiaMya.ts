/* A energia da Mya (Gus aprovou em 13/12/2026, prints em project-files/energia-mya; DEC-M-172 a 174). As regras sem tela, testadas em
   __tests__/energiaMya.test.ts:
   - o que você faz no dia dá energia à SUA Mya (cada pessoa tem a sua; ninguém vê a do outro, sem ranking): o que você marcou do Seu dia
     (tarefa, conta, etapa, refeição) e o que fez fora dele (hábito anotado, compra registrada, conta paga antes de vencer);
   - a meta do dia é o que estava marcado para hoje, de 1 a META_MAXIMA (Gus 15:20Z: "e se tiver mais coisas?"). Dia sem nada marcado
     enche com 1 coisa qualquer; dia lotado não fica impossível;
   - a cara dela é a parte da meta já feita: Sonolenta (nada), Acordou (até a metade), Animada (mais da metade), Radiante (meta feita).
     De noite ela dorme. Nunca fica triste, nunca morre, nunca dá bronca (a rotina da pessoa vem antes);
   - sem sequência: os dias cheios não precisam ser seguidos e perder um dia não zera nada. A cada DIAS_POR_PREMIO dias cheios ela ganha
     uma parte nova (PREMIOS_MYA). A parte do Plus fica guardada, com a prévia real. Os pontos da Liga seguem fora de vista. */
import { somarDias } from '@/lib/datas';
import type { Entrada, Habito } from './habitos/base';
import type { Compra } from './compras';
import type { Pagamento } from './hoje';

export type HumorMya = 'sonolenta' | 'acordou' | 'animada' | 'radiante' | 'dormindo';
export const META_MAXIMA = 5;
/* das 23h às 5h ela dorme (o que se faz de madrugada ainda conta para o dia) */
export const HORA_DE_DORMIR = 23;
export const HORA_DE_ACORDAR = 5;
export const DIAS_POR_PREMIO = 5;

export const NOME_DO_HUMOR: Record<HumorMya, string> = {
  sonolenta: 'Sonolenta',
  acordou: 'Acordou',
  animada: 'Animada',
  radiante: 'Radiante',
  dormindo: 'Dormindo',
};

export const metaDoDia = (marcadasHoje: number) => Math.min(META_MAXIMA, Math.max(1, Math.round(marcadasHoje) || 0));

/* a cara pela parte da meta já feita (sem a noite) */
export function humorDoDia(feitas: number, meta: number): Exclude<HumorMya, 'dormindo'> {
  const m = Math.max(1, meta);
  if (feitas <= 0) return 'sonolenta';
  if (feitas >= m) return 'radiante';
  return feitas * 2 <= m ? 'acordou' : 'animada';
}
/* a cara agora: de madrugada ela dorme */
export function humorAgora(feitas: number, meta: number, hora: number): HumorMya {
  if (hora >= HORA_DE_DORMIR || hora < HORA_DE_ACORDAR) return 'dormindo';
  return humorDoDia(feitas, meta);
}
export const diaCheio = (feitas: number, meta: number) => meta > 0 && feitas >= meta;

/* o que você fez fora do Seu dia e conta energia: os hábitos que anotou hoje (um por hábito; a dieta e os projetos já contam no Seu
   dia pelas refeições e etapas), as compras que registrou e as contas que pagou hoje antes de vencerem (as que vencem hoje já estão
   no Seu dia). `pagasDoDia`: quantas pagas hoje o Seu dia já contou */
export function feitasForaDoDia(o: {
  eu: string;
  hoje: string;
  habitos: Pick<Habito, 'id' | 'kind'>[];
  entradas: Pick<Entrada, 'goal_id' | 'user_id' | 'on_day'>[];
  idas: Pick<Compra, 'created_by' | 'purchased_on'>[];
  pagamentos: Pick<Pagamento, 'paid' | 'paid_by' | 'paid_on'>[];
  pagasDoDia: number;
}): number {
  const ficaNoDia = new Set(o.habitos.filter(g => g.kind === 'diet' || g.kind === 'steps').map(g => g.id));
  const habitos = new Set(o.entradas.filter(e => e.user_id === o.eu && e.on_day === o.hoje && !ficaNoDia.has(e.goal_id)).map(e => e.goal_id)).size;
  const compras = o.idas.filter(c => c.created_by === o.eu && String(c.purchased_on).slice(0, 10) === o.hoje).length;
  const pagas = o.pagamentos.filter(p => p.paid !== false && p.paid_by === o.eu && String(p.paid_on ?? '').slice(0, 10) === o.hoje).length;
  return habitos + compras + Math.max(0, pagas - o.pagasDoDia);
}

/* O estado da Mya explicado (Gus 21/12/2026: "detalhar melhor o estado da Mya", print 3-energia aprovado): de onde veio a energia de
   hoje, as mesmas contas de feitasForaDoDia, separadas. doDia = o que foi feito no Seu dia (tarefas, contas que venciam, etapas…) */
export type PartesDaEnergia = { doDia: number; habitos: string[]; compras: number; contas: number };
export function partesDaEnergia(o: Omit<Parameters<typeof feitasForaDoDia>[0], 'habitos'> & { habitos: Pick<Habito, 'id' | 'kind' | 'title'>[]; feitasNoDia: number }): PartesDaEnergia {
  const ficaNoDia = new Set(o.habitos.filter(g => g.kind === 'diet' || g.kind === 'steps').map(g => g.id));
  const ids = [...new Set(o.entradas.filter(e => e.user_id === o.eu && e.on_day === o.hoje && !ficaNoDia.has(e.goal_id)).map(e => e.goal_id))];
  const habitos = ids.map(id => o.habitos.find(g => g.id === id)?.title ?? '').filter(Boolean);
  const compras = o.idas.filter(c => c.created_by === o.eu && String(c.purchased_on).slice(0, 10) === o.hoje).length;
  const pagas = o.pagamentos.filter(p => p.paid !== false && p.paid_by === o.eu && String(p.paid_on ?? '').slice(0, 10) === o.hoje).length;
  return { doDia: Math.max(0, o.feitasNoDia), habitos, compras, contas: Math.max(0, pagas - o.pagasDoDia) };
}
/** Os estados da Mya na ordem, com o que cada um quer dizer (a régua de Sua Mya). */
export const REGUA_DA_MYA: { humor: HumorMya; quando: string }[] = [
  { humor: 'sonolenta', quando: 'nada feito ainda' },
  { humor: 'acordou', quando: 'até a metade do dia' },
  { humor: 'animada', quando: 'mais da metade' },
  { humor: 'radiante', quando: 'o dia todo feito' },
  { humor: 'dormindo', quando: `das ${HORA_DE_DORMIR}h às ${HORA_DE_ACORDAR}h; amanhã começa de novo` },
];

/* a energia de hoje: do Seu dia (feitas e o total marcado, o mesmo "3 de 8 feitas" do cartão) e o que foi feito fora dele */
export type Energia = { feitas: number; meta: number; humor: Exclude<HumorMya, 'dormindo'>; falta: number };
export function energiaDeHoje(feitasNoDia: number, totalDoDia: number, foraDoDia: number): Energia {
  const meta = metaDoDia(totalDoDia);
  const feitas = Math.max(0, feitasNoDia) + Math.max(0, foraDoDia);
  return { feitas, meta, humor: humorDoDia(feitas, meta), falta: Math.max(0, meta - feitas) };
}
/* o que a barra mostra: "3 de 5" (o que passou da meta não aumenta a barra, ela já está cheia) */
export const rotuloDaEnergia = (e: Pick<Energia, 'feitas' | 'meta'>) => `${Math.min(e.feitas, e.meta)} de ${e.meta}`;

/* a frase embaixo da Mya em Sua Mya */
export function fraseDaEnergia(e: Pick<Energia, 'feitas' | 'meta'>, humor: HumorMya): string {
  if (humor === 'dormindo') return diaCheio(e.feitas, e.meta) ? 'Ela foi dormir feliz. Amanhã começa de novo.' : 'Ela está dormindo. Amanhã começa de novo.';
  const falta = Math.max(0, e.meta - e.feitas);
  if (!falta) return 'Ela está radiante. O que você fizer agora é de bônus.';
  if (!e.feitas) return `Faça ${falta === 1 ? '1 coisa' : `${falta} coisas`} da sua lista para ela acordar de vez.`;
  return `Falta${falta === 1 ? '' : 'm'} ${falta === 1 ? '1 coisa' : `${falta} coisas`} para ela ficar radiante.`;
}

/* ---------- os dias guardados (v232, mya_days: [dia, feitas, meta]) ---------- */
export type DiaMya = [string, number, number];

/* como ela terminou ontem (a linha da manhã no Hoje e o alto de Sua Mya); sem registro de ontem, nada */
export function ontemDaMya(dias: DiaMya[], hoje: string): { humor: Exclude<HumorMya, 'dormindo'>; feitas: number; meta: number; frase: string } | null {
  const d = dias.find(x => x[0] === somarDias(hoje, -1));
  if (!d) return null;
  const humor = humorDoDia(d[1], d[2]);
  const frase =
    humor === 'radiante' ? 'Ontem a Mya foi dormir radiante' : humor === 'animada' ? 'Ontem a Mya foi dormir animada' : humor === 'acordou' ? 'Ontem a Mya foi dormir tranquila' : 'Ontem a Mya dormiu cedo';
  return { humor, feitas: d[1], meta: d[2], frase };
}

/* a semana (de segunda até hoje, com hoje ao vivo): a cara de cada dia; dia sem registro = sem cara (null) */
export function semanaDaMya(dias: DiaMya[], hoje: string, hojeAoVivo: Pick<Energia, 'feitas' | 'meta'>, segunda: string): { dia: string; humor: Exclude<HumorMya, 'dormindo'> | null }[] {
  const out: { dia: string; humor: Exclude<HumorMya, 'dormindo'> | null }[] = [];
  for (let k = 0; k < 7; k++) {
    const dia = somarDias(segunda, k);
    if (dia > hoje) break;
    if (dia === hoje) out.push({ dia, humor: humorDoDia(hojeAoVivo.feitas, hojeAoVivo.meta) });
    else {
      const d = dias.find(x => x[0] === dia);
      out.push({ dia, humor: d ? humorDoDia(d[1], d[2]) : null });
    }
  }
  return out;
}

/* os dias do banco com os deste aparelho por cima (o deste aparelho vale quando contou mais: ainda não chegou ao banco) */
export function diasJuntos(s: { dias: DiaMya[]; locais: DiaMya[] }): DiaMya[] {
  const m = new Map<string, DiaMya>(s.dias.map(d => [d[0], d]));
  for (const d of s.locais) {
    const b = m.get(d[0]);
    if (!b || d[1] >= b[1]) m.set(d[0], d);
  }
  return [...m.values()].sort((x, y) => x[0].localeCompare(y[0]));
}
/* os dias cheios de verdade: o total do banco, corrigido pelos dias que este aparelho contou diferente (hoje ao vivo incluído) */
export function cheiosComHoje(s: { dias: DiaMya[]; locais: DiaMya[]; cheios: number }): number {
  let n = s.cheios;
  const doBanco = new Map(s.dias.map(d => [d[0], d]));
  for (const d of diasJuntos(s)) {
    const b = doBanco.get(d[0]);
    n += (diaCheio(d[1], d[2]) ? 1 : 0) - (b && diaCheio(b[1], b[2]) ? 1 : 0);
  }
  return Math.max(0, n);
}

/* ---------- os prêmios ---------- */
/* a cada 5 dias cheios (seguidos ou não), uma parte nova. Ficaram de fora as partes das Prontas para usar (elas seguem livres) */
export type PremioMya = { dias: number; grupo: 'forma' | 'olhos' | 'enfeite'; id: string; nome: string };
export const PREMIOS_MYA: PremioMya[] = [
  { dias: 5, grupo: 'enfeite', id: 'folha', nome: 'Folhinha' },
  { dias: 10, grupo: 'forma', id: 'gota', nome: 'Gota' },
  { dias: 15, grupo: 'enfeite', id: 'coroa', nome: 'Coroa' },
  { dias: 20, grupo: 'olhos', id: 'coracoes', nome: 'Olhos de coração' },
  { dias: 25, grupo: 'forma', id: 'estrela', nome: 'Estrela' },
  { dias: 30, grupo: 'forma', id: 'nuvem', nome: 'Nuvem' },
];
export const premioDaParte = (grupo: string, id: string) => PREMIOS_MYA.find(p => p.grupo === grupo && p.id === id) ?? null;
/* a parte de prêmio fica trancada até a pessoa juntar os dias; a que ela já usa (de antes dos prêmios) continua dela */
export const premioTrancado = (grupo: string, id: string, cheios: number, emUso: boolean) => {
  const p = premioDaParte(grupo, id);
  return !!p && !emUso && cheios < p.dias;
};
export const premiosGanhos = (cheios: number) => PREMIOS_MYA.filter(p => cheios >= p.dias);
export const proximoPremio = (cheios: number) => PREMIOS_MYA.find(p => cheios < p.dias) ?? null;
/* o prêmio que acabou de chegar e ainda não foi mostrado (o último ganho, se for depois do último visto) */
export const premioNovo = (cheios: number, visto: number) => {
  const g = premiosGanhos(cheios).at(-1);
  return g && g.dias > visto ? g : null;
};
