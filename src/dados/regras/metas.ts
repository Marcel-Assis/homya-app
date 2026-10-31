/* Metas (proposta do Gus, 30/10): uma meta grande ("Morar fora") feita de partes que já existem no app (o objetivo de juntar
   dinheiro, um projeto com etapas, hábitos, uma tarefa) e de marcos que só a meta tem ("visto aprovado"). Cada parte sabe o
   próprio %; o da meta é a média, com peso igual (ou o peso da parte). Sem tela e sem rede. A meta mora em `goals`
   (kind 'meta'), com as partes em `cfg.partes`. */
import { brl, deYmd, diasEntre, hojeStr, mesChave, somarDias, somarMeses } from '@/lib/datas';

import { progresso as progressoGuardar, type Lancamento, type Objetivo } from './guardar';
import type { Entrada, Habito } from './habitos/base';
import type { Conclusao, Conta, Pagamento, Tarefa } from './hoje';
import { progressoDoProjeto } from './projetos';

/* dinheiro: lê o que já está em Dinheiro, sem criar nada (id 'gastos', o que saiu no mês; 'mercado', as compras do mês) */
export type TipoParte = 'objetivo' | 'projeto' | 'habito' | 'tarefa' | 'marco' | 'dinheiro';
/* alvo: o total até a data da meta (km, horas, treinos), nos hábitos; feito: o dia em que o marco foi marcado; como: como o hábito
   conta (soma, frequencia, media, recorde, inicio, sequencia, maximo); sem ele, o treino e o hábito contam os dias e o resto soma */
export type Parte = { k: TipoParte; id: string; t?: string; alvo?: number; un?: string; feito?: string | null; peso?: number; como?: string };
export type CfgMeta = { partes?: Parte[]; porque?: string };

export const ehMeta = (g: { kind: string }) => g.kind === 'meta';
export const partesDe = (m: Habito) => ((m.cfg as CfgMeta | null)?.partes ?? []) as Parte[];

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

export type LeituraParte = { p: Parte; titulo: string; onde: string; pct: number; texto: string; rota: string | null };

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
    };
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
  const como = p.como ?? (g.kind === 'gym' || g.kind === 'habit' ? 'frequencia' : g.kind === 'number' ? 'inicio' : 'soma');
  const alvo = p.alvo ?? (como === 'inicio' && g.target != null ? Number(g.target) : 0);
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
    /* parar de…: cada registro é uma recaída; conta os dias desde a última (ou desde que parou) */
    const ult = f.entradas.filter(e => e.goal_id === g.id && Number(e.amount) > 0).reduce((a, e) => (e.on_day > a ? e.on_day : a), '');
    feito = Math.max(0, diasEntre(ult || String((g.cfg as { since?: string } | null)?.since || g.created_at).slice(0, 10), hoje));
  } else if (como === 'sequencia')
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
  const peso = partes.reduce((s, x) => s + (x.p.peso ?? 1), 0);
  const pct = peso ? partes.reduce((s, x) => s + x.pct * (x.p.peso ?? 1), 0) / peso : 0;
  /* a parte que mais precisa de você: a mais atrasada que ainda não terminou */
  const foco = partes.filter(x => x.pct < 1).sort((a, b) => a.pct - b.pct)[0] ?? null;
  return { pct, partes, foco };
}

/* os modelos prontos (Gus, 30/10), num menu por área da vida (a Roda da Vida que o Griply e o Strides usam para separar metas),
   para a lista não ficar extensa. Cada modelo sugere as partes que quase sempre são necessárias (ligadas) e as que podem ajudar
   (desligadas); a pessoa só confirma. `liga` diz de onde a parte vem: um tipo de hábito (gym, run, study…), Dinheiro (save, debt,
   limite), um projeto (steps), as tarefas da casa (tasks), um marco, um contador ou uma escada de níveis */
export type ParteSugerida = { t: string; medida: string; liga: string; extra?: boolean };
export type Modelo = { id: string; titulo: string; partes: ParteSugerida[] };
export type Categoria = { id: string; titulo: string; modelos: Modelo[] };

