/* Planos: Grátis e Homya Plus (Gus, 25/10; antes eram Grátis, Plus e Max, como em js/assinatura.js do PWA), sem tela.
   O Plus vale para a casa toda (Gus, 05/12/2026; antes, desde 25/10, era só de quem assinou): a linha de user_plans de qualquer
   pessoa da casa libera o Plus para todos que moram nela. As linhas antigas de Max contam como Plus. Regra do Gus (25/10, à noite; 10/12/2026, DEC-M-064): o app é livre de usar no Grátis, com a contagem do
   dia; toda análise (inclusive a da semana),, gráficos e históricos são do Plus; e um limite pequeno de tarefas e gastos, para o banco não crescer sem o
   Plus. Os limites contam o que está ativo e foi criado por você, e só valem com a chave do admin ligada
   (app_config.flags.planos): desligada, tudo segue liberado. O que a pessoa já criou nunca some; no limite, só não cria mais. */
import type { Plano } from '../dados';
import { mesChave } from '@/lib/datas';
import { ehRemedio } from './remedios';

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
/* o presente de 14 dias, sem cartão (DEC-M-052, v202): o único "teste" que o app oferece (Gus 10/12/2026, DEC-M-064: sai o "7 dias
   grátis"). Uma vez por pessoa e por casa; o banco decide (abrir_presente) */
