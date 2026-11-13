/* Rotina (Gus, 12/11): a escala diz que tipo de dia é cada data (Trabalho, Folga, Dia livre ou um que a pessoa cria) e cada tipo
   tem o seu modelo, os blocos do dia do acordar ao dormir. O Hoje lê o tipo de hoje e mostra o dia numa linha: o agora, o
   depois e, à noite, a hora de dormir com o "Antes de dormir". Um imprevisto muda só aquele dia (trocas, atraso), nunca a escala.
   A rotina mora em `goals` (kind 'rotina', v178), só da pessoa, com tudo em `cfg`; o que se marca num dia vira um registro em
   `goal_entries` (note = o id da coisa marcada, info.b = o bloco). Mudar de escala não reescreve o passado: cada escala tem a data
   em que começa a valer (`escalas`), e os dias de antes seguem com a escala de antes. Sem tela e sem rede. */
import { deYmd, diasEntre, somarDias } from '@/lib/datas';

/* papel: os blocos especiais. acordar e dormir dão o começo e o fim do dia; turno é o trabalho (h e dur); antes é o "Antes de
   dormir", que começa `antes` minutos antes do dormir. Sem papel, é um bloco comum (Jantar, Estudo) */
export type Papel = 'acordar' | 'turno' | 'antes' | 'dormir';
/* liga: o bloco mostra algo do app naquele dia. habito: o treino com os exercícios, o estudo com as matérias (plano: 'semana'
   = o do dia da semana, 'fixo' = sempre o pid, 'seq' = o próximo da sequência); tarefa: com os passos; meta: o próximo passo;
   mercado: a lista */
export type Liga = { k: 'habito' | 'tarefa' | 'meta' | 'mercado'; id?: string; plano?: 'semana' | 'fixo' | 'seq'; pid?: string };
/* min: quantos minutos leva (passo com tempo, para quem quer ver o bloco em passos; ainda sem tela) */
export type Coisa = { id: string; t: string; min?: number };
export type Bloco = {
  id: string;
  t: string;
  papel?: Papel;
  /* a hora em que começa ("06:10"); no Antes de dormir, `antes` minutos antes do dormir */
  h?: string | null;
  /* quanto dura, em minutos (o turno, o deslocamento); sem ele, até o próximo bloco */
  dur?: number | null;
  antes?: number | null;
  /* as coisas para marcar dentro do bloco (Tomar o remédio, Separar o uniforme) */
  itens?: Coisa[];
  liga?: Liga | null;
  /* recebe as tarefas sem hora do dia (a chave "Tarefas sem hora" do bloco) */
  qd?: boolean;
  /* reservados para os recursos de foco (ainda sem tela; a janela do bloco os guarda como vieram): a deixa ("Depois de escovar
     os dentes"), a versão mínima do bloco, o aviso antes da troca (minutos) e a recompensa no fim */
  deixa?: string;
  minimo?: string;
  avisa?: number;
  premio?: string;
};
/* icone: o nome do ícone (ICONES_DO_DIA); arq: o tipo saiu da escala nova e mora em "Rotinas antigas" */
export type TipoDia = { id: string; nome: string; icone: string; blocos: Bloco[]; arq?: boolean };
/* a escala que vale a partir de `desde`: um ciclo (12x36 = [trabalho, folga]) que começa em `desde`, ou a semana fixa
   (semana[0] = domingo). nome: "12x36", "6x1", "Dias da semana", "Minha escala" */
export type Escala = { desde: string; nome: string; ciclo?: string[]; semana?: string[] };
/* atraso de um dia: os blocos que começam a partir de `de` (a hora em que a pessoa avisou) andam `min` minutos; o dormir fica */
export type Atraso = { min: number; de: string };
export type CfgRotina = {
  v: 1;
  tipos: TipoDia[];
  escalas: Escala[];
  /* o dia que fugiu da escala: a data e o tipo daquele dia ('livre' = Dia livre) */
  trocas?: Record<string, string>;
  atrasos?: Record<string, Atraso>;
  /* quantos minutos antes de dormir o Hoje vira a noite (e o aviso) */
  aviso?: number;
};

export const LIVRE = 'livre';
export const AVISO_PADRAO = 45;
export const ICONES_DO_DIA = ['trabalho', 'folga', 'livre', 'estudo', 'viagem', 'casa', 'treino', 'noite'] as const;

