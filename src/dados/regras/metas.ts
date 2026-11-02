/* Metas (proposta do Gus, 30/10): uma meta grande ("Morar fora") feita de partes que já existem no app (o objetivo de juntar
   dinheiro, um projeto com etapas, hábitos, uma tarefa) e de marcos que só a meta tem ("visto aprovado"). Cada parte sabe o
   próprio %; o da meta é a média, com peso igual (ou o peso da parte). Sem tela e sem rede. A meta mora em `goals`
   (kind 'meta'), com as partes em `cfg.partes`. */
import { lerData } from './notas';
import { brl, deYmd, diasEntre, hojeStr, mesChave, somarDias, somarMeses } from '@/lib/datas';

import { progresso as progressoGuardar, type Lancamento, type Objetivo } from './guardar';
import type { Entrada, Habito } from './habitos/base';
import type { Conclusao, Conta, Pagamento, Tarefa } from './hoje';
import { progressoDoProjeto } from './projetos';
import type { FormHabito } from './habitos/form';
import type { FormTarefa } from './tarefas';
import type { FormObjetivo } from '../dinheiro';

/* dinheiro: lê o que já está em Dinheiro, sem criar nada (id 'gastos', o que saiu no mês; 'mercado', as compras do mês) */
export type TipoParte = 'objetivo' | 'projeto' | 'habito' | 'tarefa' | 'marco' | 'dinheiro' | 'conta';
/* alvo: o total até a data da meta (km, horas, treinos), nos hábitos; feito: o dia em que o marco foi marcado; como: como o hábito
   conta (soma, frequencia, media, recorde, inicio, sequencia, maximo); sem ele, o treino e o hábito contam os dias e o resto soma */
/* passo: o id do passo da trilha em que a parte mora (Gus, 31/10: "a meta é um passo a passo, com as tarefas, contas e hábitos
   de cada passo"); sem ele, a parte é um passo sozinha */
export type Parte = {
  k: TipoParte;
  id: string;
  t?: string;
  alvo?: number;
  un?: string;
  feito?: string | null;
  peso?: number;
  como?: string;
  passo?: string;
};
/* o passo da trilha, na ordem em que a pessoa quer chegar; feito: o dia em que foi marcado, para o passo sem itens */
/* quem: quem faz o passo, numa meta da casa (Gus, 31/10); a tarefa nova do passo já vai para essa pessoa */
export type Passo = { id: string; t: string; feito?: string | null; quem?: string | null };
/* notas: as anotações da meta (Gus, 31/10: juntar tudo num lugar só), id da anotação → id do passo ('' = da meta toda). São
   anotações de verdade (tabela notes), na pasta da meta, e aparecem também em Anotações */
export type CfgMeta = { partes?: Parte[]; passos?: Passo[]; porque?: string; notas?: Record<string, string> };
export const notasLigadas = (m: Habito) => ((m.cfg as CfgMeta | null)?.notas ?? {}) as Record<string, string>;
/* a pasta das anotações da meta, com o alvo antes do nome; cabe nos 24 caracteres da pasta */
export const pastaDaMeta = (titulo: string) => {
  const p = `🎯 ${titulo.trim()}`;
  return p.length > 24 ? `${p.slice(0, 23).trimEnd()}…` : p;
};
/* as anotações que existem e não foram arquivadas, da meta toda e de cada passo (o passo que saiu manda as dele para a meta) */
export function notasDaMeta<N extends { id: string; archived: boolean }>(m: Habito, notas: N[]) {
  const liga = notasLigadas(m);
  const passos = new Set(passosDe(m).map(p => p.id));
  const meta: N[] = [];
  const porPasso: Record<string, N[]> = {};
  for (const n of notas) {
    if (!(n.id in liga) || n.archived) continue;
    const p = liga[n.id];
    if (p && passos.has(p)) (porPasso[p] ??= []).push(n);
    else meta.push(n);
  }
  return { meta, porPasso, total: meta.length + Object.values(porPasso).reduce((s, x) => s + x.length, 0) };
}
/* as fichas da lista (Gus, 31/10): as pessoais (só eu) e as da casa */
export type VistaDasMetas = 'todas' | 'minhas' | 'casa';
export const naVistaDaMeta = (m: { private?: boolean | null }, v: VistaDasMetas) => v === 'todas' || (v === 'minhas' ? !!m.private : !m.private);

export const ehMeta = (g: { kind: string }) => g.kind === 'meta';
export const partesDe = (m: Habito) => ((m.cfg as CfgMeta | null)?.partes ?? []) as Parte[];
export const passosDe = (m: Habito) => ((m.cfg as CfgMeta | null)?.passos ?? []) as Passo[];

export type Fontes = {
  habitos: Habito[];
  entradas: Entrada[];
  conclusoes: Conclusao[];
  tarefas: Tarefa[];
  objetivos: Objetivo[];
  lancamentos: Lancamento[];
  pagamentos: Pagamento[];
  contas: Conta[];
  /* o que saiu e o mercado de um mês ("AAAA-MM-01") e a verba do mercado no mês, para as partes de Dinheiro */
  dinheiro?: { mes: (k: string) => { saiu: number; mercado: number }; verbaMes: number | null };
};

/* n: os números da parte (o feito, o alvo e a unidade), quando ela soma até um alvo: dão o "quanto por semana" do ritmo */
export type LeituraParte = {
  p: Parte;
  titulo: string;
  onde: string;
  pct: number;
  texto: string;
  rota: string | null;
  n?: { feito: number; alvo: number; un: string; dinheiro?: boolean };
};

const num = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ','));