export const PRESENTE_DIAS = 14;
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
  /* fazer um hábito junto com alguém da casa (Gus 12/12/2026, DEC-M-121): no Grátis, uma dupla; no Plus, quantas quiser */
  ['duplas', 'hábitos feitos junto', 'dupla', 1, Infinity],
];
/* a conta e a tarefa que passam do limite entram assim mesmo, só que de uma vez (nada se perde); a frase diz isso */
const FRASE_ESPECIAL: Record<string, string> = {
  bills: 'No Grátis, até 3 contas se repetem sozinhas. As outras entram só no mês em que você cadastra; no Homya Plus, todas se repetem.',
  bolsos: 'No Grátis, os bolsos são Pessoal e Casa. No Homya Plus, você cria outros, como Empresa ou Viagem, cada um com a renda e o plano dele. Os que você já tem continuam.',
  duplas: 'No Grátis, você faz 1 hábito junto com alguém da casa. No Homya Plus, quantos quiser. A dupla que você já tem continua.',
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
   no presente de 14 dias, 10 no total (Gus 06/12 20:32Z: Plus 300, teste 10), para o teste não pesar no custo */
/* o Plus Só Eu tem 100 por mês, só da pessoa (Gus, 06/12/2026, cartão das 20:32Z) */
/* Grátis: 3 pedidos de boas-vindas, uma vez só (v202, Gus 06/12/2026): o servidor conta desde sempre, não volta no dia 1 */
/* IA só no Plus (Gus 10/12/2026, DEC-M-062): o Grátis não tem pedidos; vê as sugestões da IA com o convite do Plus */
export const PLAN_IA = { gratis: 0, teste: 10, plus: 300, eu: 100 } as const;
/* o que fica no Grátis e o que fica no Plus (Gus 10/12/2026, DEC-M-064; estrategia-experiencia.md, seção 6.3): a tabela da tela do Plus,
   em linguagem de leigo e sem número de pedidos. [o que, no Grátis, no Plus]: '✓' = tem, '' = não tem, ou uma palavra curta.
   No lugar das listas PLAN_GRATIS e PLAN_PLUS de antes. Toda análise é do Plus: no Grátis fica só o que a pessoa fez (a contagem do dia) */
export const TABELA_PLANOS: [string, string, string][] = [
  ['Tarefas, lista do mercado e contas', '✓', '✓'],
  ['Anotar rápido: “leite, pão, luz dia 10”', '✓', '✓'],
  ['Quantas tarefas, hábitos e listas', 'com limite', 'sem limite'],
  /* a Finanças primeiro entre o que é só do Plus (Gus 12/12/2026 11:42, "vender o Plus com a Finanças") */
  ['Seu plano do mês e limites por área', '', '✓'],
  ['Dívidas com data para acabar', '', '✓'],
  ['Check-up e a Mya ajudando a negociar', '', '✓'],
  ['O que se repete volta sozinho', 'até 3', 'tudo'],
  ['O Homya percebe e resolve', 'só avisa', '✓'],
  ['Você pede, ele monta', '', '✓'],
  ['O dinheiro da casa e quem pagou o quê', '', '✓'],
  ['Resumo da semana', '', '✓'],
  ['Preço de cada coisa do mercado', '', '✓'],
  ['Meses anteriores e gráficos', '', '✓'],
  ['Quem fez o quê', '', '✓'],
  ['Bolsos além de Pessoal e Casa', '', '✓'],
  ['Como vão os seus hábitos', '', '✓'],
];
/* as perguntas da tela do Plus (Gus 10/12/2026: sem "7 dias grátis", sem "cancelar no site" e sem número de pedidos) */
const FAQ_TODAS: [string, string][] = [
  [
    `Como funciona o presente de ${PRESENTE_DIAS} dias?`,
    `Vocês usam tudo do Plus por ${PRESENTE_DIAS} dias, a casa toda, sem pôr cartão. No fim, o Homya volta ao Grátis sozinho e nada é cobrado. O presente vale uma vez por pessoa e por casa.`,
  ],
  [
    'Qual a diferença entre o Plus Casa e o Plus Só Eu?',
    'O Plus Casa vale para todos que moram na casa de quem assinou, até 6 pessoas. O Plus Só Eu vale só para você. Se alguém vier morar com você, dá para passar para o Casa, e a loja cobra só a diferença.',
  ],
  ['O que acontece com o que eu já tenho?', 'Nada é apagado. No Grátis, as finanças e as análises ficam guardadas e voltam inteiras quando a casa tiver o Plus. Tarefas, compras e hábitos seguem no Grátis. No limite, o que já existe continua.'],
  ['Por que o dinheiro da casa é do Plus?', 'Porque é o que substitui a planilha do mês: as contas, quem paga cada uma, para onde foi o dinheiro e os limites, tudo junto e feito sozinho. É a parte que mais dá trabalho para manter, e é o que o Plus paga.'],
  ['A Mya tem limite?', 'Tem um limite por mês, folgado para o dia a dia de uma casa. Em Seu perfil, você vê quanto já usou. No dia 1, ele volta inteiro, e o resto do app nunca para.'],
  ['Como cancelo?', 'Na loja onde você assinou: no iPhone, em Ajustes › Assinaturas; no Android, na Google Play › Assinaturas. O plano vale até o fim do período pago. O presente não precisa cancelar: ele acaba sozinho.'],
  ['Vale no celular e no site?', 'Sim. O plano fica no cadastro de quem assinou: entre no site, no Android ou no iPhone e ele vem junto.'],
];
/* a linha do tempo do presente, com as datas de verdade (saber o que vem e quando tira o medo de ser cobrado): hoje libera tudo, no
   14º dia volta ao Grátis sem cobrar. hoje = "AAAA-MM-DD" */
export function linhaDoPresente(hoje: string, nomeMes: (k: string) => string, somarDias: (s: string, n: number) => string): [string, string][] {
  const d = somarDias(hoje, PRESENTE_DIAS);
  return [
    ['Hoje', 'Tudo do Plus liberado para a casa toda, sem cartão'],
    [`${Number(d.slice(8, 10))} de ${nomeMes(d)}`, 'Volta ao Grátis sozinho, sem cobrar nada. Nada é apagado'],
  ];
}
/* Finanças inteira fica no Plus (Gus, 06/12/2026): no Grátis com os planos ligados, ou com Finanças desligado em Personalizar, as contas e
   os gastos saem do Hoje, do + e dos primeiros passos, e a compra não vira gasto. A aba continua, com a prévia (FinancasNoPlus) */
export const financasLiberadas = (ocultos: string[] | null | undefined, ligados: boolean, plano: Nivel) => !(ocultos || []).includes('bills') && !(ligados && plano === 'free');
export const economiaDoAnual = (t: TipoPlus = 'plus') => Math.round((1 - PLAN_MONEY[t].ano / (PLAN_MONEY[t].mes * 12)) * 100);
/* quantos meses de graça o anual dá, inteiros (plano do Plus, 06/12/2026: "mais de 3 meses grátis" se entende melhor que "−26%") */
export const mesesGratisNoAnual = (t: TipoPlus = 'plus') => Math.floor((PLAN_MONEY[t].mes * 12 - PLAN_MONEY[t].ano) / PLAN_MONEY[t].mes);
/* o Plus Só Eu só aparece à venda quando o servidor souber separar os planos (entitlement plus_casa no webhook do RevenueCat, cota de
   100 e nada liberado para os outros moradores): até lá, comprar o Só Eu liberaria o mesmo que o Casa. Liga no PR do servidor */
/* à venda (Gus 10/12/2026: "tá faltando o plano Só Eu"): o webhook já grava casa = false sem o direito plus_casa (revenuecat/regras.ts) e
   a cota do Só Eu (100) já está no servidor. Vende de verdade quando a RevenueCat tiver os pacotes eu_mes/eu_ano e o plus_casa só nas
   assinaturas do Casa; até lá, tocar no Só Eu cai em "A assinatura ainda não abriu na loja" */
export const SO_EU_A_VENDA = true;
export const TIPOS_A_VENDA: TipoPlus[] = SO_EU_A_VENDA ? ['eu', 'plus'] : ['plus'];
/* as perguntas: a do Só Eu só quando ele estiver à venda */
export const PLAN_FAQ: [string, string][] = FAQ_TODAS.filter(([q]) => SO_EU_A_VENDA || !q.includes('Só Eu'));
/* o preço do botão do presente ("depois, a partir de R$ 18,33 por mês"), FIXO e revisado (avaliação crítica P2, 12/12/2026): antes era o
   menor preço do que estava à venda e mudou sozinho para R$ 10,83 quando o Só Eu entrou à venda (SO_EU_A_VENDA), sem ninguém revisar.
   O presente é da casa toda, então o "depois" é o Plus Casa no anual (R$ 219,90 / 12). Mudou o preço do Casa, o teste
   (__tests__/plus-dois-planos.test.ts) falha e obriga a revisar esta linha */
export const A_PARTIR_DE = 18.33;
export const aPartirDe = () => A_PARTIR_DE;
/* o presente ainda está livre: ninguém da casa usou (o plano dele fica com source 'presente'). É só para o texto do botão: quem
   decide é o banco (abrir_presente, uma vez por pessoa e por casa) */
export const presenteLivre = (planos: Plano[] | null | undefined) => !(planos || []).some(p => p.source === 'presente');
/* o botão de todo convite do Plus (Gus 10/12/2026: todo convite leva à tela do Plus) */
export const textoDoConvite = (livre: boolean) => (livre ? `Começar ${PRESENTE_DIAS} dias de presente` : 'Ver o Homya Plus');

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
    duplas?: { created_by: string; partner: string; status: string }[];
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
  /* contam as duplas ativas e os convites que a pessoa mandou; o convite recebido não ocupa a vaga até ser aceito */
  if (k === 'duplas') return (d.duplas ?? []).filter(x => (x.status === 'active' && (x.created_by === eu || x.partner === eu)) || (x.status === 'open' && x.created_by === eu)).length;
  if (k === 'events') return d.compromissos.filter(e => e.created_by === eu && (e.yearly || (e.end_day || e.on_day) >= hoje)).length;
  return 0;
}