const P = (t: string, medida: string, liga: string, extra = false): ParteSugerida => ({ t, medida, liga, extra });
export const CATEGORIAS: Categoria[] = [
  {
    id: 'saude',
    titulo: 'Saúde e corpo',
    modelos: [
      {
        id: 'peso',
        titulo: 'Chegar ao peso ideal',
        partes: [
          P('Peso', 'do início ao alvo', 'number'),
          P('Dieta', 'dias no plano', 'diet'),
          P('Exercício', 'treinos por semana', 'gym'),
          P('Beber água', 'dias no alvo', 'water', true),
          P('Sono', 'média de horas', 'sleep', true),
        ],
      },
      {
        id: 'forca',
        titulo: 'Ganhar força',
        partes: [P('Treino', 'treinos por semana', 'gym'), P('Carga máxima', 'melhor marca', 'gym'), P('Proteína em dia', 'dias no plano', 'diet', true)],
      },
      {
        id: 'prova',
        titulo: 'Completar uma prova de corrida',
        partes: [
          P('Quilômetros', 'km no total', 'run'),
          P('Melhor tempo', 'melhor marca', 'run'),
          P('Inscrição', 'marco', 'marco'),
          P('Treino de força', 'treinos por semana', 'gym', true),
        ],
      },
      {
        id: 'sono',
        titulo: 'Dormir melhor',
        partes: [
          P('Sono', 'média de horas', 'sleep'),
          P('Menos tela à noite', 'no máximo por dia', 'tela'),
          P('Respirar antes de dormir', 'dias seguidos', 'calm', true),
        ],
      },
      {
        id: 'largar',
        titulo: 'Largar um vício',
        partes: [
          P('Dias sem', 'sequência', 'quit'),
          P('O que sobrou no bolso', 'R$ até o alvo', 'save', true),
          P('Respirar na vontade', 'vezes', 'calm', true),
        ],
      },
    ],
  },
  {
    id: 'mente',
    titulo: 'Mente e bem-estar',
    modelos: [
      { id: 'meditar', titulo: 'Meditar todo dia', partes: [P('Meditar', 'dias seguidos', 'calm'), P('Minutos', 'minutos no total', 'calm', true)] },
      {
        id: 'humor',
        titulo: 'Menos ansiedade',
        partes: [
          P('Humor', 'média da semana', 'mood'),
          P('Respirar', 'vezes por semana', 'calm'),
          P('Sono', 'média de horas', 'sleep', true),
          P('Menos redes sociais', 'no máximo por dia', 'tela', true),
        ],
      },
      { id: 'tela', titulo: 'Menos tempo de tela', partes: [P('Tela', 'no máximo por dia', 'tela'), P('Ler no lugar', 'páginas no total', 'read', true)] },
      { id: 'diario', titulo: 'Escrever um diário', partes: [P('Escrever', 'dias por semana', 'contador'), P('Humor', 'média da semana', 'mood', true)] },
    ],
  },
  {
    id: 'financas',
    titulo: 'Finanças',
    modelos: [
      {
        id: 'reserva',
        titulo: 'Reserva de emergência',
        partes: [P('Juntar 6 meses de custo', 'R$ até o alvo', 'save'), P('Gastar menos', 'no máximo por mês', 'gastos', true)],
      },
      {
        id: 'dividas',
        titulo: 'Sair das dívidas',
        partes: [
          P('Quitar as dívidas', 'R$ até zerar', 'debt'),
          P('Gastar menos', 'no máximo por mês', 'gastos'),
          P('Renda extra', 'R$ somados', 'contador', true),
        ],
      },
      {
        id: 'compra',
        titulo: 'Juntar para uma compra grande',
        partes: [P('Juntar dinheiro', 'R$ até o alvo', 'save'), P('Pesquisar e escolher', 'etapas', 'steps', true)],
      },
      {
        id: 'investir',
        titulo: 'Começar a investir',
        partes: [
          P('Aprender sobre investimentos', 'horas ou aulas', 'study'),
          P('Aportar todo mês', 'meses no ritmo', 'save'),
          P('Primeiro aporte', 'marco', 'marco', true),
        ],
      },
      {
        id: 'orcamento',
        titulo: 'Viver dentro do orçamento',
        partes: [
          P('Gastos do mês', 'no máximo por mês', 'gastos'),
          P('Mercado dentro da verba', 'meses dentro', 'mercado'),
          P('Contas em dia', 'meses sem atraso', 'contador', true),
        ],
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
        partes: [
          P('Currículos enviados', 'currículos', 'contador'),
          P('Entrevistas', 'entrevistas feitas', 'contador'),
          P('Portfólio', 'etapas', 'steps', true),
        ],
      },
      {
        id: 'promocao',
        titulo: 'Ser promovido',
        partes: [P('Entregas do ano', 'etapas', 'steps'), P('Certificação', 'marco', 'marco'), P('Conversas com o gestor', 'vezes por mês', 'contador', true)],
      },
      {
        id: 'negocio',
        titulo: 'Abrir um negócio',
        partes: [
          P('Plano e abertura', 'etapas', 'steps'),
          P('Capital inicial', 'R$ até o alvo', 'save'),
          P('Primeiros clientes', 'clientes', 'contador', true),
        ],
      },
      {
        id: 'transicao',
        titulo: 'Mudar de área',
        partes: [
          P('Curso da área nova', 'aulas ou horas', 'study'),
          P('Projetos práticos', 'etapas', 'steps'),
          P('Reserva para a transição', 'R$ até o alvo', 'save', true),
        ],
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
          P('Palavras aprendidas', 'palavras no total', 'study'),
          P('Horas de estudo', 'horas no total', 'study'),
          P('Nível', 'A1 a C2', 'niveis'),
          P('Conversas', 'conversas', 'contador', true),
        ],
      },
      {
        id: 'concurso',
        titulo: 'Passar numa prova',
        partes: [
          P('Horas de estudo', 'horas no total', 'study'),
          P('Questões', 'questões feitas', 'study'),
          P('Simulados', 'nota do início ao alvo', 'number', true),
        ],
      },
      {
        id: 'livros',
        titulo: 'Ler mais livros no ano',
        partes: [P('Livros terminados', 'livros no total', 'read'), P('Páginas', 'páginas no total', 'read', true)],
      },
      { id: 'curso', titulo: 'Terminar um curso', partes: [P('Aulas', 'etapas', 'steps'), P('Horas de estudo', 'horas por semana', 'study', true)] },
      {
        id: 'instrumento',
        titulo: 'Tocar um instrumento',
        partes: [P('Prática', 'minutos no total', 'contador'), P('Músicas aprendidas', 'músicas', 'contador', true)],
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
        partes: [P('Juntar dinheiro', 'R$ até o alvo', 'save'), P('Preparativos', 'etapas', 'steps'), P('Convidados confirmados', 'pessoas', 'contador', true)],
      },
      {
        id: 'presenca',
        titulo: 'Mais tempo com quem importa',
        partes: [P('Encontros ou ligações', 'vezes por semana', 'contador'), P('Um programa por mês', 'meses no ritmo', 'contador', true)],
      },
      {
        id: 'bebe',
        titulo: 'Chegada de um bebê',
        partes: [P('Enxoval e quarto', 'etapas', 'steps'), P('Juntar dinheiro', 'R$ até o alvo', 'save'), P('Consultas', 'consultas', 'contador', true)],
      },
      { id: 'pet', titulo: 'Adotar um pet', partes: [P('Preparar a casa', 'etapas', 'steps'), P('Reserva para o pet', 'R$ até o alvo', 'save', true)] },
    ],
  },
  {
    id: 'casa',
    titulo: 'Casa',
    modelos: [
      {
        id: 'imovel',
        titulo: 'Comprar um imóvel',
        partes: [
          P('Entrada', 'R$ até o alvo', 'save'),
          P('Documentos e financiamento', 'etapas', 'steps'),
          P('Imóveis visitados', 'imóveis', 'contador', true),
        ],
      },
      {
        id: 'reforma',
        titulo: 'Reformar',
        partes: [
          P('Juntar para a obra', 'R$ até o alvo', 'save'),
          P('Etapas da obra', 'etapas', 'steps'),
          P('Orçamentos', 'orçamentos pedidos', 'contador', true),
        ],
      },
      {
        id: 'organizada',
        titulo: 'Casa organizada',
        partes: [P('Tarefas da casa em dia', 'semanas no ritmo', 'tasks'), P('Destralhar cômodo por cômodo', 'etapas', 'steps', true)],
      },
      { id: 'mudanca', titulo: 'Fazer uma mudança', partes: [P('Mudança', 'etapas', 'steps'), P('Juntar para a mudança', 'R$ até o alvo', 'save', true)] },
    ],
  },
  {
    id: 'lazer',
    titulo: 'Lazer e experiências',
    modelos: [
      {
        id: 'viagem',
        titulo: 'Fazer uma viagem',
        partes: [P('Juntar dinheiro', 'R$ até o alvo', 'save'), P('Roteiro e reservas', 'etapas', 'steps'), P('Documentos', 'marco', 'marco', true)],
      },
      {
        id: 'hobby',
        titulo: 'Começar um hobby',
        partes: [P('Praticar', 'vezes por semana', 'contador'), P('Comprar o necessário', 'R$ até o alvo', 'save', true)],
      },
      {
        id: 'projeto',
        titulo: 'Tirar um projeto do papel',
        partes: [P('Etapas do projeto', 'etapas', 'steps'), P('Horas dedicadas', 'horas por semana', 'contador'), P('Lançamento', 'marco', 'marco', true)],
      },
      {
        id: 'lista',
        titulo: 'Lista de coisas para viver',
        partes: [P('Experiências', 'etapas', 'steps'), P('Juntar para elas', 'R$ até o alvo', 'save', true)],
      },
    ],
  },
];
export const MODELOS = CATEGORIAS.flatMap(c => c.modelos);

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

