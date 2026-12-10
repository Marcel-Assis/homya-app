/* Planos: Grátis e Homya Plus (Gus, 25/10; antes eram Grátis, Plus e Max, como em js/assinatura.js do PWA), sem tela.
   O Plus vale para a casa toda (Gus, 05/12/2026; antes, desde 25/10, era só de quem assinou): a linha de user_plans de qualquer
   pessoa da casa libera o Plus para todos que moram nela. As linhas antigas de Max contam como Plus. Regra do Gus (25/10, à noite): o app é livre de usar no Grátis, com o progresso do dia e da
   semana; análises, gráficos e históricos são do Plus; e um limite pequeno de tarefas e gastos, para o banco não crescer sem o
   Plus. Os limites contam o que está ativo e foi criado por você, e só valem com a chave do admin ligada
   (app_config.flags.planos): desligada, tudo segue liberado. O que a pessoa já criou nunca some; no limite, só não cria mais. */
import type { Plano } from '../dados';
import { mesChave } from '@/lib/datas';
import { ehRemedio } from './remedios';
import { usoEmPorcento } from './usoIA';

export type Nivel = 'free' | 'plus';
export const PLAN_NAME: Record<Nivel, string> = { free: 'Grátis', plus: 'Homya Plus' };
/* os dois planos pagos (Gus, 06/12/2026, cartão das 20:32Z, "Sim, como proposto"; antes, desde 05/12, um só a R$ 19,90): o Plus Casa
   (plus), para todos que moram na casa, e o Plus Só Eu (eu), só para quem assinou. Os preços cobrem o custo da IA no pior caso
   (plano "Homya Plus: plano para vender mais"). Na loja vale o preço da loja (precoDaLoja) */
export type TipoPlus = 'plus' | 'eu';
export const PLAN_MONEY: Record<TipoPlus, { mes: number; ano: number }> = { plus: { mes: 24.9, ano: 219.9 }, eu: { mes: 14.9, ano: 129.9 } };
export const NOME_DO_TIPO: Record<TipoPlus, string> = { plus: 'Casa', eu: 'Só Eu' };
/* o Plus vale para a casa toda (Gus, 05/12/2026: "um plano ativo libera plus pra casa toda") */
export const PLAN_PITCH = 'Para todos que moram na casa';
export const PLAN_TRIAL = 7;
/* o Grátis vê só o mês atual (histórico de compras, meses de Finanças); os de antes ficam no Plus, e o dado continua guardado */
export const PLAN_HIST_MESES = 0;
/* a frase da linha que leva ao Plus no lugar dos meses de antes */
export const FRASE_HISTORICO = 'Os meses anteriores ficam no Homya Plus. Nada é apagado.';
/* [chave, nome no plural, singular, Grátis, Plus] */
/* [chave, o quê, unidade, grátis, plus]: tarefas e gastos (Gus, 25/10); o que se repete, hábitos e outras listas (Gus, 02/11:
   "menos contas e tarefas que se repetem, 2 ou 3"): no Grátis a pessoa cadastra à mão o que volta todo mês, e no Plus o Homya
   repete por ela. O resto é livre. O Plus não tem limite */
export const PLAN_LIMITS: [string, string, string, number, number][] = [
  ['tasks', 'tarefas por fazer', 'tarefa', 30, Infinity],
  ['gastos', 'gastos por mês', 'gasto', 60, Infinity],
  ['bills', 'contas que se repetem', 'conta', 3, Infinity],
  ['rotinas', 'tarefas que se repetem', 'tarefa', 3, Infinity],
  ['goals', 'hábitos ativos', 'hábito', 3, Infinity],
  ['others', 'listas além da do mercado', 'lista', 1, Infinity],
  /* bolsos além de Pessoal e Casa (Empresa, Viagem…), Gus 02/11: no Grátis, só os dois principais */
  ['bolsos', 'bolsos além de Pessoal e Casa', 'bolso', 0, Infinity],
];
/* a conta e a tarefa que passam do limite entram assim mesmo, só que de uma vez (nada se perde); a frase diz isso */
const FRASE_ESPECIAL: Record<string, string> = {
  bills: 'No Grátis, até 3 contas se repetem sozinhas. As outras entram só no mês em que você cadastra; no Homya Plus, todas se repetem.',
  bolsos: 'No Grátis, os bolsos são Pessoal e Casa. No Homya Plus, você cria outros, como Empresa ou Viagem, cada um com a renda e o plano dele. Os que você já tem continuam.',
  rotinas: 'No Grátis, até 3 tarefas se repetem sozinhas. As outras entram uma vez; no Homya Plus, todas se repetem.',
};
/* a frase da janela do Plus quando o limite chega (ao criar) */
export const fraseDoLimite = (k: string) => {
  if (FRASE_ESPECIAL[k]) return FRASE_ESPECIAL[k];
  const L = PLAN_LIMITS.find(x => x[0] === k);
  return L ? `No Grátis, cada pessoa tem até ${L[3]} ${L[1]}. O que você já tem continua igual; no Homya Plus não há limite.` : '';
};
/* o que o Plus dá (o cartão) e o que o Grátis já tem (a lista embaixo). Só o que já existe no app: a planilha e as
   paletas entram aqui quando chegarem (plus-v1.md, seção 9) */
