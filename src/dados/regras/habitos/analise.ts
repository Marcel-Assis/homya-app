/* A análise de cada hábito (Gus, 10/12/2026, DEC-M-063): toda página de hábito responde a três perguntas em linguagem simples,
   calculadas aqui, sem IA e sem gastar pedido:
   - Como você está: uma frase com o número do período e a comparação com a sua média.
   - O que a gente percebeu: os padrões que se repetem nos seus registros (fim de semana, dia da semana, tendência e o que anda
     junto com outro hábito ou com o sono). Só entra o que tem dias suficientes dos dois lados e uma diferença que se nota.
   - Uma ideia para esta semana: a partir do padrão que mais pede atenção (no Plus, a sugestão da IA de domingo fica no lugar).
   Tudo isso é do Plus: no Grátis a página mostra só o que a pessoa fez, e a faixa diz quantas descobertas já estão prontas. */
import { deYmd, somarDias } from '@/lib/datas';
/* pelo index: ele registra os prontos (KIT) antes, e o perfDe de cada um existe */
import { duracao, entradasDe, inicio, nasceu, num, perfDe, type Ctx, type Habito } from './index';
import { balancoDoDia } from './energia';
import { descobertasDosDetalhes } from './detalhes';

/* de onde vem o número de cada dia: o mesmo do Desempenho (perfDe) e, para quem não tem, o sono (horas) e a dieta (kcal) */
export type Fonte = { val: (de: string, ate: string) => number; fmt: (v: number) => string; media: boolean; alvoDia: number; alvoSemana: number };
export function fonteDe(g: Habito, c: Ctx): Fonte | null {
  if (SEM_PADRAO.includes(g.kind)) return null;
  if (g.kind === 'sleep') {
    const ns = entradasDe(g, c).filter(e => e.user_id === c.eu && num(e.amount) > 0);
    return {
      media: true,
      fmt: v => duracao(v),
      alvoDia: num(g.target),
      alvoSemana: 0,
      val: (a, b) => {
        const v = ns.filter(e => e.on_day >= a && e.on_day < b).map(e => num(e.amount));
        return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
      },
    };
  }
  if (g.kind === 'diet') {
    return {
      media: true,
      fmt: v => `${Math.round(v).toLocaleString('pt-BR')} kcal`,
      alvoDia: 0,
      alvoSemana: 0,
      val: (a, b) => {
        const v: number[] = [];
        for (let d = a; d < b; d = somarDias(d, 1)) {
          const x = balancoDoDia(g, c, d).comeu;
          if (x > 0) v.push(x);
        }
        return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
      },
    };
  }
  const o = perfDe(g, c);
  if (!o) return null;
  return { val: o.val, fmt: o.fmt, media: !!o.media, alvoDia: num(o.alvo?.day), alvoSemana: num(o.alvo?.week) };
}
/* peso, ciclo, parar de e jejum têm a evolução própria: não entram nos padrões de dia a dia */
export const SEM_PADRAO = ['number', 'cycle', 'quit', 'fast', 'meta', 'rotina', 'save', 'debt', 'steps'];

/* os dias analisados: até 8 semanas para trás, sem hoje (o dia ainda não acabou) e sem os dias antes de o hábito nascer */
export const DIAS_ANALISE = 56;
export const MINIMO_DE_DIAS = 14;
export type Dia = { dia: string; v: number; tem: boolean };
export function diasDe(g: Habito, c: Ctx, f: Fonte, n = DIAS_ANALISE): Dia[] {
  const n0 = nasceu(g, c.hoje),
    out: Dia[] = [];
  for (let i = n; i >= 1; i--) {
    const dia = somarDias(c.hoje, -i);
    if (dia < n0) continue;
    const v = f.val(dia, somarDias(dia, 1));
    out.push({ dia, v, tem: v > 0 });
  }
  return out;
}
/* os dias que valem para a média: no que é média (água, humor, sono), só os dias anotados; no que soma, todos */
const validos = (ds: Dia[], f: Fonte) => (f.media ? ds.filter(d => d.tem) : ds);
const media = (v: number[]) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0);
const pct = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 100) : 0);