/* ---------- horas ---------- */
export const minDe = (h: string | null | undefined) => {
  const m = h ? /^(\d{1,2}):(\d{2})/.exec(h) : null;
  return m ? +m[1] * 60 + +m[2] : null;
};
export const hmDe = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
/* "6h", "22h30", "0h": como no resto do app */
export const horaCurta = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
};
/* "7h30", "45 min", "1h" */
export const duracaoTexto = (min: number) => {
  const h = Math.floor(min / 60), m = Math.round(min % 60);
  return h && m ? `${h}h${String(m).padStart(2, '0')}` : h ? `${h}h` : `${m} min`;
};

/* ---------- a escala ---------- */
export const cfgDe = (g: { cfg?: Record<string, unknown> | null } | null | undefined): CfgRotina => {
  const c = (g?.cfg ?? {}) as Partial<CfgRotina>;
  return { v: 1, tipos: c.tipos ?? [], escalas: c.escalas ?? [], trocas: c.trocas ?? {}, atrasos: c.atrasos ?? {}, aviso: c.aviso ?? AVISO_PADRAO };
};
export const tipoPorId = (c: CfgRotina, id: string | null | undefined) => (id ? c.tipos.find(t => t.id === id) ?? null : null);
const mod = (a: number, n: number) => ((a % n) + n) % n;

/* a escala que vale no dia: a última que começou até ele (a de antes continua valendo para os dias de antes) */
export function escalaDoDia(c: CfgRotina, dia: string): Escala | null {
  let e: Escala | null = null;
  for (const x of [...c.escalas].sort((a, b) => a.desde.localeCompare(b.desde))) if (x.desde <= dia) e = x;
  return e;
}
/* o tipo que a escala dá ao dia, sem as trocas */
export function tipoDaEscala(c: CfgRotina, dia: string): string | null {
  const e = escalaDoDia(c, dia);
  if (!e) return null;
  if (e.semana?.length === 7) return e.semana[deYmd(dia).getDay()] || null;
  if (e.ciclo?.length) return e.ciclo[mod(diasEntre(e.desde, dia), e.ciclo.length)] || null;
  return null;
}
/* o tipo do dia: a troca daquele dia ou o da escala. 'livre' = Dia livre (sem nada marcado) */
export const idDoTipo = (c: CfgRotina, dia: string): string | null => c.trocas?.[dia] ?? tipoDaEscala(c, dia);
export const tipoDoDia = (c: CfgRotina, dia: string): TipoDia | null => {
  const id = idDoTipo(c, dia);
  return id === LIVRE ? diaLivre() : id === DIFICIL ? tipoDificil(tipoPorId(c, tipoDaEscala(c, dia))) : tipoPorId(c, id);
};
/* o Dia difícil (TDAH, Gus 12/11): um id especial em trocas, como o Dia livre. O dia segue o tipo da escala, só com os mínimos:
   cada bloco com a versão mínima (minimo) vira uma coisa só; os outros ficam sem coisas para marcar. Acordar, turno e dormir ficam */
export const DIFICIL = 'dificil';
export function tipoDificil(t: TipoDia | null): TipoDia | null {
  if (!t) return null;
  return {
    ...t,
    id: DIFICIL,
    nome: 'Dia difícil',
    blocos: t.blocos
      .filter(b => b.papel || b.minimo)
      .map(b => (b.minimo ? { ...b, itens: [{ id: `${b.id}-min`, t: b.minimo }] } : { ...b, itens: [] })),
  };
}
export const diaLivre = (): TipoDia => ({ id: LIVRE, nome: 'Dia livre', icone: 'livre', blocos: [] });
export const mudouNoDia = (c: CfgRotina, dia: string) => dia in (c.trocas ?? {}) && c.trocas![dia] !== tipoDaEscala(c, dia);

/* os próximos n dias da escala, para as fichas da Rotina */
export function diasDaEscala(c: CfgRotina, de: string, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const dia = somarDias(de, i);
    return { dia, tipo: tipoDoDia(c, dia), mudou: mudouNoDia(c, dia) };
  });
}