export function lerParte(m: Habito, p: Parte, f: Fontes, hoje = hojeStr()): LeituraParte | null {
  if (p.k === 'dinheiro') return lerDinheiro(m, p, f, hoje);
  if (p.k === 'marco') return { p, titulo: p.t ?? 'Marco', onde: 'marco', pct: p.feito ? 1 : 0, texto: p.feito ? 'feito' : 'a fazer', rota: null };
  if (p.k === 'objetivo') {
    const o = f.objetivos.find(x => x.id === p.id);
    if (!o) return null;
    const P = progressoGuardar(o, f.lancamentos, f.pagamentos, f.contas);
    return {
      p,
      titulo: p.t || o.title,
      onde: p.t && p.t !== o.title ? `Dinheiro: ${o.title}` : 'Dinheiro',
      pct: Math.min(1, P.pct),
      texto: `${brl(P.tem)} de ${brl(P.alvo)}`,
      rota: `/dinheiro/objetivo/${o.id}`,
      n: { feito: P.tem, alvo: P.alvo, un: 'R$', dinheiro: true },
    };
  }
  if (p.k === 'conta') {
    /* a conta da meta (a primeira parcela, a taxa do visto): feita quando foi paga depois que a meta nasceu */
    const c = f.contas.find(x => x.id === p.id);
    if (!c) return null;
    const desde = m.created_at.slice(0, 10);
    const paga = f.pagamentos.some(x => x.bill_id === p.id && x.paid !== false && (x.paid_on ?? x.month) >= desde.slice(0, 8) + '01');
    const valor = c.amount != null ? brl(Number(c.amount)) : null;
    return { p, titulo: p.t || c.title, onde: 'Dinheiro', pct: paga ? 1 : 0, texto: paga ? 'paga' : valor ? `${valor} a pagar` : 'a pagar', rota: '/dinheiro' };
  }
  if (p.k === 'tarefa') {
    const t = f.tarefas.find(x => x.id === p.id);
    const feita = f.conclusoes.some(c => c.task_id === p.id);
    if (!t && !feita) return null;
    return { p, titulo: t?.title ?? p.t ?? 'Tarefa', onde: 'Tarefas', pct: feita ? 1 : 0, texto: feita ? 'feita' : 'a fazer', rota: '/tarefas' };
  }
  const g = f.habitos.find(x => x.id === p.id);
  if (!g) return null;
  if (p.k === 'projeto') {
    const P = progressoDoProjeto(g, f.entradas, f.conclusoes);
    return {
      p,
      titulo: p.t || g.title,
      onde: p.t && p.t !== g.title ? `projeto: ${g.title}` : 'projeto',
      pct: P.pct,
      texto: P.texto,
      rota: `/projeto/${g.id}`,
    };
  }
  const desde = m.created_at.slice(0, 10);
  const es = f.entradas.filter(e => e.goal_id === g.id && e.on_day >= desde).sort((a, b) => a.on_day.localeCompare(b.on_day));
  const vals = es.map(e => Number(e.amount));
  const soma = vals.reduce((s, v) => s + v, 0);
  const dias = new Set(es.map(e => e.on_day)).size;
  const como = p.como ?? (g.kind === 'gym' || g.kind === 'habit' ? 'frequencia' : g.kind === 'number' ? 'inicio' : g.kind === 'quit' ? 'sequencia' : 'soma');
  /* o que deixou de gastar por dia (Parar de…): o bolso é ele vezes os dias sem */
  const custo = g.kind === 'quit' ? Number((g.cfg as { cost?: number } | null)?.cost) || 0 : 0;
  const md = MEDIDAS[g.kind] ? medidaDe(g.kind, como) : null;
  /* o alvo da parte, ou o do item quando o número mora nele (os dias sem, o peso alvo, a média de sono, a meta do contador) */
  const alvoItem = md?.alvo === 'item' || como === 'inicio' ? (como === 'bolso' ? custo * (Number(g.target) || 0) : Number(g.target) || 0) : 0;
  const alvo = p.alvo ?? alvoItem;
  let feito: number,
    pct: number | null = null;
  if (g.kind === 'tasks') feito = f.conclusoes.filter(c => c.completed_at.slice(0, 10) >= desde && c.user_id === m.created_by).length;
  else if (como === 'maximo' && g.kind === 'number') {
    /* no máximo por dia (tela): os dias anotados dentro do limite, sobre os dias anotados */
    const lim = p.alvo ?? (g.target != null ? Number(g.target) : 0),
      porDia = new Map(es.map(e => [e.on_day, Number(e.amount)])),
      dentro = [...porDia.values()].filter(v => v <= lim).length,
      u = p.un || g.unit || '',
      ate = `${num(lim)}${u ? ' ' + u : ''}`;
    return {
      p,
      titulo: p.t || g.title,
      onde: p.t && p.t !== g.title ? g.title : 'hábito',
      pct: porDia.size ? dentro / porDia.size : 0,
      texto: porDia.size ? `${dentro} de ${porDia.size} ${porDia.size === 1 ? 'dia' : 'dias'} até ${ate}` : `até ${ate} por dia · anote o primeiro`,
      rota: `/habito/${g.id}`,
    };
  } else if (como === 'frequencia' || como === 'maximo') feito = dias;
  else if (como === 'media') feito = vals.length ? Math.round((soma / vals.length) * 10) / 10 : 0;
  else if (como === 'recorde') feito = vals.length ? Math.max(...vals) : 0;
  else if (g.kind === 'quit') {
    /* parar de…: cada registro é uma recaída; conta os dias desde a última (ou desde que parou); o bolso, os dias vezes o custo */
    const ult = f.entradas.filter(e => e.goal_id === g.id && Number(e.amount) > 0).reduce((a, e) => (e.on_day > a ? e.on_day : a), '');
    const sem = Math.max(0, diasEntre(ult || String((g.cfg as { since?: string } | null)?.since || g.created_at).slice(0, 10), hoje));
    if (como === 'bolso')
      return {
        p,
        titulo: p.t || g.title,
        onde: p.t && p.t !== g.title ? g.title : 'hábito',
        pct: alvo > 0 ? Math.min(1, (sem * custo) / alvo) : 0,
        texto: custo ? `${reais(sem * custo)}${alvo > 0 ? ` de ${reais(alvo)}` : ''}` : 'diga quanto gastava por dia no hábito',
        rota: `/habito/${g.id}`,
      };
    feito = sem;
  } else if (como === 'noalvo') {
    /* os dias em que bateu o alvo do dia (a água: a soma dos copos contra os ml do dia) */
    const porDia = new Map<string, number>();
    es.forEach(e => porDia.set(e.on_day, (porDia.get(e.on_day) ?? 0) + Number(e.amount)));
    const T = Number(g.target) || 0;
    feito = [...porDia.values()].filter(v => (T ? v >= T : v > 0)).length;
  } else if (como === 'livros')
    /* os livros terminados desde a meta (a Leitura guarda o dia em que cada um terminou) */
    feito = ((g.cfg as { books?: { done?: string }[] } | null)?.books ?? []).filter(b => b.done && b.done >= desde).length; else if (como === 'sequencia')
    feito = seguidos(
      es.map(e => e.on_day),
      hoje,
    );
  else if (como === 'inicio') {
    /* do início ao alvo (peso, nota): de onde partiu até o último número, para cima ou para baixo */
    const ini = g.start_value != null ? Number(g.start_value) : (vals[0] ?? 0);
    feito = vals.length ? vals[vals.length - 1] : ini;
    pct = alvo !== ini ? Math.max(0, Math.min(1, (feito - ini) / (alvo - ini))) : 0;
    /* o estudo guarda minutos; a meta fala em horas */
  } else feito = g.kind === 'study' && !/^min/.test(p.un || '') ? Math.round(soma / 6) / 10 : soma;
  const un =
    p.un ||
    md?.un ||
    (g.kind === 'gym' && como === 'recorde'
      ? 'kg'
      : g.kind === 'gym'
        ? 'treinos'
        : g.kind === 'habit' || g.kind === 'quit' || como === 'frequencia' || como === 'sequencia'
          ? 'dias'
          : g.kind === 'tasks'
            ? 'tarefas'
            : g.kind === 'study'
              ? 'h'
              : g.unit || '');
  return {
    p,
    /* o nome é o da parte ("Carga máxima"); o detalhe diz de onde vem quando ele é outro ("Treino") */
    titulo: p.t || g.title,
    onde: p.t && p.t !== g.title ? g.title : 'hábito',
    pct: pct ?? (alvo > 0 ? Math.min(1, feito / alvo) : 0),
    texto: alvo > 0 || como === 'inicio' ? `${num(feito)} de ${num(alvo)} ${un}`.trim() : `${num(feito)} ${un} · sem alvo`.replace(/\s+·/, ' ·'),
    rota: `/habito/${g.id}`,
    /* só o que soma até o alvo tem "quanto por semana" (a sequência, a média e o início ao alvo não somam assim) */
    ...(alvo > 0 && ['frequencia', 'soma', 'noalvo', 'livros'].includes(como) ? { n: { feito, alvo, un } } : {}),
  };
}

/* as partes de Dinheiro: o mês de agora contra o máximo e quantos meses, desde a meta, ficaram dentro dele. Com prazo, a conta
   é sobre os meses até lá; sem prazo, sobre os que já passaram. O mercado sem máximo usa a verba do mês */
/* em reais redondos, para a linha caber com o "· Dinheiro" no fim */
const reais = (v: number) => brl(Math.round(v)).replace(/,00$/, '');
function lerDinheiro(m: Habito, p: Parte, f: Fontes, hoje: string): LeituraParte {
  const D = f.dinheiro,
    mercado = p.id === 'mercado';
  const onde = mercado ? 'Compras' : 'Dinheiro',
    rota = mercado ? '/historico' : '/dinheiro',
    titulo = p.t || (mercado ? 'Mercado dentro da verba' : 'Gastos do mês');
  if (!D) return { p, titulo, onde, pct: 0, texto: 'aparece com os dados da casa', rota };
  const lim = p.alvo ?? (mercado ? D.verbaMes : null),
    agora = mesChave(deYmd(hoje)),
    v = (k: string) => (mercado ? D.mes(k).mercado : D.mes(k).saiu);
  if (!lim) return { p, titulo, onde, pct: 0, texto: `${reais(v(agora))} no mês · ${mercado ? 'sem verba por mês' : 'sem máximo'}`, rota };
  const ks: string[] = [];
  for (let k = mesChave(deYmd(m.created_at.slice(0, 10))); k <= agora; k = somarMeses(k, 1)) ks.push(k);
  const dentro = ks.filter(k => v(k) <= lim).length,
    total = ks.length + (m.due ? Math.max(0, Math.round(diasEntre(hoje, m.due) / 30.4)) : 0);
  return { p, titulo, onde, pct: total ? dentro / total : 0, texto: `${reais(v(agora))} de ${reais(lim)} no mês`, rota };
}