/* "15% menos"; acima do dobro, "mais que o dobro" (700% não se lê) */
const quanto = (d: number) => (d >= 100 ? 'mais que o dobro' : `${Math.abs(d)}% ${d > 0 ? 'mais' : 'menos'}`);
const queA = (d: number) => (d >= 100 ? ' da sua média' : ' que a sua média');
/* o ponto final sem dobrar quando o número já termina em ponto ("140 pág.") */
const ponto = (t: string) => (t.endsWith('.') ? t : t + '.');
/* a diferença que se nota muda com o assunto: 40 min de sono a menos já pesa (9%), meio ponto de humor também */
const LIMIAR: Record<string, number> = { sleep: 0.35, mood: 0.5 };
const limiar = (g: Habito, base: number) => Math.round(base * (LIMIAR[g.kind] ?? 1));

/* ---------- Como você está ---------- */
export type Trecho = { t: string; forte?: boolean; tom?: 'bom' | 'atencao' };
export function comoEsta(g: Habito, c: Ctx): Trecho[] | null {
  const f = fonteDe(g, c);
  if (!f) return null;
  const sem = inicio('week', c.hoje);
  if (f.media) {
    const w = f.val(sem, somarDias(c.hoje, 1));
    const ds = validos(diasDe(g, c, f, 30), f);
    if (!(w > 0)) return ds.length ? [{ t: 'Nada anotado nesta semana ainda. A sua média é ' }, { t: f.fmt(media(ds.map(d => d.v))), forte: true }, { t: '.' }] : null;
    const m = media(ds.map(d => d.v));
    const por = g.kind === 'sleep' ? 'por noite' : 'por dia';
    const out: Trecho[] = [{ t: 'Nesta semana: ' }, { t: `${f.fmt(w)} ${por}`, forte: true }];
    if (ds.length < 7) return [...out, { t: '. Com mais uns dias de registro, a gente compara com a sua média.' }];
    const d = pct(w, m);
    if (Math.abs(d) < 5) return [...out, { t: `, igual à sua média (${f.fmt(m)}).` }];
    return [...out, { t: ', ' }, { t: quanto(d), tom: d > 0 ? 'bom' : 'atencao' }, { t: `${queA(d)} (${f.fmt(m)}).` }];
  }
  /* o que soma: a semana passada inteira contra a média das 4 antes dela (a semana atual ainda não acabou) */
  const pas = somarDias(sem, -7),
    v = f.val(pas, sem);
  const ant = [1, 2, 3, 4].map(i => somarDias(pas, -7 * i)).filter(s => somarDias(s, 7) > nasceu(g, c.hoje));
  const agora = f.val(sem, somarDias(c.hoje, 1));
  if (!ant.length) return [{ t: 'Nesta semana: ' }, { t: f.fmt(agora), forte: true }, { t: '. Na próxima semana a gente já compara com a anterior.' }];
  const m = media(ant.map(s => f.val(s, somarDias(s, 7))));
  const out: Trecho[] = [{ t: 'Na semana passada: ' }, { t: f.fmt(v), forte: true }];
  const d = pct(v, m);
  const comp: Trecho[] = !(m > 0)
    ? [{ t: '.' }]
    : Math.abs(d) < 5
      ? [{ t: `, igual à sua média (${f.fmt(m)} por semana).` }]
      : [{ t: ', ' }, { t: quanto(d), tom: d > 0 ? 'bom' : 'atencao' }, { t: `${queA(d)} (${f.fmt(m)} por semana).` }];
  const alvo = f.alvoSemana > 0 ? [{ t: v >= f.alvoSemana ? ' Bateu o alvo.' : ` O alvo é ${ponto(f.fmt(f.alvoSemana))}` }] : [];
  return [...out, ...comp, ...alvo, { t: ` Nesta semana, até agora: ${ponto(f.fmt(agora))}` }];
}

/* ---------- O que a gente percebeu ---------- */
export type Descoberta = { id: string; titulo: string; detalhe: string; tom: 'bom' | 'atencao' | 'info'; peso: number; ideia?: string };
const NOME_DIA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const NO_DIA = ['no domingo', 'na segunda', 'na terça', 'na quarta', 'na quinta', 'na sexta', 'no sábado'];

/* o que falta para as primeiras descobertas: dias de registro nas últimas 8 semanas */
export function diasDeRegistro(g: Habito, c: Ctx) {
  const f = fonteDe(g, c);
  return f ? diasDe(g, c, f).filter(d => d.tem).length : 0;
}

export function descobertas(g: Habito, c: Ctx): Descoberta[] {
  /* os detalhes do lote 2 (hora da água, como acordou, esforço e tempo do treino, hora do hábito) têm os próprios mínimos */
  const out = [...padroes(g, c), ...descobertasDosDetalhes(g, c)];
  out.sort((a, b) => b.peso - a.peso);
  return out.slice(0, 3);
}