/* ---------- a linha do dia ---------- */
export type NaLinha = Bloco & { s: number; e: number };
/* acordar e dormir do tipo; o dormir depois da meia-noite conta como o fim do mesmo dia (0h = 24h) */
export function limitesDoTipo(t: TipoDia) {
  const a = minDe(t.blocos.find(b => b.papel === 'acordar')?.h) ?? 7 * 60;
  let d = minDe(t.blocos.find(b => b.papel === 'dormir')?.h) ?? 23 * 60;
  if (d <= a) d += 1440;
  return { acordar: a, dormir: d };
}
/* os blocos em ordem, com o começo e o fim em minutos desde a meia-noite do dia (o que passa da meia-noite segue somando) */
export function linhaDoDia(t: TipoDia | null, atraso?: Atraso | null): NaLinha[] {
  if (!t) return [];
  const { acordar, dormir } = limitesDoTipo(t);
  const ini = (b: Bloco) => {
    if (b.papel === 'dormir') return dormir;
    if (b.papel === 'antes') return dormir - (b.antes ?? 45);
    const m = minDe(b.h);
    if (m == null) return null;
    return m < acordar - 60 ? m + 1440 : m; // 1h da manhã depois de acordar às 6h é o fim do dia
  };
  const com = t.blocos
    .map(b => ({ b, s: ini(b) }))
    .filter((x): x is { b: Bloco; s: number } => x.s != null)
    .sort((x, y) => x.s - y.s || ordemDoPapel(x.b) - ordemDoPapel(y.b));
  const am = atraso && atraso.min ? atraso : null;
  const deAtraso = am ? minDe(am.de) ?? 0 : 0;
  return com.map(({ b, s }, i) => {
    const prox = com[i + 1]?.s;
    const e = b.dur ? s + b.dur : prox != null && prox > s ? prox : s + 30;
    const anda = am && b.papel !== 'dormir' && s >= deAtraso ? am.min : 0;
    return { ...b, s: s + anda, e: e + anda };
  });
}
const ordemDoPapel = (b: Bloco) => (b.papel === 'acordar' ? 0 : b.papel === 'dormir' ? 3 : b.papel === 'antes' ? 2 : 1);

/* o que é agora e o que vem depois (o bloco que está acontecendo e o próximo que começa); antes de acordar, o agora é nulo */
export function agoraEDepois(linha: NaLinha[], agora: number) {
  const vale = linha.filter(b => b.papel !== 'acordar' || linha.length === 1);
  const atual = [...vale].reverse().find(b => b.s <= agora && agora < b.e) ?? null;
  const depois = vale.find(b => b.s > agora && b.id !== atual?.id) ?? null;
  return { agora: atual, depois };
}

/* a noite: a hora de dormir de hoje e quanto se dorme até o acordar de amanhã (pelo tipo de amanhã). noite = já é a hora de
   mostrar o "Antes de dormir" (aviso minutos antes, ou o começo do Antes de dormir, o que vier primeiro) */
export function noiteDe(c: CfgRotina, hoje: string, agora: number) {
  const t = tipoDoDia(c, hoje);
  if (!t || t.id === LIVRE) return null;
  const linha = linhaDoDia(t, c.atrasos?.[hoje]);
  const dormir = linha.find(b => b.papel === 'dormir');
  if (!dormir) return null;
  const antes = linha.find(b => b.papel === 'antes') ?? null;
  const amanha = tipoDoDia(c, somarDias(hoje, 1));
  const acordarAmanha = amanha && amanha.id !== LIVRE ? limitesDoTipo(amanha).acordar : null;
  const sono = acordarAmanha != null ? acordarAmanha + 1440 - dormir.s : null;
  const desde = Math.min(dormir.s - (c.aviso ?? AVISO_PADRAO), antes?.s ?? Infinity);
  return { dormir: dormir.s, antes, amanha, acordarAmanha, sono, noite: agora >= desde && agora < dormir.s + 180, falta: dormir.s - agora };
}

/* os momentos do dia para a lista do Hoje: com turno, antes, no turno e depois; sem, manhã, tarde e noite */
export type Momento = { id: string; nome: string; s: number; e: number };
export function momentosDe(t: TipoDia | null): Momento[] {
  const turno = t?.blocos.find(b => b.papel === 'turno');
  const ini = minDe(turno?.h);
  if (turno && ini != null) {
    const fim = ini + (turno.dur || 8 * 60);
    return [
      { id: 'antes', nome: `Antes do ${turno.t.toLowerCase() === 'trabalho' ? 'trabalho' : turno.t.toLowerCase()}`, s: 0, e: ini },
      { id: 'turno', nome: `${turno.t} · ${horaCurta(ini)} às ${horaCurta(fim)}`, s: ini, e: fim },
      { id: 'depois', nome: 'Depois', s: fim, e: 2880 },
    ];
  }
  return [
    { id: 'manha', nome: 'Manhã', s: 0, e: 12 * 60 },
    { id: 'tarde', nome: 'Tarde', s: 12 * 60, e: 18 * 60 },
    { id: 'noite', nome: 'Noite', s: 18 * 60, e: 2880 },
  ];
}
export const momentoDe = (ms: Momento[], min: number | null, agora: number) => {
  const m = min ?? agora;
  return ms.find(x => m >= x.s && m < x.e)?.id ?? ms[ms.length - 1]?.id ?? '';
};