/* os dias seguidos até hoje (ou até ontem, quando hoje ainda não teve) */
function seguidos(ds: string[], hoje: string) {
  const tem = new Set(ds);
  let d = tem.has(hoje) ? hoje : somarDias(hoje, -1),
    n = 0;
  while (tem.has(d)) (n++, (d = somarDias(d, -1)));
  return n;
}

export function progressoDaMeta(m: Habito, f: Fontes, hoje = hojeStr()) {
  const partes = partesDe(m)
    .map(p => lerParte(m, p, f, hoje))
    .filter((x): x is LeituraParte => !!x);
  /* com passos, cada passo vale igual (o passo é a média dos itens dele); sem passos, cada parte é um passo e vale o peso dela */
  const T = agrupar(m, partes);
  const peso = T.reduce((s, x) => s + x.peso, 0);
  const pct = peso ? T.reduce((s, x) => s + x.pct * x.peso, 0) / peso : 0;
  /* a parte que mais precisa de você: a mais atrasada que ainda não terminou */
  const foco = partes.filter(x => x.pct < 1).sort((a, b) => a.pct - b.pct)[0] ?? null;
  return { pct, partes, foco };
}

/* ---------- a trilha: os passos em ordem e o que mora em cada um ----------
   estado: feito (e todos os de antes também), adiantado (feito antes de um que vem antes, para não parecer que a pessoa pulou um
   passo: o "Você está aqui" fica no primeiro que falta), agora (o primeiro que falta) e depois */
export type EstadoPasso = 'feito' | 'adiantado' | 'agora' | 'depois';
export type LeituraPasso = { id: string; titulo: string; itens: LeituraParte[]; pct: number; peso: number; passo: Passo | null; estado: EstadoPasso };
const media = (xs: LeituraParte[]) => {
  const p = xs.reduce((s, x) => s + (x.p.peso ?? 1), 0);
  return p ? xs.reduce((s, x) => s + x.pct * (x.p.peso ?? 1), 0) / p : 0;
};
function agrupar(m: Habito, partes: LeituraParte[]): LeituraPasso[] {
  const ps = passosDe(m);
  const ids = new Set(ps.map(x => x.id));
  const out: Omit<LeituraPasso, 'estado'>[] = ps.map(x => {
    const itens = partes.filter(y => y.p.passo === x.id);
    return { id: x.id, titulo: x.t, itens, pct: itens.length ? media(itens) : x.feito ? 1 : 0, peso: 1, passo: x };
  });
  /* a parte sem passo (a meta antiga, ou a que ficou fora) é um passo sozinha, no fim */
  partes
    .filter(y => !y.p.passo || !ids.has(y.p.passo))
    .forEach(y => out.push({ id: `${y.p.k}:${y.p.id}`, titulo: y.titulo, itens: [y], pct: y.pct, peso: y.p.peso ?? 1, passo: null }));
  const agora = out.findIndex(x => x.pct < 1);
  return out.map((x, i) => ({
    ...x,
    estado: x.pct >= 1 ? (agora >= 0 && i > agora ? 'adiantado' : 'feito') : i === agora ? 'agora' : 'depois',
  }));
}
export function trilhaDaMeta(m: Habito, f: Fontes, hoje = hojeStr()) {
  const partes = partesDe(m)
    .map(p => lerParte(m, p, f, hoje))
    .filter((x): x is LeituraParte => !!x);
  return agrupar(m, partes);
}

/* como (comoDe a parte): o nome de cada medida nas palavras do assunto, a unidade fixa e de onde vem o número (Gus, 31/10: "Alvo,
   unidade, 1500, palavras: não faz sentido"). alvo 'item': o número mora no que a parte usa (os dias sem do Parar de…, o peso
   alvo, a meta do contador, o valor do objetivo) e a meta só lê; alvo 'parte': a meta pergunta, com a unidade já escrita; sem alvo:
   feito ou não, etapas. opcional: sem número, a parte usa um padrão (3 por semana até a data, a verba do mercado) */
export type Medida = { como: string; nome: string; un?: string; alvo?: 'item' | 'parte'; pergunta?: string; ex?: string; opcional?: boolean };
const M = (como: string, nome: string, o: Omit<Medida, 'como' | 'nome'> = {}): Medida => ({ como, nome, ...o });
const DIAS = (nome: string, pergunta = 'Quantos dias até a data', ex = '90'): Medida => M('frequencia', nome, { un: 'dias', alvo: 'parte', pergunta, ex, opcional: true });
const SEGUIDOS = M('sequencia', 'Dias seguidos', { un: 'dias', alvo: 'parte', pergunta: 'Chegar a quantos dias seguidos', ex: '30' });
export const MEDIDAS: Record<string, Medida[]> = {
  save: [M('soma', 'R$ até o alvo', { alvo: 'item' })],
  debt: [M('soma', 'R$ até zerar', { alvo: 'item' })],
  steps: [M('etapas', 'Etapas feitas')],
  niveis: [M('niveis', 'Níveis, de A1 a C2')],
  marco: [M('marco', 'Feito ou não')],
  tarefa: [M('marco', 'Feita ou não')],
  conta: [M('marco', 'Paga ou não', { un: 'R$', alvo: 'parte', pergunta: 'Valor da conta', ex: '180', opcional: true })],
  gastos: [M('maximo', 'No máximo por mês', { un: 'R$', alvo: 'parte', pergunta: 'Gastar no máximo por mês', ex: '3000' })],
  mercado: [M('maximo', 'Meses dentro da verba', { un: 'R$', alvo: 'parte', pergunta: 'No máximo por mês no mercado', ex: 'a sua verba', opcional: true })],
  habit: [DIAS('Dias feitos'), SEGUIDOS],
  count: [M('soma', 'Somar até o alvo', { alvo: 'item' }), DIAS('Dias com registro')],
  number: [
    M('inicio', 'Do início ao alvo', { alvo: 'item' }),
    M('recorde', 'Melhor marca', { alvo: 'parte', pergunta: 'Chegar a', ex: '100' }),
    M('media', 'Média', { alvo: 'parte', pergunta: 'Média que quer ter', ex: '70' }),
  ],
  tela: [M('maximo', 'No máximo por dia', { un: 'min', alvo: 'parte', pergunta: 'No máximo por dia', ex: '60' })],
  tasks: [M('soma', 'Tarefas feitas', { un: 'tarefas', alvo: 'parte', pergunta: 'Quantas tarefas até a data', ex: '100' })],
  water: [M('noalvo', 'Dias no alvo do dia', { un: 'dias', alvo: 'parte', pergunta: 'Quantos dias no alvo até a data', ex: '60', opcional: true }), SEGUIDOS],
  calm: [DIAS('Dias que praticou'), SEGUIDOS, M('soma', 'Sessões', { un: 'sessões', alvo: 'parte', pergunta: 'Quantas sessões até a data', ex: '100' })],
  mood: [M('media', 'Média do humor', { alvo: 'parte', pergunta: 'Chegar a uma média de (1 a 5)', ex: '4' }), DIAS('Dias anotados')],
  run: [
    M('soma', 'Quilômetros', { un: 'km', alvo: 'parte', pergunta: 'Quantos km até a data', ex: '300' }),
    M('recorde', 'Maior distância', { un: 'km', alvo: 'parte', pergunta: 'Chegar a correr', ex: '21' }),
    DIAS('Dias de corrida'),
  ],
  gym: [
    M('frequencia', 'Treinos feitos', { un: 'treinos', alvo: 'parte', pergunta: 'Quantos treinos até a data', ex: '120', opcional: true }),
    M('recorde', 'Carga máxima', { un: 'kg', alvo: 'parte', pergunta: 'Chegar a quantos kg', ex: '100' }),
  ],
  study: [M('soma', 'Horas de estudo', { un: 'h', alvo: 'parte', pergunta: 'Quantas horas até a data', ex: '200' }), DIAS('Dias de estudo')],
  read: [
    M('livros', 'Livros terminados', { un: 'livros', alvo: 'parte', pergunta: 'Quantos livros até a data', ex: '12' }),
    M('soma', 'Páginas', { un: 'páginas', alvo: 'parte', pergunta: 'Quantas páginas até a data', ex: '3000' }),
  ],
  diet: [DIAS('Dias no plano')],
  sleep: [M('media', 'Média de horas', { un: 'h', alvo: 'item' }), DIAS('Noites anotadas')],
  quit: [M('sequencia', 'Dias sem', { un: 'dias', alvo: 'item' }), M('bolso', 'O que sobrou no bolso', { un: 'R$', alvo: 'item' })],
  fast: [DIAS('Dias de jejum')],
  fight: [DIAS('Dias de treino')],
};
MEDIDAS.contador = MEDIDAS.count;
/* as medidas de uma liga (ou do tipo do hábito que a parte usa) e a escolhida; sem como, a primeira */
export const medidasDe = (liga: string) => MEDIDAS[liga] ?? MEDIDAS.habit;
export const medidaDe = (liga: string, como?: string | null) => medidasDe(liga).find(m => m.como === como) ?? medidasDe(liga)[0];