function padroes(g: Habito, c: Ctx): Descoberta[] {
  const f = fonteDe(g, c);
  if (!f) return [];
  const todos = diasDe(g, c, f);
  if (todos.filter(d => d.tem).length < MINIMO_DE_DIAS) return [];
  const ds = validos(todos, f);
  const out: Descoberta[] = [];
  const wd = (d: Dia) => deYmd(d.dia).getDay();

  /* 1. o fim de semana contra os outros dias */
  const fds = ds.filter(d => wd(d) === 0 || wd(d) === 6),
    uteis = ds.filter(d => wd(d) > 0 && wd(d) < 6);
  if (fds.length >= 4 && uteis.length >= 8) {
    const a = media(fds.map(d => d.v)),
      b = media(uteis.map(d => d.v)),
      d = pct(a, b);
    if (Math.abs(d) >= limiar(g, 20))
      out.push({
        id: 'fds',
        titulo: d < 0 ? 'O fim de semana fica mais fraco' : 'O fim de semana rende mais',
        detalhe: `${f.fmt(a)} por dia no sábado e no domingo, contra ${f.fmt(b)} nos outros dias`,
        tom: d < 0 ? 'atencao' : 'bom',
        peso: Math.abs(d) + (d < 0 ? 10 : 0),
        ideia: d < 0 ? `Um lembrete no sábado e no domingo, no horário em que você costuma fazer durante a semana.` : undefined,
      });
  }

  /* 2. o melhor e o pior dia da semana (com 3 dias de cada, no mínimo) */
  const porDia = Array.from({ length: 7 }, (_, i) => ds.filter(d => wd(d) === i)).map((l, i) => ({ i, n: l.length, m: media(l.map(d => d.v)) }));
  const com = porDia.filter(x => x.n >= 3);
  if (com.length >= 4) {
    const melhor = com.reduce((a, b) => (b.m > a.m ? b : a), com[0]),
      pior = com.reduce((a, b) => (b.m < a.m ? b : a), com[0]),
      d = pct(pior.m, melhor.m);
    /* o fim de semana já disse que o sábado ou o domingo é o mais fraco */
    const jaDisse = out.some(x => x.id === 'fds') && [0, 6].includes(pior.i);
    if (d <= -limiar(g, 30) && !jaDisse)
      out.push({
        id: 'dia',
        titulo: `${NOME_DIA[melhor.i].charAt(0).toUpperCase()}${NOME_DIA[melhor.i].slice(1)} é o seu melhor dia`,
        detalhe: `${f.fmt(melhor.m)} em média, contra ${f.fmt(pior.m)} ${NO_DIA[pior.i]}, o dia mais fraco`,
        tom: 'info',
        peso: Math.abs(d) / 2,
        ideia: `${NO_DIA[pior.i].charAt(0).toUpperCase()}${NO_DIA[pior.i].slice(1)}, faça mais cedo e deixe um lembrete para esse dia.`,
      });
  }

  /* 3. a tendência: as últimas 4 semanas contra as 4 de antes */
  const corte = somarDias(c.hoje, -28);
  const rec = ds.filter(d => d.dia >= corte),
    velho = ds.filter(d => d.dia < corte);
  if (rec.length >= 7 && velho.length >= 7) {
    const a = media(rec.map(d => d.v)),
      b = media(velho.map(d => d.v)),
      d = pct(a, b);
    if (Math.abs(d) >= limiar(g, 15))
      out.push({
        id: 'tendencia',
        titulo: d > 0 ? 'Está melhorando' : 'Caiu nas últimas semanas',
        detalhe: `${f.fmt(a)} por dia nas últimas 4 semanas, contra ${f.fmt(b)} nas 4 de antes`,
        tom: d > 0 ? 'bom' : 'atencao',
        peso: Math.abs(d),
        ideia: d < 0 ? `Por 2 semanas, um alvo menor e fácil de bater ajuda a voltar ao ritmo.` : undefined,
      });
  }

  /* 4. o que anda junto: os dias com outro hábito seu anotado contra os dias sem ele; e as noites de 7h ou mais */
  const junto = ligacoes(g, c, f, ds);
  if (junto) out.push(junto);
  return out;
}