/* ---------- o que se marca ---------- */
/* a chave de uma coisa marcada num dia (o registro em goal_entries guarda o id da coisa em note) */
export type Marca = { id: string; goal_id: string; note: string | null; on_day: string; user_id: string };
export const marcadas = (es: Marca[], rotinaId: string, dia: string, eu: string) =>
  new Set(es.filter(e => e.goal_id === rotinaId && e.on_day === dia && e.user_id === eu && e.note).map(e => e.note!));
/* quantas coisas o tipo tem para marcar (os itens dos blocos) */
export const coisasDoTipo = (t: TipoDia) => t.blocos.reduce((s, b) => s + (b.itens?.length ?? 0), 0);

/* ---------- imprevistos ---------- */
/* muda só o dia: o tipo dele (ou volta para o da escala) */
export function mudarODia(c: CfgRotina, dia: string, tipo: string | null): CfgRotina {
  const trocas = { ...(c.trocas ?? {}) };
  if (!tipo || tipo === tipoDaEscala(c, dia)) delete trocas[dia];
  else trocas[dia] = tipo;
  return limparPassado({ ...c, trocas }, dia);
}
/* troca o tipo de dois dias (troca de plantão) */
export function trocarDias(c: CfgRotina, a: string, b: string): CfgRotina {
  const ta = idDoTipo(c, a), tb = idDoTipo(c, b);
  return mudarODia(mudarODia(c, a, tb), b, ta);
}
export function atrasar(c: CfgRotina, dia: string, min: number, agora: number): CfgRotina {
  const atrasos = { ...(c.atrasos ?? {}) };
  if (min > 0) atrasos[dia] = { min, de: hmDe(agora) };
  else delete atrasos[dia];
  return { ...c, atrasos };
}
/* as trocas e os atrasos de mais de 60 dias atrás saem do cfg (o que aconteceu continua nos registros); cabe no banco */
export function limparPassado(c: CfgRotina, hoje: string): CfgRotina {
  const corte = somarDias(hoje, -60);
  const filtra = <T>(r: Record<string, T> | undefined) => Object.fromEntries(Object.entries(r ?? {}).filter(([d]) => d >= corte));
  return { ...c, trocas: filtra(c.trocas), atrasos: filtra(c.atrasos) };
}

/* ---------- mudar de escala sem perder nada ---------- */
/* a escala nova vale a partir de `desde`; as trocas a partir dali são esquecidas (eram da escala velha). mapa: o tipo antigo →
   o tipo da escala nova (os blocos do antigo passam para o novo quando o novo é novo e vazio); o tipo que fica de fora vai para
   "Rotinas antigas" (arq), com tudo dentro, e pode voltar */
export function novaEscala(c: CfgRotina, e: Escala, tiposNovos: TipoDia[] = []): CfgRotina {
  const tipos = [...c.tipos.filter(t => !tiposNovos.some(n => n.id === t.id)), ...tiposNovos];
  const usados = new Set([...(e.ciclo ?? []), ...(e.semana ?? [])]);
  const antes = c.escalas.filter(x => x.desde < e.desde);
  const trocas = Object.fromEntries(Object.entries(c.trocas ?? {}).filter(([d]) => d < e.desde));
  return {
    ...c,
    escalas: [...antes, e],
    trocas,
    tipos: tipos.map(t => (usados.has(t.id) ? { ...t, arq: false } : antes.some(x => [...(x.ciclo ?? []), ...(x.semana ?? [])].includes(t.id)) || t.arq ? { ...t, arq: true } : t)),
  };
}
export const tiposAtivos = (c: CfgRotina) => c.tipos.filter(t => !t.arq);
export const tiposAntigos = (c: CfgRotina) => c.tipos.filter(t => t.arq);