/* os modelos prontos (Gus, 30/10), num menu por área da vida (a Roda da Vida que o Griply e o Strides usam para separar metas),
   para a lista não ficar extensa. Cada modelo sugere as partes que quase sempre são necessárias (ligadas) e as que podem ajudar
   (desligadas); a pessoa só confirma. `liga` diz de onde a parte vem: um tipo de hábito (gym, run, study…), Dinheiro (save, debt,
   gastos, mercado), um projeto (steps), uma tarefa, as tarefas da casa (tasks), um marco, um contador ou uma escada de níveis;
   `como`, a medida (MEDIDAS). Duas partes do mesmo hábito pronto (Treino e Carga máxima) usam um hábito só (curadoria 31/10) */
/* form: os valores do formulário do hábito que o modelo já sabe (um programa por mês = 1 vez por mês) */
export type ParteSugerida = { t: string; liga: string; como: string; extra?: boolean; un?: string; form?: Record<string, unknown> };
export type Modelo = { id: string; titulo: string; partes: ParteSugerida[] };
export type Categoria = { id: string; titulo: string; modelos: Modelo[] };

const P = (t: string, liga: string, como?: string | null, extra = false, un?: string, form?: Record<string, unknown>): ParteSugerida => ({
  t,
  liga,
  como: como ?? medidasDe(liga)[0].como,
  extra,
  ...(un ? { un } : {}),
  ...(form ? { form } : {}),
});
const POR_MES = { period: 'month', target: '1' };
/* o nome da medida que aparece embaixo da parte no modelo ("Dias sem", "Quilômetros") */
export const nomeDaMedida = (p: Pick<ParteSugerida, 'liga' | 'como'>) => medidaDe(p.liga, p.como).nome;
export const CATEGORIAS: Categoria[] = [
  {
    id: 'saude',
    titulo: 'Saúde e corpo',
    modelos: [
      {
        id: 'peso',
        titulo: 'Chegar ao peso ideal',
        partes: [P('Peso', 'number'), P('Dieta', 'diet'), P('Exercício', 'gym'), P('Beber água', 'water', null, true), P('Sono', 'sleep', null, true)],
      },
      {
        id: 'comer',
        titulo: 'Comer melhor',
        partes: [P('Dieta', 'diet'), P('Beber água', 'water'), P('Mercado dentro da verba', 'mercado', null, true)],
      },
      {
        id: 'forca',
        titulo: 'Ganhar força',
        partes: [P('Treino', 'gym'), P('Carga máxima', 'gym', 'recorde'), P('Proteína em dia', 'diet', null, true)],
      },
      {
        id: 'prova',
        titulo: 'Completar uma prova de corrida',
        partes: [P('Quilômetros', 'run'), P('Maior distância', 'run', 'recorde'), P('Inscrição', 'marco'), P('Treino de força', 'gym', null, true)],
      },
      {
        id: 'sono',
        titulo: 'Dormir melhor',
        partes: [P('Sono', 'sleep'), P('Menos tela à noite', 'tela'), P('Respirar antes de dormir', 'calm', 'sequencia', true)],
      },
      {
        id: 'largar',
        titulo: 'Largar um vício',
        partes: [P('Dias sem', 'quit'), P('O que sobrou no bolso', 'quit', 'bolso'), P('Respirar na vontade', 'calm', 'soma', true)],
      },
      {
        id: 'checkup',
        titulo: 'Cuidar da saúde',
        partes: [P('Marcar o check-up', 'tarefa'), P('Exames e consultas', 'steps'), P('Caminhar', 'run', 'frequencia', true)],
      },
    ],
  },
  {
    id: 'mente',
    titulo: 'Mente e bem-estar',
    modelos: [
      { id: 'meditar', titulo: 'Meditar todo dia', partes: [P('Meditar', 'calm', 'sequencia'), P('Sessões', 'calm', 'soma', true)] },
      {
        id: 'humor',
        titulo: 'Menos ansiedade',
        partes: [P('Humor', 'mood'), P('Respirar', 'calm'), P('Sono', 'sleep', null, true), P('Menos redes sociais', 'tela', null, true)],
      },
      { id: 'tela', titulo: 'Menos tempo de tela', partes: [P('Tela', 'tela'), P('Ler no lugar', 'read', 'soma', true)] },
      { id: 'diario', titulo: 'Escrever um diário', partes: [P('Escrever', 'habit'), P('Humor', 'mood', null, true)] },
    ],
  },
  {
    id: 'financas',
    titulo: 'Finanças',
    modelos: [
      {
        id: 'reserva',
        titulo: 'Reserva de emergência',
        partes: [P('Reserva de emergência', 'save'), P('Gastar menos', 'gastos', null, true)],
      },
      {
        id: 'dividas',
        titulo: 'Sair das dívidas',
        partes: [P('Quitar as dívidas', 'debt'), P('Gastar menos', 'gastos'), P('Renda extra', 'contador', null, true, 'R$')],
      },
      {
        id: 'compra',
        titulo: 'Juntar para uma compra grande',
        partes: [P('Juntar dinheiro', 'save'), P('Pesquisar e escolher', 'steps', null, true)],
      },
      {
        id: 'investir',
        titulo: 'Começar a investir',
        partes: [P('Aprender sobre investimentos', 'study'), P('Investir todo mês', 'save'), P('Primeiro aporte', 'marco', null, true)],
      },
      {
        id: 'orcamento',
        titulo: 'Viver dentro do orçamento',
        partes: [P('Gastos do mês', 'gastos'), P('Mercado dentro da verba', 'mercado'), P('Guardar o que sobrar', 'save', null, true)],
      },
    ],
  },
  {
    id: 'carreira',
    titulo: 'Carreira',
    modelos: [
      {
        id: 'emprego',
        titulo: 'Conseguir um emprego',
        partes: [P('Currículos enviados', 'contador', null, false, 'currículos'), P('Entrevistas', 'contador', null, false, 'entrevistas'), P('Portfólio', 'steps', null, true)],
      },
      {
        id: 'promocao',
        titulo: 'Ser promovido',
        partes: [P('Entregas do ano', 'steps'), P('Certificação', 'marco'), P('Conversas com o gestor', 'habit', null, true, undefined, POR_MES)],
      },
      {
        id: 'negocio',
        titulo: 'Abrir um negócio',
        partes: [P('Plano e abertura', 'steps'), P('Capital inicial', 'save'), P('Primeiros clientes', 'contador', null, true, 'clientes')],
      },
      {
        id: 'transicao',
        titulo: 'Mudar de área',
        partes: [P('Curso da área nova', 'study'), P('Projetos práticos', 'steps'), P('Reserva para a transição', 'save', null, true)],
      },
    ],
  },
  {
    id: 'aprender',
    titulo: 'Aprendizado',
    modelos: [
      {
        id: 'idioma',
        titulo: 'Aprender um idioma',
        partes: [
          P('Horas de estudo', 'study'),
          P('Nível', 'niveis'),
          P('Palavras aprendidas', 'contador', null, true, 'palavras'),
          P('Conversas', 'contador', null, true, 'conversas'),
        ],
      },
      {
        id: 'concurso',
        titulo: 'Passar numa prova',
        partes: [P('Horas de estudo', 'study'), P('Questões', 'contador', null, false, 'questões'), P('Nota nos simulados', 'number', null, true, 'pontos')],
      },
      {
        id: 'livros',
        titulo: 'Ler mais livros no ano',
        partes: [P('Livros terminados', 'read'), P('Páginas', 'read', 'soma', true)],
      },
      { id: 'curso', titulo: 'Terminar um curso', partes: [P('Aulas', 'steps'), P('Horas de estudo', 'study', null, true)] },
      {
        id: 'instrumento',
        titulo: 'Tocar um instrumento',
        partes: [P('Prática', 'habit'), P('Músicas aprendidas', 'contador', null, true, 'músicas')],
      },
    ],
  },
  {
    id: 'relacoes',
    titulo: 'Família e relações',
    modelos: [
      {
        id: 'evento',
        titulo: 'Preparar um grande evento',
        partes: [P('Juntar dinheiro', 'save'), P('Preparativos', 'steps'), P('Convidados confirmados', 'contador', null, true, 'pessoas')],
      },
      {
        id: 'presenca',
        titulo: 'Mais tempo com quem importa',
        partes: [P('Encontros ou ligações', 'habit'), P('Um programa por mês', 'habit', null, true, undefined, POR_MES)],
      },
      {
        id: 'bebe',
        titulo: 'Chegada de um bebê',
        partes: [P('Enxoval e quarto', 'steps'), P('Juntar dinheiro', 'save'), P('Consultas do pré-natal', 'contador', null, true, 'consultas')],
      },
      { id: 'pet', titulo: 'Adotar um pet', partes: [P('Preparar a casa', 'steps'), P('Reserva para o pet', 'save', null, true)] },
    ],
  },
  {
    id: 'casa',
    titulo: 'Casa',
    modelos: [
      {
        id: 'imovel',
        titulo: 'Comprar um imóvel',
        partes: [P('Entrada', 'save'), P('Documentos e financiamento', 'steps'), P('Imóveis visitados', 'contador', null, true, 'imóveis')],
      },
      {
        id: 'reforma',
        titulo: 'Reformar',
        partes: [P('Juntar para a obra', 'save'), P('Etapas da obra', 'steps'), P('Orçamentos pedidos', 'contador', null, true, 'orçamentos')],
      },
      {
        id: 'organizada',
        titulo: 'Casa organizada',
        partes: [P('Tarefas da casa em dia', 'tasks'), P('Destralhar cômodo por cômodo', 'steps', null, true)],
      },
      {
        id: 'mudanca',
        titulo: 'Fazer uma mudança',
        partes: [P('Mudança', 'steps'), P('Dia da mudança', 'tarefa'), P('Juntar para a mudança', 'save', null, true)],
      },
    ],
  },
  {
    id: 'lazer',
    titulo: 'Lazer e experiências',
    modelos: [
      {
        id: 'viagem',
        titulo: 'Fazer uma viagem',
        partes: [P('Juntar dinheiro', 'save'), P('Roteiro e reservas', 'steps'), P('Passaporte e documentos', 'marco', null, true)],
      },
      {
        id: 'hobby',
        titulo: 'Começar um hobby',
        partes: [P('Praticar', 'habit'), P('Comprar o necessário', 'save', null, true)],
      },
      {
        id: 'projeto',
        titulo: 'Tirar um projeto do papel',
        partes: [P('Etapas do projeto', 'steps'), P('Horas dedicadas', 'contador', null, false, 'h'), P('Lançamento', 'marco', null, true)],
      },
      {
        id: 'lista',
        titulo: 'Lista de coisas para viver',
        partes: [P('Experiências', 'steps'), P('Juntar para elas', 'save', null, true)],
      },
    ],
  },
];
export const MODELOS = CATEGORIAS.flatMap(c => c.modelos);