/* a cota de pedidos da IA do Homya por mês (DEC-M-031): os mesmos números de PEDIDOS_GRATIS e PEDIDOS_PLUS da função homya-mcp
   (supabase/functions/homya-mcp/chat.ts); mudou lá, muda aqui. Os pedidos voltam no dia 1. No Plus, os 300 são da casa toda
   (v197: quem divide a casa com quem assinou soma no mesmo pacote). A IA é só do Plus (Gus 06/12/2026, v200): no Grátis, 0;
   nos 7 dias grátis, 10 no total (Gus 06/12 20:32Z: Plus 300, teste 10), para o teste não pesar no custo */
/* o Plus Só Eu tem 100 por mês, só da pessoa (Gus, 06/12/2026, cartão das 20:32Z) */
/* Grátis: 3 pedidos de boas-vindas, uma vez só (v202, Gus 06/12/2026): o servidor conta desde sempre, não volta no dia 1 */
/* IA só no Plus (Gus 10/12/2026, DEC-M-062): o Grátis não tem pedidos; vê as sugestões da IA com o convite do Plus */
export const PLAN_IA = { gratis: 0, teste: 10, plus: 300, eu: 100 } as const;
export const PLAN_PLUS = [
  'Finanças da casa: contas, quem paga, o orçamento do mês, quem deve para quem e limites',
  `A IA do Homya com ${PLAN_IA.plus} pedidos por mês para a casa`,
  'O histórico de preço de cada item do mercado, e quanto mudou desde a última vez',
  'Todos os gráficos e análises',
  'O histórico completo, dos meses anteriores',
  'Tarefas que se repetem sozinhas, sem limite',
  'Tarefas, hábitos e listas sem limite',
  'Bolsos além de Pessoal e Casa, com renda e plano próprios',
  'O desempenho de cada hábito',
  'Quem fez o quê na casa',
];
export const PLAN_GRATIS = [
  'A lista do mercado e os compromissos sem limite',
  'Até 3 tarefas que se repetem sozinhas',
  'Até 30 tarefas por fazer, 3 hábitos e uma lista além da do mercado',
  'O progresso do dia e da semana',
  'Ranking, pontos e ligas da casa',
];
export const PLAN_FAQ: [string, string][] = [
  ['Como funcionam os 7 dias grátis?', 'Você usa tudo do Plus por 7 dias sem pagar. A cobrança só vem no 8º dia, e cancelando antes nada é cobrado. Avisamos 2 dias antes.'],
  ['Qual a diferença entre o Plus Casa e o Plus Só Eu?', `O Plus Casa vale para todos que moram na casa de quem assinou, até 6 pessoas, com ${PLAN_IA.plus} pedidos à IA por mês para a casa. O Plus Só Eu vale só para você, com ${PLAN_IA.eu} pedidos por mês. Se alguém vier morar com você, dá para passar para o Casa, e a loja cobra só a diferença. Quem assinou e sair da casa leva o plano junto.`],
  ['O que acontece com o que eu já tenho?', 'Nada é apagado. No Grátis, as finanças ficam guardadas e voltam inteiras quando a casa tiver o Plus. Tarefas, compras e hábitos seguem no Grátis; só as análises, os gráficos e os meses anteriores ficam no Plus. No limite, o que já existe continua.'],
  ['Por que Finanças é do Plus?', 'Porque é o que substitui a planilha do mês: as contas, quem paga cada uma, para onde foi o dinheiro, quem deve para quem e os limites, tudo junto e feito sozinho. É a parte que mais dá trabalho para manter, e é o que o Plus paga.'],
  ['O que conta como pedido da IA?', `Cada frase que você manda para a IA do Homya, no campo do alto, é um pedido, com a resposta e o que ela cria para você. A IA do Homya é do Plus: ${PLAN_IA.plus} pedidos por mês para a casa toda, e ${PLAN_IA.teste} nos ${PLAN_TRIAL} dias grátis. Os pedidos voltam no dia 1, e o resto do app nunca para.`],
  ['Como cancelo?', 'Onde você assinou: na loja, pela loja; no site, em Homya Plus no seu perfil. O plano vale até o fim do período pago.'],
  ['Vale no celular e no site?', 'Sim. O plano fica no cadastro de quem assinou: entre no site, no Android ou no iPhone e ele vem junto, pelo mesmo preço.'],
];
/* a linha do tempo do teste, com as datas de verdade (varredura de UX, 06/12/2026: saber o que vem e quando tira o medo de
   esquecer e ser cobrado): hoje libera, 2 dias antes da cobrança avisamos, no 8º dia cobra. hoje = "AAAA-MM-DD" */