/* ---------- prontos ---------- */
export type EscalaPronta = { id: string; nome: string; frase: string; ciclo?: ('t' | 'f')[]; semana?: ('t' | 'f')[] };
export const ESCALAS: EscalaPronta[] = [
  { id: '12x36', nome: '12x36', frase: 'Um dia de trabalho, um de folga', ciclo: ['t', 'f'] },
  { id: '24x48', nome: '24x48', frase: 'Um dia de trabalho, dois de folga', ciclo: ['t', 'f', 'f'] },
  { id: '6x1', nome: '6x1', frase: 'Seis dias de trabalho, um de folga', ciclo: ['t', 't', 't', 't', 't', 't', 'f'] },
  { id: '5x2', nome: '5x2', frase: 'Segunda a sexta, folga no fim de semana', semana: ['f', 't', 't', 't', 't', 't', 'f'] },
  { id: 'livre', nome: 'Minha escala', frase: 'Monte o ciclo dos seus dias', ciclo: ['t', 'f'] },
];
export const novoIdLocal = () => Math.random().toString(36).slice(2, 10);
export function tipoPronto(k: 't' | 'f', id = novoIdLocal()): TipoDia {
  const b = (t: string, o: Partial<Bloco>): Bloco => ({ id: novoIdLocal(), t, ...o });
  if (k === 't')
    return {
      id,
      nome: 'Trabalho',
      icone: 'trabalho',
      blocos: [
        b('Acordar', { papel: 'acordar', h: '06:00' }),
        b('Trabalho', { papel: 'turno', h: '07:00', dur: 12 * 60 }),
        b('Antes de dormir', { papel: 'antes', antes: 45, itens: [] }),
        b('Dormir', { papel: 'dormir', h: '22:30' }),
      ],
    };
  return {
    id,
    nome: 'Folga',
    icone: 'folga',
    blocos: [b('Acordar', { papel: 'acordar', h: '08:00' }), b('Antes de dormir', { papel: 'antes', antes: 45, itens: [] }), b('Dormir', { papel: 'dormir', h: '00:00' })],
  };
}
/* a rotina nova de uma escala pronta: um tipo para cada letra e a escala a partir do dia de trabalho que a pessoa disse */
export function rotinaPronta(e: EscalaPronta, umDiaDeTrabalho: string): CfgRotina {
  const t = tipoPronto('t'), f = tipoPronto('f');
  const id = (k: 't' | 'f') => (k === 't' ? t.id : f.id);
  if (e.semana) return { v: 1, tipos: [t, f], escalas: [{ desde: umDiaDeTrabalho, nome: e.nome, semana: e.semana.map(id) }], trocas: {}, atrasos: {}, aviso: AVISO_PADRAO };
  return { v: 1, tipos: [t, f], escalas: [{ desde: umDiaDeTrabalho, nome: e.nome, ciclo: (e.ciclo ?? []).map(id) }], trocas: {}, atrasos: {}, aviso: AVISO_PADRAO };
}

/* o tamanho que vai ao banco (o limite da rotina em goals.cfg é 16 KB, v178): passou de 14 KB, a tela avisa */
export const tamanho = (c: CfgRotina) => new TextEncoder().encode(JSON.stringify(c)).length;
export const LIMITE_CFG = 14000;