/* a trilha de cada modelo (Gus, 31/10: a meta é um passo a passo): o nome de cada passo, na ordem, e as partes (pelo índice) que
   moram nele. O que vem antes é o que destrava o resto (juntar o dinheiro, os documentos), e o resultado fica no fim */
export const PASSOS_DO_MODELO: Record<string, [string, number[]][]> = {
  peso: [['Montar a rotina', [1, 2, 3, 4]], ['Chegar ao peso', [0]]],
  comer: [['Planejar as refeições', [2]], ['Comer bem todo dia', [0, 1]]],
  forca: [['Treinar com constância', [0, 2]], ['Aumentar a carga', [1]]],
  prova: [['Fazer a inscrição', [2]], ['Pegar o ritmo', [0, 3]], ['Treino longo', [1]]],
  sono: [['Preparar a noite', [1, 2]], ['Dormir bem', [0]]],
  largar: [['Segurar a vontade', [2]], ['Ficar sem', [0, 1]]],
  checkup: [['Marcar o check-up', [0]], ['Exames e consultas', [1]], ['Manter o cuidado', [2]]],
  meditar: [['Meditar todo dia', [0, 1]]],
  humor: [['Cuidar da rotina', [1, 2, 3]], ['Sentir a diferença', [0]]],
  tela: [['Trocar a tela por outra coisa', [1]], ['Menos tela', [0]]],
  diario: [['Escrever', [0, 1]]],
  reserva: [['Gastar menos', [1]], ['Juntar a reserva', [0]]],
  dividas: [['Organizar os gastos', [1, 2]], ['Quitar', [0]]],
  compra: [['Pesquisar e escolher', [1]], ['Juntar o dinheiro', [0]]],
  investir: [['Aprender o básico', [0]], ['Primeiro aporte', [2]], ['Investir todo mês', [1]]],
  orcamento: [['Controlar os gastos', [0, 1]], ['Guardar o que sobrar', [2]]],
  emprego: [['Preparar o portfólio', [2]], ['Enviar currículos', [0]], ['Fazer entrevistas', [1]]],
  promocao: [['Combinar com o gestor', [2]], ['Tirar a certificação', [1]], ['Fazer as entregas', [0]]],
  negocio: [['Juntar o capital', [1]], ['Planejar e abrir', [0]], ['Primeiros clientes', [2]]],
  transicao: [['Juntar a reserva', [2]], ['Estudar a área nova', [0]], ['Fazer projetos práticos', [1]]],
  idioma: [['Estudar com constância', [0, 2]], ['Praticar a conversa', [3]], ['Subir de nível', [1]]],
  concurso: [['Estudar o conteúdo', [0]], ['Resolver questões', [1]], ['Fazer simulados', [2]]],
  livros: [['Ler', [0, 1]]],
  curso: [['Fazer as aulas', [0, 1]]],
  instrumento: [['Praticar', [0]], ['Aprender músicas', [1]]],
  evento: [['Juntar o dinheiro', [0]], ['Preparativos', [1]], ['Confirmar os convidados', [2]]],
  presenca: [['Estar junto', [0, 1]]],
  bebe: [['Juntar o dinheiro', [1]], ['Pré-natal', [2]], ['Enxoval e quarto', [0]]],
  pet: [['Juntar a reserva', [1]], ['Preparar a casa', [0]]],
  imovel: [['Juntar a entrada', [0]], ['Visitar imóveis', [2]], ['Documentos e financiamento', [1]]],
  reforma: [['Juntar para a obra', [0]], ['Pedir orçamentos', [2]], ['Fazer a obra', [1]]],
  organizada: [['Destralhar', [1]], ['Manter em dia', [0]]],
  mudanca: [['Juntar para a mudança', [2]], ['Preparar a mudança', [0]], ['Dia da mudança', [1]]],
  viagem: [['Tirar os documentos', [2]], ['Juntar o dinheiro', [0]], ['Roteiro e reservas', [1]]],
  hobby: [['Comprar o necessário', [1]], ['Praticar', [0]]],
  projeto: [['Tirar do papel', [0, 1]], ['Lançar', [2]]],
  lista: [['Juntar para elas', [1]], ['Viver as experiências', [0]]],
};

/* sugeridos para você: os modelos que combinam com o que a pessoa já usa (os tipos dos hábitos dela e os objetivos de Dinheiro),
   os que mais partes ligam primeiro; sem nada, os mais escolhidos */
export function sugeridos(kinds: string[], max = 3) {
  const tem = new Set(kinds);
  const nota = (m: Modelo) => m.partes.filter(p => !p.extra && tem.has(p.liga)).length;
  const comum = ['reserva', 'peso', 'idioma', 'livros'];
  const ordem = (id: string) => (comum.includes(id) ? comum.indexOf(id) : comum.length);
  return [...MODELOS]
    .map(m => ({ m, n: nota(m) }))
    .sort((a, b) => b.n - a.n || ordem(a.m.id) - ordem(b.m.id))
    .slice(0, max)
    .map(x => ({ ...x.m, ligadas: x.n }));
}