export function linhaDoTeste(hoje: string, nomeMes: (k: string) => string, somarDias: (s: string, n: number) => string): [string, string][] {
  const dia = (n: number) => {
    const d = somarDias(hoje, n);
    return `${Number(d.slice(8, 10))} de ${nomeMes(d)}`;
  };
  return [
    ['Hoje', 'Tudo do Plus liberado para a casa toda'],
    [dia(PLAN_TRIAL - 2), 'Avisamos que a cobrança está chegando'],
    [dia(PLAN_TRIAL), 'Começa a cobrança. Cancelando antes, você não paga nada'],
  ];
}
/* Finanças inteira fica no Plus (Gus, 06/12/2026): no Grátis com os planos ligados, ou com Finanças desligado em Personalizar, as contas e
   os gastos saem do Hoje, do + e dos primeiros passos, e a compra não vira gasto. A aba continua, com a prévia (FinancasNoPlus) */
export const financasLiberadas = (ocultos: string[] | null | undefined, ligados: boolean, plano: Nivel) => !(ocultos || []).includes('bills') && !(ligados && plano === 'free');
export const economiaDoAnual = (t: TipoPlus = 'plus') => Math.round((1 - PLAN_MONEY[t].ano / (PLAN_MONEY[t].mes * 12)) * 100);
/* quantos meses de graça o anual dá, inteiros (plano do Plus, 06/12/2026: "mais de 3 meses grátis" se entende melhor que "−26%") */
export const mesesGratisNoAnual = (t: TipoPlus = 'plus') => Math.floor((PLAN_MONEY[t].mes * 12 - PLAN_MONEY[t].ano) / PLAN_MONEY[t].mes);
/* a tabela Grátis × Plus da tela do Plus (prints v1, ok do Gus 06/12/2026): [o que, no Grátis, no Plus]; '' = não tem, '✓' = tem */
/* a linha dos pedidos acompanha o plano escolhido (Casa 300, Só Eu 100) */
export const tabelaPlus = (tipo: TipoPlus = 'plus'): [string, string, string][] => [
  ['Finanças da casa: contas, quem paga, o mês fechado', '', '✓'],
  ['Pedidos à IA', '', `${PLAN_IA[tipo]} por mês`],
  ['Tarefas que se repetem sozinhas', '3', 'todas'],
  ['Hábitos', '3', 'todos'],
  ['Preço de cada item, por mercado', '', '✓'],
  ['Meses anteriores e gráficos', '', '✓'],
  ['Bolsos além de Pessoal e Casa', '', '✓'],
  ['Lista do mercado, agenda e tarefas', '✓', '✓'],
];
/* o Plus Só Eu só aparece à venda quando o servidor souber separar os planos (entitlement plus_casa no webhook do RevenueCat, cota de
   100 e nada liberado para os outros moradores): até lá, comprar o Só Eu liberaria o mesmo que o Casa. Liga no PR do servidor */