/* ---------- montar ---------- */
/* a hora digitada ("7", "7:30", "19:30") no formato do cfg ("07:00"); null quando não é uma hora */
export const horaDoCampo = (v: string) => {
  const t = v.trim();
  if (/^\d{1,2}$/.test(t)) return +t < 24 ? `${t.padStart(2, '0')}:00` : null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  return m && +m[1] < 24 && +m[2] < 60 ? `${m[1].padStart(2, '0')}:${m[2]}` : null;
};
/* a data digitada ("15/11" ou "15/11/2026"); sem o ano, a do ano de hoje */
export function dataDoCampo(v: string, hoje: string) {
  const m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/.exec(v.trim());
  if (!m) return null;
  const a = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : +hoje.slice(0, 4);
  const d = new Date(a, +m[2] - 1, +m[1]);
  if (d.getDate() !== +m[1] || d.getMonth() !== +m[2] - 1) return null;
  return `${a}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}
export type Horarios = { acordar: string; entra: string; sai: string; dormir: string; fAcordar: string; fDormir: string };
export const HORARIOS_PADRAO: Horarios = { acordar: '06:00', entra: '07:00', sai: '19:00', dormir: '22:30', fAcordar: '08:00', fDormir: '00:00' };
/* "Todo dia igual": uma escala de um tipo só */
/* o dia normal (Gus 12/11: "a pessoa pode fazer a rotina dela sem estar baseada no trabalho ou folga"): um tipo só, "Meu dia", sem turno */
export const TODO_DIA: EscalaPronta = { id: 'todo', nome: 'Todo dia', frase: 'Os mesmos horários todo dia, sem escala', ciclo: ['t'] };
/* a escala deste dia alterna tipos (12x36, 6x1…)? Com um tipo só, o Hoje não fala de escala nem de tipo de dia */
export function alternaOsDias(c: CfgRotina, dia: string) {
  const e = escalaDoDia(c, dia);
  return !!e && new Set([...(e.ciclo ?? []), ...(e.semana ?? [])]).size > 1;
}
/* a rotina nova com os horários que a pessoa disse; ciclo: o de "Minha escala" */
export function montarRotina(e: EscalaPronta, desde: string, h: Horarios, ciclo?: ('t' | 'f')[]): CfgRotina {
  const base = rotinaPronta(ciclo ? { ...e, ciclo } : e, desde);
  const com = (t: TipoDia, o: Partial<Record<Papel, string>>, dur?: number): TipoDia => ({
    ...t,
    blocos: t.blocos.map(b => (b.papel && o[b.papel] ? { ...b, h: o[b.papel], ...(b.papel === 'turno' && dur ? { dur } : {}) } : b)),
  });
  const ini = minDe(h.entra) ?? 7 * 60;
  let fim = minDe(h.sai) ?? 19 * 60;
  if (fim <= ini) fim += 1440;
  const [t, f] = base.tipos;
  /* o dia normal não tem turno: é o "Meu dia", do acordar ao dormir (Gus 12/11: sem o bloco das tarefas sem hora, que confundia) */
  const normal = (x: TipoDia): TipoDia => ({ ...x, nome: 'Meu dia', icone: 'casa', blocos: x.blocos.filter(b => b.papel !== 'turno') });
  const tipos = e.id === 'todo' ? [normal(com(t, { acordar: h.acordar, dormir: h.dormir }))] : [com(t, { acordar: h.acordar, turno: h.entra, dormir: h.dormir }, fim - ini), com(f, { acordar: h.fAcordar, dormir: h.fDormir })];
  const usados = new Set([...(base.escalas[0].ciclo ?? []), ...(base.escalas[0].semana ?? [])]);
  return { ...base, tipos: tipos.filter(x => usados.has(x.id)) };
}
/* a escala nova com os tipos que já existem: 't' e 'f' viram os tipos que a pessoa escolheu */
export function escalaComTipos(e: EscalaPronta, desde: string, t: string, f: string, ciclo?: ('t' | 'f')[]): Escala {
  const id = (k: 't' | 'f') => (k === 't' ? t : f);
  return e.semana ? { desde, nome: e.nome, semana: e.semana.map(id) } : { desde, nome: e.nome, ciclo: (ciclo ?? e.ciclo ?? []).map(id) };
}

/* ---------- as bolinhas da faixa do dia (Gus 12/11: "apontar quando há coisas pra fazer nos horários") ---------- */
export type MarcaDaFaixa = { s: number; t: string };
/* o que tem hora no dia, entre o acordar e o dormir: os blocos (menos acordar, dormir e o turno, que já é a barra) e os itens do Hoje
   com hora; o que fica perto demais para o dedo (menos de `perto` do dia) vira uma bolinha só, com tudo dentro */
export function marcasDaFaixa(linha: NaLinha[], extras: MarcaDaFaixa[], perto = 0.1): { s: number; itens: MarcaDaFaixa[] }[] {
  if (!linha.length) return [];
  const ini = linha[0].s,
    fim = linha[linha.length - 1].s,
    total = Math.max(60, fim - ini);
  const todas = [
    ...linha.filter(b => b.papel !== 'acordar' && b.papel !== 'dormir' && b.papel !== 'turno').map(b => ({ s: b.s, t: b.t })),
    ...extras,
  ]
    /* a mesma coisa na mesma hora (o bloco Jantar e a refeição Jantar da dieta) aparece uma vez só */
    .filter((m, k, L) => m.s >= ini && m.s <= fim && L.findIndex(x => x.s === m.s && x.t === m.t) === k)
    .sort((a, b) => a.s - b.s);
  const grupos: { s: number; itens: MarcaDaFaixa[] }[] = [];
  for (const m of todas) {
    const g = grupos[grupos.length - 1];
    if (g && (m.s - g.itens[0].s) / total < perto) g.itens.push(m);
    else grupos.push({ s: m.s, itens: [m] });
  }
  return grupos;
}