/* a trilha: as paradas que terminam (marcos, etapas do projeto, o dinheiro a cada 25%) na ordem do caminho */
export type Parada = { titulo: string; feito: boolean; onde: string };
export function trilhaDaMeta(m: Habito, f: Fontes): Parada[] {
  const out: Parada[] = [];
  for (const x of progressoDaMeta(m, f).partes) {
    if (x.p.k === 'objetivo' || x.p.k === 'habito')
      [0.25, 0.5, 0.75, 1].forEach(q => out.push({ titulo: `${x.titulo}: ${Math.round(q * 100)}%`, feito: x.pct >= q, onde: x.onde }));
    else if (x.p.k === 'projeto') {
      const g = f.habitos.find(h => h.id === x.p.id)!;
      progressoDoProjeto(g, f.entradas, f.conclusoes).etapas.forEach(e => out.push({ titulo: e.x.t, feito: !!e.st, onde: x.titulo }));
    } else out.push({ titulo: x.titulo, feito: x.pct >= 1, onde: x.onde });
  }
  /* o que já foi feito vem antes, como num caminho que se percorre */
  return [...out.filter(x => x.feito), ...out.filter(x => !x.feito)];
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

/* ---------- criar a meta pelo modelo ---------- */
/* a parte montada na tela do modelo: usa o que já existe (usa) ou cria um novo na aba dele */
export type ParteNova = { t: string; liga: string; como: string; alvo: number | null; un: string; usa: { k: TipoParte; id: string } | null };

/* o que se cria para a parte nova, e onde ela aparece: Dinheiro (objetivo), Tarefas › Projetos (projeto), Eu (hábito) ou só na meta
   (marco). Gastos e mercado só leem Dinheiro e Compras; a tela vira um peso e medidas em minutos, com o máximo por dia; a dieta,
   uma Dieta com as refeições para montar (Gus, 31/10); o contador, um de somar. O "limite" antigo continua um hábito de marcar o dia */
export function destinoDa(liga: string): { k: TipoParte; kind?: string } {
  if (liga === 'save' || liga === 'debt') return { k: 'objetivo', kind: liga };
  if (liga === 'steps' || liga === 'niveis') return { k: 'projeto', kind: 'steps' };
  if (liga === 'marco') return { k: 'marco' };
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
export function prazoDe(meses: string, hoje: string) {
  const n = Number(meses);
  if (!n) return null;
  const d = new Date(+hoje.slice(0, 4), +hoje.slice(5, 7) - 1 + n, 1);
  /* o mesmo dia, ou o último do mês quando ele não tem esse dia (31/01 + 1 mês = 28/02) */
  const fim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(Math.min(+hoje.slice(8, 10), fim)).padStart(2, '0')}`;
}

/* confere antes de criar: o nome da meta, pelo menos uma parte e o nome de cada parte; o erro volta com o campo */
export function conferirMeta(titulo: string, partes: ParteNova[]): { campo: string; frase: string } | null {
  if (!titulo.trim()) return { campo: 'titulo', frase: 'Dê um nome à meta, como “Morar fora”.' };
  if (!partes.length) return { campo: 'partes', frase: 'Ligue pelo menos uma parte.' };
  const i = partes.findIndex(p => !p.t.trim());
  if (i >= 0) return { campo: 'partes', frase: 'Uma parte está sem nome: toque nela e escreva um.' };
  /* o dinheiro novo precisa do valor: sem ele, o objetivo nasce em 0% para sempre */
  const din = partes.find(p => !p.usa && (p.liga === 'save' || p.liga === 'debt') && !(p.alvo && p.alvo > 0));
  if (din) return { campo: 'partes', frase: `Diga quanto em “${din.t.trim()}”: toque na parte e escreva o alvo, como 5000.` };
  /* o máximo do mês (gastos) e o da tela: sem ele, a parte não tem com o que comparar */
  const max = partes.find(p => !p.usa && (p.liga === 'gastos' || p.liga === 'tela') && !(p.alvo && p.alvo > 0));
  if (max)
    return { campo: 'partes', frase: `Diga o máximo em “${max.t.trim()}”: toque na parte e escreva, como ${max.liga === 'tela' ? '60 (minutos por dia)' : '3000 (reais por mês)'}.` };
  return null;
}