export const SO_EU_A_VENDA = false;
export const TIPOS_A_VENDA: TipoPlus[] = SO_EU_A_VENDA ? ['eu', 'plus'] : ['plus'];

export const planosLigados = (flags: Record<string, unknown> | null | undefined) => flags?.planos === true;
export const planoAtivo = (p: Plano | null | undefined, agora = new Date()) => !!p && (!!p.lifetime || !p.until || new Date(p.until) > agora);
/* o plano que vale agora: o Plus de qualquer pessoa da casa vale para todos (Gus, 05/12/2026); a leitura de user_plans já traz só
   os planos de quem mora na casa aberta (RLS user_plans_read) */
/* o Plus da pessoa: o plano dela (Casa ou Só Eu) ou o Plus Casa de alguém da casa; o Só Eu de outra pessoa não vale (v202, casa = false) */
export function planoDe(eu: string, planos: Plano[] | null): Nivel {
  return (planos || []).some(p => planoAtivo(p) && (p.user_id === eu || p.casa !== false)) ? 'plus' : 'free';
}
export const meuPlano = (eu: string, planos: Plano[] | null) => (planos || []).find(p => p.user_id === eu && planoAtivo(p)) || null;
export function limite(k: string, ligado: boolean, nivel: Nivel) {
  if (!ligado) return Infinity;
  const L = PLAN_LIMITS.find(x => x[0] === k);
  return !L ? Infinity : nivel === 'plus' ? L[4] : L[3];
}
/* quanto você já usou de cada limite, com o que o app carregou */
export function usado(
  k: string,
  eu: string,
  d: {
    tarefas: { created_by?: string | null; status: string; recurrence_days?: number | null; opts?: unknown }[];
    contas: { created_by?: string | null; active: boolean; recurring: boolean }[];
    habitos: { created_by: string | null; status: string; kind?: string }[];
    objetivos: { created_by: string | null; status: string }[];
    outros: { created_by: string | null; done: boolean; list: string }[];
    gastos: { user_id: string; day: string }[];
    compromissos: { created_by?: string | null; on_day: string; end_day?: string | null; yearly?: boolean | null }[];
    bolsos?: { user_id: string }[];
  },
  hoje: string,
) {
  const mk = mesChave().slice(0, 7);
  if (k === 'tasks') return d.tarefas.filter(t => t.created_by === eu && t.status !== 'done').length;
  // a que se repete fica com uma linha por fazer (a próxima vez nasce ao concluir), então conta uma vez só
  /* o remédio (opts.rem) não conta: tomar na hora não é luxo (Gus decide; 16/11) */
  if (k === 'rotinas') return d.tarefas.filter(t => t.created_by === eu && t.status !== 'done' && !!t.recurrence_days && !ehRemedio(t)).length;
  if (k === 'bills') return d.contas.filter(b => b.created_by === eu && b.active !== false && b.recurring !== false).length;
  // a meta não conta no limite de hábitos: ela só junta o que já existe (e cada parte nova já conta)
  if (k === 'goals') return [...d.habitos.filter(g => g.kind !== 'meta' && g.kind !== 'rotina'), ...d.objetivos].filter(g => g.created_by === eu && g.status === 'active').length;
  if (k === 'others') return new Set(d.outros.filter(o => o.created_by === eu && !o.done).map(o => o.list)).size;
  if (k === 'gastos') return d.gastos.filter(x => x.user_id === eu && String(x.day).slice(0, 7) === mk).length;
  if (k === 'bolsos') return (d.bolsos ?? []).filter(b => b.user_id === eu).length;
  if (k === 'events') return d.compromissos.filter(e => e.created_by === eu && (e.yearly || (e.end_day || e.on_day) >= hoje)).length;
  return 0;
}

/* na web (o app no navegador, no lugar do PWA, até sair nas lojas; Gus, 01/11): o Plus fica escondido e liberado para todos,
   porque não há compra pelo navegador, e o site serve de teste do Plus (sem limites, sem travas, sem a linha nem o convite) */
export function planoNoAparelho(web: boolean, ligados: boolean, plano: Nivel): { ligados: boolean; plano: Nivel } {
  return web ? { ligados: false, plano: 'plus' } : { ligados, plano };
}

/* o cartão "Seu plano" no alto de Seu perfil (Gus, 06/12/2026, plano de vender o Plus, print 4): em que plano a pessoa está, quantos
   pedidos à IA já usou no mês e, no Grátis, o quanto já usou dos limites que mais pesam. Linguagem simples: "3 de 3", sem sigla */