/* a ligação mais forte com outro hábito (5 dias de cada lado, diferença de 20% ou mais); o sono entra pelas horas da noite */
function ligacoes(g: Habito, c: Ctx, f: Fonte, ds: Dia[]): Descoberta | null {
  const meus = c.habitos.filter(h => h.id !== g.id && h.status === 'active' && h.created_by === c.eu && !SEM_PADRAO.includes(h.kind));
  let melhor: Descoberta | null = null;
  /* universo: só os dias em que dá para saber (no sono, as noites anotadas; um dia sem a noite anotada não é "noite curta") */
  const testar = (nome: string, sim: Set<string>, rotSim: string, detSim: string, rotNao: string, id: string, universo?: Set<string>) => {
    const base = universo ? ds.filter(d => universo.has(d.dia)) : ds;
    const a = base.filter(d => sim.has(d.dia)),
      b = base.filter(d => !sim.has(d.dia));
    if (a.length < 5 || b.length < 5) return;
    const ma = media(a.map(d => d.v)),
      mb = media(b.map(d => d.v)),
      d = pct(ma, mb);
    if (Math.abs(d) < limiar(g, 20) || (melhor && melhor.peso >= Math.abs(d))) return;
    melhor = {
      id,
      titulo: `${rotSim}, ${g.kind === 'mood' ? `o seu humor ${d > 0 ? 'melhora' : 'piora'}` : g.kind === 'sleep' ? `você dorme ${d > 0 ? 'mais' : 'menos'}` : `${g.title} ${d > 0 ? 'rende mais' : 'fica mais fraco'}`}`,
      detalhe: `${f.fmt(ma)} ${detSim}, contra ${f.fmt(mb)} ${rotNao}`,
      tom: d > 0 ? 'bom' : 'atencao',
      peso: Math.abs(d) * 0.9,
      ideia: d > 0 ? (g.kind === 'mood' ? `Nos dias sem ${nome.toLowerCase()}, vale encaixar um pouco: anda junto com o seu humor melhor.` : `${nome} ajuda aqui. Nos dias sem ${nome.toLowerCase()}, capriche um pouco mais.`) : undefined,
    };
  };
  for (const h of meus) {
    if (h.kind === 'sleep') {
      const boas = new Set(entradasDe(h, c).filter(e => e.user_id === c.eu && num(e.amount) >= 7).map(e => e.on_day));
      const anotadas = new Set(entradasDe(h, c).filter(e => e.user_id === c.eu && num(e.amount) > 0).map(e => e.on_day));
      if (anotadas.size >= 10) testar('Dormir bem', boas, 'Depois de dormir 7h ou mais', 'depois de 7h ou mais de sono', 'depois de noites mais curtas', `sono:${h.id}`, anotadas);
      continue;
    }
    /* humor, água e dieta são como o dia foi, não algo que se faz: "nos dias de humor" seria só o dia em que lembrou de anotar */
    if (['mood', 'water', 'diet'].includes(h.kind)) continue;
    const dias = new Set(entradasDe(h, c).filter(e => e.user_id === c.eu && num(e.amount) > 0).map(e => e.on_day));
    /* o que se anota quase todo dia (água, humor) não separa os dias: "nos dias de humor" seria só o dia em que lembrou de anotar */
    const cobre = ds.filter(d => dias.has(d.dia)).length / Math.max(1, ds.length);
    if (dias.size < 5 || cobre > 0.5) continue;
    testar(h.title, dias, `Nos dias de ${h.title}`, `nos dias de ${h.title}`, `nos dias sem ${h.title}`, `com:${h.id}`);
  }
  return melhor;
}

/* a ideia da semana pelas regras (quando a IA de domingo ainda não escreveu): a do padrão que mais pede atenção */
export function ideiaDaSemana(ds: Descoberta[]): string | null {
  return ds.find(d => d.tom === 'atencao' && d.ideia)?.ideia ?? ds.find(d => d.ideia)?.ideia ?? null;
}

/* a frase da faixa do Plus no Grátis: o que já está pronto com os dados da pessoa (a perda, sem culpa) */
export function fraseDaPerda(g: Habito, c: Ctx, temIA: boolean) {
  const n = descobertas(g, c).length,
    dias = diasDeRegistro(g, c);
  if (!n) return `Com o Plus, o Homya lê os seus registros de ${g.title.toLowerCase()} e mostra como você está, o que ajuda e o que atrapalha.`;
  return `Com os seus ${dias} dias de ${g.title.toLowerCase()}, a gente já achou ${n} ${n === 1 ? 'coisa' : 'coisas'} sobre o seu jeito${temIA ? ', e a Mya tem 1 sugestão para você' : ''}.`;
}
export const diasAteDescobrir = (g: Habito, c: Ctx) => Math.max(0, MINIMO_DE_DIAS - diasDeRegistro(g, c));