/* a data da meta, falada: "até dez/2027 · faltam 14 meses" (ou dias, no último mês) */
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export function quandoDaMeta(due: string | null, hoje: string) {
  if (!due) return null;
  const ate = `até ${MES[Number(due.slice(5, 7)) - 1]}/${due.slice(0, 4)}`;
  const meses = (Number(due.slice(0, 4)) - Number(hoje.slice(0, 4))) * 12 + Number(due.slice(5, 7)) - Number(hoje.slice(5, 7));
  const dias = diasEntre(hoje, due);
  if (dias < 0) return { ate, falta: 'passou da data' };
  return { ate, falta: meses >= 2 ? `faltam ${meses} meses` : dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias` };
}

/* o que existia até um dia (para o % das semanas passadas): os registros, os lançamentos, as tarefas feitas e os marcos */
export function fontesAte(f: Fontes, ate: string): Fontes {
  return {
    ...f,
    entradas: f.entradas.filter(e => e.on_day <= ate),
    lancamentos: f.lancamentos.filter(l => l.on_day <= ate),
    conclusoes: f.conclusoes.filter(c => c.completed_at.slice(0, 10) <= ate),
    pagamentos: f.pagamentos.filter(p => (p.paid_on ?? p.month) <= ate),
  };
}
const marcosAte = (m: Habito, ate: string): Habito => ({
  ...m,
  cfg: { ...(m.cfg as CfgMeta), partes: partesDe(m).map(p => (p.k === 'marco' && p.feito && p.feito > ate ? { ...p, feito: null } : p)) },
});

/* onde deveria estar hoje, numa linha reta do começo da meta (0%) até a data (100%) */
export function ideal(m: Habito, dia: string) {
  if (!m.due) return null;
  const ini = m.created_at.slice(0, 10),
    tot = diasEntre(ini, m.due);
  return tot > 0 ? Math.max(0, Math.min(1, diasEntre(ini, dia) / tot)) : 1;
}

/* o ritmo ao longo dos dias (Gus, 30/10: "ver o progresso ou a perda de ritmo"): o % de cada semana desde o começo (até 12) e a
   linha ideal; por parte, se está no ritmo, adiantada ou perdendo ritmo (parada há 14 dias ou mais, ou 10 pontos abaixo do ideal) */
export type EstadoRitmo = 'adiantada' | 'no ritmo' | 'perdendo ritmo' | 'feita';
export function ritmoDaMeta(m: Habito, f: Fontes, hoje: string) {
  const ini = m.created_at.slice(0, 10);
  const semanas = Math.min(12, Math.max(1, Math.ceil(diasEntre(ini, hoje) / 7)));
  const pontos = Array.from({ length: semanas + 1 }, (_, i) => {
    const dia = i === semanas ? hoje : somarDias(hoje, -7 * (semanas - i));
    const d = dia < ini ? ini : dia;
    return { dia: d, v: progressoDaMeta(marcosAte(m, d), fontesAte(f, d), d).pct, ideal: ideal(m, d) };
  });
  const id = ideal(m, hoje);
  const quinze = somarDias(hoje, -14);
  const antes = progressoDaMeta(marcosAte(m, quinze), fontesAte(f, quinze), quinze);
  const partes = progressoDaMeta(m, f, hoje).partes.map(x => {
    const velho = antes.partes.find(y => y.p.k === x.p.k && y.p.id === x.p.id)?.pct ?? 0;
    const parada = x.pct < 1 && x.pct - velho < 0.005 && x.p.k !== 'marco';
    const estado: EstadoRitmo =
      x.pct >= 1 ? 'feita' : parada || (id != null && x.pct < id - 0.1) ? 'perdendo ritmo' : id != null && x.pct > id + 0.1 ? 'adiantada' : 'no ritmo';
    return { ...x, estado, parada, ganho: x.pct - velho };
  });
  const agora = pontos[pontos.length - 1].v;
  /* a previsão: no ritmo das últimas semanas, quando chega a 100% */
  const k = Math.min(4, pontos.length - 1),
    porSemana = k ? (agora - pontos[pontos.length - 1 - k].v) / k : 0;
  const semanasFalta = porSemana > 0 ? Math.ceil((1 - agora) / porSemana) : null;
  return { pontos, ideal: id, partes, porSemana, chegada: semanasFalta != null ? somarDias(hoje, semanasFalta * 7) : null };
}

/* ---------- o ritmo à vista (curadoria 31/10, ideias do Strides e do YNAB) ----------
   Strides: a linha do ritmo ("onde você deveria estar hoje") em cada barra, verde no ritmo e vermelho atrás.
   YNAB: o alvo vira "quanto por mês" até a data, o número que diz o que fazer agora.
   estadoDaMeta: o geral contra o ideal de hoje (com folga de 5 pontos); passoDaParte: quanto falta por semana (ou por mês, no dinheiro) */
export type Estado = 'feita' | 'adiantada' | 'no ritmo' | 'atrás' | 'sem data';
export function estadoDaMeta(m: Habito, f: Fontes, hoje = hojeStr()) {
  const P = progressoDaMeta(m, f, hoje);
  const id = ideal(m, hoje);
  const estado: Estado = P.pct >= 1 ? 'feita' : id == null ? 'sem data' : P.pct < id - 0.05 ? 'atrás' : P.pct > id + 0.1 ? 'adiantada' : 'no ritmo';
  /* o próximo passo: o marco ou a tarefa a fazer, na ordem da lista; sem eles, a parte mais atrás */
  const prox =
    P.partes.find(x => (x.p.k === 'marco' || x.p.k === 'tarefa') && x.pct < 1) ?? P.partes.filter(x => x.pct < 1).sort((a, b) => a.pct - b.pct)[0] ?? null;
  /* o passo da trilha em que a pessoa está, e qual é na conta (2 de 5) */
  const T = agrupar(m, P.partes);
  const i = T.findIndex(x => x.estado === 'agora');
  return { ...P, ideal: id, estado, prox, agora: i >= 0 ? { passo: T[i], n: i + 1, de: T.length } : null };
}
export const NOME_DO_ESTADO: Record<Estado, string> = {
  feita: 'Concluída',
  adiantada: 'Adiantada',
  'no ritmo': 'No ritmo',
  atrás: 'Atrás do ritmo',
  'sem data': 'Sem data',
};

/* a frase da capa (Gus, 01/11: "o ideal hoje é 0%" não diz nada): o estado em palavras; o número do ideal só quando a pessoa
   está atrás, que é quando ele diz aonde chegar */
export function fraseDoRitmo(E: { estado: Estado; ideal: number | null }) {
  if (E.estado === 'sem data') return 'Dê uma data para ver o ritmo.';
  if (E.estado === 'feita') return 'Meta concluída!';
  if (E.estado === 'adiantada') return 'Adiantada: à frente do ritmo para a data';
  if (E.estado === 'no ritmo') return 'No ritmo para chegar na data';
  return `Atrás do ritmo: o ideal hoje seria ${Math.round((E.ideal ?? 0) * 100)}%`;
}

/* de quem é a meta, nas palavras das fichas da lista (Gus, 01/11: "não mostra qual é qual"); morando sozinho, nada */
export const deQuemE = (m: { private?: boolean | null }, junto: boolean) => (junto ? (m.private ? 'Pessoal' : 'Da casa') : null);

export function passoDaParte(x: LeituraParte, due: string | null, hoje = hojeStr()): string | null {
  if (!x.n || !due || x.pct >= 1) return null;
  const falta = x.n.alvo - x.n.feito,
    dias = diasEntre(hoje, due);
  if (falta <= 0 || dias <= 0) return null;
  if (x.n.dinheiro) return `${reais(Math.ceil(falta / Math.max(1, Math.round(dias / 30.4))))} por mês`;
  const v = falta / Math.max(1, dias / 7);
  /* dias não passam de 7 por semana: aí o ritmo é "todo dia" */
  if (x.n.un === 'dias') return v > 7 ? 'todo dia' : `${Math.ceil(v)} ${Math.ceil(v) === 1 ? 'dia' : 'dias'} por semana`;
  /* menos de 1 por semana fica estranho ("0,9 livro"): aí vira por mês */
  const [q, por] = v < 1 ? [falta / Math.max(1, dias / 30.4), 'mês'] : [v, 'semana'];
  return `${num(q < 10 ? Math.ceil(q * 10) / 10 : Math.ceil(q))}${x.n.un ? ' ' + x.n.un : ''} por ${por}`;
}

/* o que a meta já decidiu e o formulário de cada parte copiou ao abrir (Gus, 01/11: "se eu volto e mudo algo antes de criar, as
   contas se atualizam?"): a data vira o prazo do objetivo e o "Quem faz" do passo vai para a tarefa. Mudou na meta depois de
   montar a parte, o rascunho segue junto, a não ser que a pessoa tenha mudado aquele campo no formulário dela */
export type Combinado = { due: string | null; quem: (passo?: string) => string | null };
export function seguirAMeta<T extends { passo?: string; rascunho?: Rascunho | null }>(ps: T[], antes: Combinado, depois: Combinado): T[] {
  return ps.map(p => {
    const r = p.rascunho;
    if (!r) return p;
    let novo = r;
    if (r.objetivo && r.objetivo.prazo === antes.due && antes.due !== depois.due) novo = { ...novo, objetivo: { ...r.objetivo, prazo: depois.due } };
    const qa = antes.quem(p.passo),
      qd = depois.quem(p.passo);
    if (r.tarefa && qa !== qd) {
      const igual = qa ? !r.tarefa.soEu && r.tarefa.quem === qa : r.tarefa.soEu;
      if (igual) novo = { ...novo, tarefa: { ...r.tarefa, ...(qd ? { soEu: false, quem: qd } : { soEu: true }) } };
    }
    return novo === r ? p : { ...p, rascunho: novo };
  });
}

/* ---------- criar a meta pelo modelo ---------- */
/* o que a pessoa montou no formulário completo do tipo (curadoria 31/10: "abra as páginas completas de cada parte"): o do hábito
   (os mesmos campos de Eu › Novo hábito), o do objetivo de Dinheiro, o da tarefa e as etapas do projeto. Fica guardado até
   "Criar meta", que cria tudo de uma vez, com um Desfazer só; agenda: o "Pôr em Tarefas" do treino, da corrida e do estudo */
export type Rascunho = {
  habito?: FormHabito;
  /* a Dieta montada (as refeições): a linha pronta, como o formulário dela grava */
  dieta?: Record<string, unknown>;
  agenda?: boolean;
  objetivo?: FormObjetivo;
  tarefa?: FormTarefa;
  etapas?: string[];
};
/* a parte montada na tela do modelo: usa o que já existe (usa) ou cria um novo na aba dele; junto: usa o mesmo hábito novo de
   outra parte da meta (Treino e Carga máxima, Dias sem e O que sobrou no bolso); form: o que o modelo já sabe do formulário */
export type ParteNova = {
  t: string;
  liga: string;
  como: string;
  alvo: number | null;
  un: string;
  usa: { k: TipoParte; id: string } | null;
  rascunho?: Rascunho | null;
  junto?: boolean;
  form?: Record<string, unknown>;
  peso?: number;
  passo?: string;
};

/* o que se cria para a parte nova, e onde ela aparece: Dinheiro (objetivo), Tarefas › Projetos (projeto), Eu (hábito) ou só na meta
   (marco). Gastos e mercado só leem Dinheiro e Compras; a tela vira um peso e medidas em minutos, com o máximo por dia; a dieta,
   uma Dieta com as refeições para montar (Gus, 31/10); o contador, um de somar. O "limite" antigo continua um hábito de marcar o dia */
export function destinoDa(liga: string): { k: TipoParte; kind?: string } {
  if (liga === 'save' || liga === 'debt') return { k: 'objetivo', kind: liga };
  if (liga === 'steps' || liga === 'niveis') return { k: 'projeto', kind: 'steps' };
  if (liga === 'marco') return { k: 'marco' };
  if (liga === 'tarefa') return { k: 'tarefa' };
  if (liga === 'conta') return { k: 'conta' };
  if (liga === 'gastos' || liga === 'mercado') return { k: 'dinheiro' };
  if (liga === 'contador') return { k: 'habito', kind: 'count' };
  if (liga === 'tela') return { k: 'habito', kind: 'number' };
  if (liga === 'limite') return { k: 'habito', kind: 'habit' };
  return { k: 'habito', kind: liga };
}
/* o formulário do hábito que nasce de uma parte, além dos valores comuns do pronto: o peso e o contar levam o alvo da parte (sem
   ele, nascem sem alvo; o peso começa no primeiro número anotado) e a unidade; o estudo tem a parte como a matéria. Sem isso, o
   pronto pedia o que a meta não sabe e a parte virava um hábito de marcar o dia, sem as métricas dela (o "Peso", Gus 31/10) */
export function formDaParte(kind: string, p: Pick<ParteNova, 't' | 'alvo' | 'un'> & { liga?: string }): Record<string, unknown> {
  const t = p.t.trim();
  if (kind === 'number')
    return { daMeta: true, target: p.alvo != null ? String(p.alvo) : '', start: '', unit: p.un.trim() || (p.liga === 'tela' ? 'min' : /peso|kg|quilo/i.test(t) ? 'kg' : '') };
  if (kind === 'count') return { daMeta: true, target: p.alvo && p.alvo > 0 ? String(p.alvo) : '', unit: p.un.trim() };
  if (kind === 'study') return { subj: [{ n: t.slice(0, 40) }] };
  return {};
}
/* os hábitos prontos que duas partes da mesma meta dividem (cada parte lê uma medida dele); o contador e o hábito do seu jeito
   não: "Currículos" e "Entrevistas" são dois contadores */
export const DIVIDE = (liga: string) => destinoDa(liga).k === 'habito' && !['contador', 'count', 'habit', 'number', 'tela', 'limite', 'tasks'].includes(liga);
/* a escada de níveis vira as etapas do projeto (A1 a C2, a régua dos idiomas) */
export const NIVEIS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

/* até quando: as opções da janela e a data que cada uma dá */
export const PRAZOS: [string, string][] = [
  ['3', 'Em 3 meses'],
  ['6', 'Em 6 meses'],
  ['12', 'Em 1 ano'],
  ['24', 'Em 2 anos'],
  ['0', 'Sem data'],
];
/* a data final que a pessoa escreve (Gus, 31/10: além de 3 meses, 1 ano…): "15/07/2027" → o dia, ou a frase do erro */
export function lerDataFinal(t: string, hoje: string): { due: string } | { erro: string } {
  const d = lerData(t);
  if (!d)
    return { erro: /^\s*\d{1,2}[/.-]\d{1,2}[/.-](\d{2}|\d{4})\s*$/.test(t) ? 'Essa data não existe: confira o dia e o mês.' : 'Escreva a data como 15/07/2027.' };
  if (d <= hoje) return { erro: 'Escolha uma data depois de hoje.' };
  return { due: d };
}
export const mostrarDataFinal = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
/* a opção da data escrita, depois dos prazos prontos */
export const DATA_FINAL: [string, string] = ['data', 'Escolher a data'];

export function prazoDe(meses: string, hoje: string) {
  const n = Number(meses);
  if (!n) return null;
  const d = new Date(+hoje.slice(0, 4), +hoje.slice(5, 7) - 1 + n, 1);
  /* o mesmo dia, ou o último do mês quando ele não tem esse dia (31/01 + 1 mês = 28/02) */
  const fim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(Math.min(+hoje.slice(8, 10), fim)).padStart(2, '0')}`;
}

/* confere antes de criar: o nome da meta, pelo menos uma parte e o nome de cada parte; o erro volta com o campo */
export function conferirMeta(titulo: string, partes: ParteNova[], passos = 0): { campo: string; frase: string } | null {
  if (!titulo.trim()) return { campo: 'titulo', frase: 'Dê um nome à meta, como “Morar fora”.' };
  /* com passos, a meta pode nascer sem itens: o passo sem item se marca quando a pessoa fizer */
  if (!partes.length && !passos) return { campo: 'partes', frase: 'Ligue pelo menos uma parte.' };
  const i = partes.findIndex(p => !p.t.trim());
  if (i >= 0) return { campo: 'partes', frase: 'Uma parte está sem nome: toque nela e escreva um.' };
  /* o número que a parte compara: no objetivo novo (o valor), no máximo do mês e da tela, no alvo do peso e do contador e no
     quanto gastava (o bolso). Sem ele a parte nasce em 0% para sempre; a frase diz onde tocar */
  const nome = (p: ParteNova) => `“${p.t.trim()}”`;
  const dono = (p: ParteNova) => (p.junto ? (partes.find(x => x.liga === p.liga && !x.junto && !x.usa) ?? p) : p);
  for (const p of partes) {
    if (p.usa) continue;
    const r = dono(p).rascunho;
    if ((p.liga === 'save' || p.liga === 'debt') && !(p.alvo && p.alvo > 0) && !(r?.objetivo?.alvo && r.objetivo.alvo > 0))
      return { campo: 'partes', frase: `Diga quanto em ${nome(p)}: toque na parte e escreva o valor, como 5000.` };
    if ((p.liga === 'gastos' || p.liga === 'tela') && !(p.alvo && p.alvo > 0))
      return {
        campo: 'partes',
        frase: `Diga o máximo em ${nome(p)}: toque na parte e escreva, como ${p.liga === 'tela' ? '60 (minutos por dia)' : '3000 (reais por mês)'}.`,
      };
    const md = medidaDe(p.liga, p.como);
    if (md.alvo === 'parte' && !md.opcional && !(p.alvo && p.alvo > 0))
      return { campo: 'partes', frase: `Diga aonde quer chegar em ${nome(p)}: toque na parte e escreva, como ${md.ex}${md.un ? ` ${md.un}` : ''}.` };
    const alvoDoForm = Number(String(r?.habito?.target ?? p.form?.target ?? '').replace(',', '.')) > 0;
    if ((p.como === 'inicio' || (p.como === 'soma' && (p.liga === 'contador' || p.liga === 'count'))) && !(p.alvo && p.alvo > 0) && !alvoDoForm)
      return { campo: 'partes', frase: `Diga aonde quer chegar em ${nome(p)}: toque na parte e escreva o alvo.` };
    if (p.como === 'bolso' && !String(r?.habito?.qcost ?? '').trim())
      return { campo: 'partes', frase: `Diga quanto gastava por dia: toque em ${nome(dono(p))} e escreva, como 12,50.` };
  }
  return null;
}

/* ---------- excluir com o que está ligado (Gus, 31/10: "ao excluir uma meta ou hábito, aparece alguma mensagem?") ----------
   O que a meta usa e pode sair junto com ela: o hábito, o projeto, o objetivo, a tarefa e a conta que ainda existem.
   Fica (sai = false, com o porquê): o que outra meta também usa e o que outra pessoa criou (só quem criou muda).
   Marco e as partes de Dinheiro (o que saiu no mês, a verba) não são itens: somem com a meta. */
export type ItemLigado = { k: TipoParte; id: string; titulo: string; onde: string; sai: boolean; porque?: string };
const ONDE: Partial<Record<TipoParte, string>> = { habito: 'Pessoal', projeto: 'Tarefas', objetivo: 'Dinheiro', tarefa: 'Tarefas', conta: 'Dinheiro' };
export function itensDaMeta(m: Habito, metas: Habito[], f: Fontes, eu: string): ItemLigado[] {
  const outras = metas.filter(x => x.id !== m.id);
  const vistos = new Set<string>();
  return partesDe(m).flatMap(p => {
    if (p.k === 'marco' || p.k === 'dinheiro' || vistos.has(p.id)) return [];
    vistos.add(p.id);
    const x: { title: string; created_by?: string | null } | undefined =
      p.k === 'objetivo' ? f.objetivos.find(o => o.id === p.id)
      : p.k === 'tarefa' ? f.tarefas.find(t => t.id === p.id && t.status === 'open')
      : p.k === 'conta' ? f.contas.find(c => c.id === p.id && c.active !== false)
      : f.habitos.find(g => g.id === p.id);
    if (!x) return [];
    const outra = outras.find(o => partesDe(o).some(q => q.id === p.id));
    const deOutro = !!x.created_by && x.created_by !== eu;
    return [{
      k: p.k,
      id: p.id,
      titulo: x.title,
      onde: ONDE[p.k] ?? '',
      sai: !outra && !deOutro,
      ...(outra ? { porque: `também está em ${outra.title}` } : deOutro ? { porque: 'outra pessoa criou' } : {}),
    }];
  });
}

/* as metas que usam um item (o hábito, o projeto, o objetivo, a tarefa, a conta), para dizer ao excluir que ele sai delas */
export const metasDoItem = (id: string, metas: Habito[]) => metas.filter(m => partesDe(m).some(p => p.id === id));

/* "Ele sai da meta Correr 10 km." / "Ele sai das metas A e B." */
export function fraseDasMetas(ms: { title: string }[], ele = 'Ele') {
  if (!ms.length) return '';
  const nomes = ms.map(m => m.title);
  const lista = nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
  return `${ele} sai da${nomes.length === 1 ? ' meta' : 's metas'} ${lista}, que ${nomes.length === 1 ? 'segue' : 'seguem'} com o resto.`;
}

/* no aviso de excluir o item (o projeto, o objetivo, a tarefa, a conta): " · saiu da meta Correr 10 km" */
export function saiuDasMetas(id: string, habitos: Habito[]) {
  const ms = metasDoItem(id, habitos.filter(x => ehMeta(x) && x.status === 'active'));
  return ms.length ? ` · saiu da${ms.length === 1 ? ' meta' : 's metas'} ${ms.map(m => m.title).join(', ')}` : '';
}

/* "Como chegamos a X%" (curadoria 31/10): a parte de cada item no %, pela mesma conta da meta. Com passos, cada passo vale igual
   e, dentro dele, cada item vale o seu peso; o passo sem item conta pelo marcado (feito ou não). Antes, cada item valia igual
   à meta toda e a soma da janela não batia com o % (5% na capa, +9% na conta). */
export type LinhaDaConta = { chave: string; titulo: string; texto: string; pct: number; peso?: number; contrib: number };
export function contaDaMeta(m: Habito, f: Fontes, hoje = hojeStr()): { linhas: LinhaDaConta[]; pct: number } {
  const T = trilhaDaMeta(m, f, hoje);
  const total = T.reduce((s, x) => s + x.peso, 0) || 1;
  const linhas = T.flatMap((x): LinhaDaConta[] => {
    if (!x.itens.length) return [{ chave: `passo:${x.id}`, titulo: x.titulo, texto: x.pct >= 1 ? 'passo feito' : 'passo a fazer', pct: x.pct, contrib: (x.pct * x.peso) / total }];
    const sw = x.itens.reduce((s, y) => s + (y.p.peso ?? 1), 0) || 1;
    return x.itens.map(y => ({
      chave: y.p.k + y.p.id,
      titulo: y.titulo,
      texto: y.texto,
      pct: y.pct,
      peso: y.p.peso,
      contrib: ((y.pct * (y.p.peso ?? 1)) / sw) * (x.peso / total),
    }));
  });
  return { linhas, pct: T.reduce((s, x) => s + x.pct * x.peso, 0) / total };
}

/* ---------- a meta no Hoje (curadoria 01/11, aprovado pelo Gus; efeito de Zeigarnik) ----------
   a meta mais atrás do ritmo entra em "Para hoje" como uma linha com a próxima ação ("Comprar tênis de corrida", "meta Correr uma
   meia maratona"); fica fora quando a próxima ação já está na lista (a tarefa de hoje, o hábito do dia). Uma só, para o Hoje
   continuar curto; não entra na conta do Seu dia (é um lembrete, não uma obrigação do dia) */
export function metaNoHoje(metas: Habito[], f: Fontes, noHoje: Set<string>, eu: string, hoje = hojeStr()) {
  const xs = metas
    .filter(m => m.created_by === eu || !m.private)
    .map(m => ({ m, E: estadoDaMeta(m, f, hoje) }))
    .filter(x => x.E.estado === 'atrás' && x.E.prox && !noHoje.has(x.E.prox.p.id))
    .sort((a, b) => a.E.pct - (a.E.ideal ?? 0) - (b.E.pct - (b.E.ideal ?? 0)));
  const x = xs[0];
  if (!x || !x.E.prox) return null;
  return { id: `meta:${x.m.id}`, m: x.m, titulo: x.E.prox.titulo, detalhe: [`meta ${x.m.title}`] };
}