/* texto: no lugar de "3 de 3" (o uso da Mya vai em %, Gus 10/12/2026) */
export type LinhaDoPlano = { nome: string; usados: number; limite: number; texto?: string };
export function resumoDoPlano(a: {
  plano: Nivel;
  uso: { mes: string; usados: number; limite: number; teste?: boolean } | null;
  mes: string;
  usos: Partial<Record<'rotinas' | 'goals' | 'bills', number>>;
  /* o dia em que acaba o presente de 14 dias (dd/mm), quando o Plus da pessoa é ele */
  presenteAte?: string;
}): { titulo: string; detalhe: string; linhas: LinhaDoPlano[]; botao: string } {
  const uso = a.uso && a.uso.mes === a.mes && a.uso.limite > 0 ? a.uso : null;
  const ia: LinhaDoPlano[] = uso
    ? [{ nome: uso.teste ? 'Uso da Mya no teste' : 'Uso da Mya neste mês', usados: Math.min(uso.usados, uso.limite), limite: uso.limite, texto: usoEmPorcento(uso).curto }]
    : [];
  if (a.plano === 'plus') {
    const teste = !!uso?.teste;
    if (a.presenteAte)
      return { titulo: 'Presente de Homya Plus', detalhe: `Vale até ${a.presenteAte}. Depois, volta ao Grátis sem cobrar nada.`, linhas: ia, botao: 'Ver os planos' };
    return {
      titulo: teste ? 'Homya Plus, no teste grátis' : 'Homya Plus',
      detalhe: teste ? 'Tudo do Plus liberado enquanto durar o teste.' : 'Tudo liberado: Finanças, tarefas e hábitos sem limite e a IA do Homya.',
      linhas: ia,
      botao: 'Ver o seu plano',
    };
  }
  const linhas = (['rotinas', 'goals', 'bills'] as const).map(k => {
    const L = PLAN_LIMITS.find(x => x[0] === k)!;
    const nome = L[1].charAt(0).toUpperCase() + L[1].slice(1);
    return { nome, usados: Math.min(a.usos[k] ?? 0, L[3]), limite: L[3] };
  });
  return {
    titulo: PLAN_NAME.free,
    detalhe: 'Finanças e a IA do Homya ficam no Plus. Veja quanto você já usou do Grátis.',
    linhas,
    botao: 'Ver o Homya Plus',
  };
}

/* o fim do presente de 14 dias (print 8, ok do Gus 06/12/2026): a janela aparece uma vez, até 30 dias depois de acabar, para quem
   ficou no Grátis. Mostra o que a casa fez no período (só o que aconteceu, sem número inventado) e o que muda no Grátis */
export function presenteQueAcabou(eu: string, planos: Plano[] | null, agora = new Date()): { de: string; ate: string } | null {
  if ((planos || []).some(x => planoAtivo(x, agora) && (x.user_id === eu || x.casa !== false))) return null;
  const p = (planos || []).find(x => x.user_id === eu && x.source === 'presente' && !!x.until);
  if (!p?.until) return null;
  const fim = new Date(p.until);
  const dias = (agora.getTime() - fim.getTime()) / 86_400_000;
  if (dias < 0 || dias > 30) return null;
  const ini = new Date(fim.getTime() - 14 * 86_400_000);
  const ymd = (d: Date) => d.toISOString().slice(0, 10);
  return { de: ymd(ini), ate: ymd(fim) };
}
export function feitoNoPresente(
  d: { pagamentos: { paid: boolean | null; paid_on: string | null }[]; conclusoes: { completed_at: string }[]; gastos: { day: string }[] },
  de: string,
  ate: string,
): [string, number][] {
  const no = (s: string | null | undefined) => !!s && s.slice(0, 10) >= de && s.slice(0, 10) <= ate;
  return (
    [
      ['Contas pagas', d.pagamentos.filter(p => p.paid && no(p.paid_on)).length],
      ['Tarefas feitas', d.conclusoes.filter(c => no(c.completed_at)).length],
      ['Gastos anotados', d.gastos.filter(g => no(g.day)).length],
    ] as [string, number][]
  ).filter(([, n]) => n > 0);
}