/* o site valida o Plus pelo login, como o celular (DEC-M-052, 06/12/2026; P0 da avaliação crítica, Gus 12/12/2026): o que vale é o
   plano gravado no banco (user_plans), em qualquer aparelho. No site não se compra (não há loja): a assinatura é feita no app do
   celular e passa a valer no site pelo mesmo login. Antes (DEC-077, 01/11) o site liberava o Plus para todos */
export const FRASE_ASSINAR_NO_APP = 'A assinatura é feita no app do Homya, no celular. Depois, o Plus vale aqui também, com o mesmo login.';

/* o cartão "Seu plano" no alto de Seu perfil (Gus, 06/12/2026, plano de vender o Plus, print 4): em que plano a pessoa está, quantos
   pedidos à IA já usou no mês e, no Grátis, o quanto já usou dos limites que mais pesam. Linguagem simples: "3 de 3", sem sigla */
/* porcento: a linha da IA mostra o uso em % (Gus 10/12/2026: sem número de pedidos na frente da pessoa) */
export type LinhaDoPlano = { nome: string; usados: number; limite: number; porcento?: boolean };
export function resumoDoPlano(a: {
  plano: Nivel;
  uso: { mes: string; usados: number; limite: number; teste?: boolean } | null;
  mes: string;
  usos: Partial<Record<'rotinas' | 'goals' | 'bills', number>>;
  /* o dia em que acaba o presente de 14 dias (dd/mm), quando o Plus da pessoa é ele */
  presenteAte?: string;
}): { titulo: string; detalhe: string; linhas: LinhaDoPlano[]; botao: string } {
  const uso = a.uso && a.uso.mes === a.mes && a.uso.limite > 0 ? a.uso : null;
  const ia: LinhaDoPlano[] = uso ? [{ nome: 'Uso da Mya neste mês', usados: Math.min(100, Math.round((uso.usados / uso.limite) * 100)), limite: 100, porcento: true }] : [];
  if (a.plano === 'plus') {
    const teste = !!uso?.teste;
    if (a.presenteAte)
      return { titulo: 'Presente de Homya Plus', detalhe: `Vale até ${a.presenteAte}. Depois, volta ao Grátis sem cobrar nada.`, linhas: ia, botao: 'Ver os planos' };
    return {
      titulo: teste ? 'Homya Plus, no teste grátis' : 'Homya Plus',
      detalhe: teste ? 'Tudo do Plus liberado enquanto durar o teste.' : 'Tudo liberado: Finanças, tarefas e hábitos sem limite e a Mya.',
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
    detalhe: 'Finanças e a Mya ficam no Plus. Veja quanto você já usou do Grátis.',
    linhas,
    botao: 'Ver o Homya Plus',
  };
}

/* o aviso honesto antes do fim do presente (Gus 11/12/2026, C-03, DEC-M-082, print 3): nos 2 últimos dias, no Hoje, a data em que
   volta ao Grátis, "nada é cobrado" e o que deixa de ser automático, com os números da casa. Só quando o Plus de quem vê é o presente
   (assinante não vê); dias = quantos faltam, contando o de hoje (1 = acaba amanhã) */
/* o Plus de agora vem só do presente de 14 dias (nenhuma loja, admin ou vitalício): dá para assinar antes de acabar (Gus 12/12/2026:
   com o presente aberto, a tela do Plus não tinha como assinar) */
export function soNoPresente(eu: string, planos: Plano[] | null, agora = new Date()): boolean {
  const ativos = (planos || []).filter(x => planoAtivo(x, agora) && (x.user_id === eu || x.casa !== false));
  return ativos.length > 0 && ativos.every(x => x.source === 'presente');
}
/* o resumo do Plus que vale agora, para a tela "Pronto, a casa é Plus!" e o cartão do plano em Pessoal (Gus 12/12/2026, prints
   k2 e k3): o plano da pessoa ou o Plus Casa de alguém da casa; de onde veio (loja, presente, admin), até quando, e quem mais da
   casa tem por ele (o Só Eu não passa para ninguém) */
export type ResumoDoPlus = { tipo: TipoPlus; fonte: 'apple' | 'play' | 'presente' | 'outro'; ate: string | null; renova: boolean; dono: string; comigo: string[] };
export function resumoDoPlus(eu: string, planos: Plano[] | null, membros: string[], agora = new Date()): ResumoDoPlus | null {
  const ativos = (planos || []).filter(x => x.tier === 'plus' && planoAtivo(x, agora) && (x.user_id === eu || x.casa !== false));
  if (!ativos.length) return null;
  /* a loja manda (é o que renova), depois o vitalício ou o mais longo */
  const peso = (x: Plano) => (x.source === 'apple' || x.source === 'play' ? 2 : 0) + (x.user_id === eu ? 1 : 0);
  const p = [...ativos].sort((a, b) => peso(b) - peso(a) || (b.lifetime ? 1 : 0) - (a.lifetime ? 1 : 0) || Date.parse(b.until ?? '9999') - Date.parse(a.until ?? '9999'))[0];
  const fonte = p.source === 'apple' || p.source === 'play' || p.source === 'presente' ? p.source : 'outro';
  const tipo: TipoPlus = p.casa === false ? 'eu' : 'plus';
  return {
    tipo,
    fonte,
    ate: p.lifetime || !p.until ? null : p.until.slice(0, 10),
    renova: fonte === 'apple' || fonte === 'play',
    dono: p.user_id,
    comigo: tipo === 'eu' ? [] : membros.filter(m => m !== eu),
  };
}
/* a frase do plano, de um jeito só (tela do Pronto e Pessoal) */
export function fraseDoPlano(r: ResumoDoPlus, dataCurta: (ymd: string) => string): string {
  const nome = `Plus ${NOME_DO_TIPO[r.tipo]}`;
  if (r.fonte === 'presente') return r.ate ? `Presente de ${PRESENTE_DIAS} dias · até ${dataCurta(r.ate)}` : `Presente de ${PRESENTE_DIAS} dias`;
  if (r.renova) return `${nome} · renova em ${r.ate ? dataCurta(r.ate) : 'breve'} pela ${r.fonte === 'apple' ? 'Apple' : 'Google Play'}`;
  return r.ate ? `${nome} · até ${dataCurta(r.ate)}` : nome;
}
export function presenteAcabando(eu: string, planos: Plano[] | null, agora = new Date()): { ate: string; dias: number } | null {
  const ativos = (planos || []).filter(x => planoAtivo(x, agora) && (x.user_id === eu || x.casa !== false));
  if (!ativos.length || ativos.some(x => x.source !== 'presente' || !x.until)) return null;
  const fim = Math.max(...ativos.map(x => new Date(x.until as string).getTime()));
  const dias = Math.ceil((fim - agora.getTime()) / 86_400_000);
  if (dias < 1 || dias > 2) return null;
  return { ate: new Date(fim).toISOString().slice(0, 10), dias };
}
/* o que deixa de ser automático no Grátis, com os números da casa (o Grátis guarda 3 contas e 3 tarefas que se repetem) */
export function oQueParaNoGratis(d: { contas: { active: boolean; recurring: boolean }[]; tarefas: { status: string; recurrence_days?: number | null }[] }) {
  const contas = d.contas.filter(c => c.active !== false && c.recurring !== false).length;
  const tarefas = d.tarefas.filter(t => t.status !== 'done' && !!t.recurrence_days).length;
  return [
    contas > 3 ? `${contas} contas que voltam sozinhas todo mês (no Grátis, só 3)` : '',
    tarefas > 3 ? `${tarefas} tarefas que se repetem sozinhas (no Grátis, só 3)` : '',
    'Finanças da casa (fica guardada, nada é apagado)',
    'A Mya montando e organizando por vocês',
  ].filter(Boolean);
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
