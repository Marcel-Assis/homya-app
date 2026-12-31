/* A prévia do Plus em cada aba (estratégia do Plus, Gus 05/12/2026: "o Plus vende o resultado"; às 07:49Z: "não precisa borrar nada,
   mostrar efetivamente como mostrará, com o nome de cada um, algo mais visual"). No Grátis, no fim da aba, um cartão mostra o que o
   Plus mostra, com os dados de verdade da casa: o mês por categoria, quem deve para quem, a semana de cada morador, o preço de um
   produto em cada mercado, a constância dos hábitos. Os vieses que o cartão usa, todos verdadeiros:
   - posse: é o mês DELES, já calculado ("O mês da casa já está pronto");
   - aversão à perda: no Grátis só o mês atual fica à vista (PLAN_HIST_MESES = 0), então o mês "sai da tela" no dia 1;
   - risco zero: 7 dias grátis e o aviso 2 dias antes da cobrança;
   - enquadramento do preço: por pessoa da casa e por dia.
   Regras puras: a tela passa os dados que já tem e recebe o que desenhar. */
import { PLAN_LIMITS, PLAN_MONEY, PRESENTE_DIAS, PRESENTE_LIGADO } from './planos';
import { brl } from '@/lib/datas';
import { porMedida } from './compras';

export type AbaDoResultado = 'dinheiro' | 'casa' | 'compras' | 'pessoal';
export type TextoDoCartao = { rotulo: string; titulo: string; perda: string; motivo: string; extras: string[] };

const gratis = (k: string) => PLAN_LIMITS.find(x => x[0] === k)?.[3] ?? 0;
/* a promessa do Plus, a mesma no cartão de Finanças e no alto da tela do Plus */
export const PROMESSA_DO_PLUS = 'Troque a planilha: o Homya fecha o mês por vocês';

/* o texto de cada cartão; mes = "dezembro", proximo = "janeiro" */
export function textoDoCartao(aba: AbaDoResultado, mes: string, proximo: string): TextoDoCartao {
  const ia = 'A Mya, que monta tudo por uma frase';
  if (aba === 'dinheiro')
    return {
      rotulo: 'O MÊS DA CASA, PRONTO NO PLUS',
      titulo: PROMESSA_DO_PLUS,
      perda: `No dia 1º de ${proximo}, ${mes} sai da sua tela. No Plus, todos os meses ficam guardados para comparar.`,
      motivo: 'O mês fechado, o acerto e os limites ficam no Homya Plus.',
      extras: ['Todas as contas fixas se repetem', ia, 'Limites que avisam antes'],
    };
  if (aba === 'casa')
    return {
      rotulo: 'A SEMANA DA CASA, NO PLUS',
      titulo: 'Quem fez o quê, sem discussão',
      perda: 'As semanas anteriores ficam só no Plus. Sem ele, cada segunda-feira começa do zero.',
      motivo: 'Quem fez o quê e as semanas anteriores ficam no Homya Plus.',
      extras: ['Todas as tarefas que voltam se repetem', ia, 'Semanas anteriores'],
    };
  if (aba === 'compras')
    return {
      rotulo: 'O MERCADO, NO PLUS',
      titulo: 'Saiba onde o mercado sai mais barato',
      perda: `No dia 1º de ${proximo}, as compras de ${mes} saem da sua tela. No Plus, o histórico de preço de cada item fica todo.`,
      motivo: 'Os preços por mercado e as compras anteriores ficam no Homya Plus.',
      extras: ['Quanto cada item subiu ou baixou desde a última vez', 'Preço de cada produto em cada mercado', ia],
    };
  return {
    rotulo: 'O SEU MÊS EM HÁBITOS, NO PLUS',
    titulo: 'Veja o seu progresso de verdade',
    perda: `Sem o Plus, você vê só a semana. No Plus, cada hábito tem constância, recorde e melhor dia.`,
    motivo: 'O desempenho dos hábitos e os meses anteriores ficam no Homya Plus.',
    extras: [`Hábitos sem limite (no Grátis são ${gratis('goals')})`, ia, 'Meses anteriores'],
  };
}

/* o preço enquadrado, um jeito só no app todo (varredura de UX, 06/12/2026: eram três, por pessoa, por dia e por mês no anual):
   o preço da casa por mês e, com mais de um morador, quanto dá por pessoa */
export function precoEnquadrado(moradores: number, mes = PLAN_MONEY.plus.mes) {
  const n = Math.max(1, moradores);
  return n > 1 ? `${brl(mes)} por mês para a casa toda, ${brl(mes / n)} por pessoa.` : `${brl(mes)} por mês.`;
}
/* quantos dias faltam para o mês fechar, contando hoje (a urgência verdadeira da aba Finanças no Grátis); hoje = "AAAA-MM-DD" */
export function diasParaFecharOMes(hoje: string) {
  const [a, m, d] = hoje.split('-').map(Number);
  return new Date(a, m, 0).getDate() - d + 1;
}
/* Finanças no Grátis: o que a casa já anotou e fica guardado (prints v1 3b); null sem nada anotado. mes = "dezembro" */
export function textoGuardados(contas: number, gastos: number, mes: string) {
  if (!contas && !gastos) return null;
  /* o português concorda com a primeira palavra (Suas contas / Seus gastos) e o particípio com o grupo (só contas: guardadas) */
  const c = contas === 1 ? 'conta' : `${contas} contas`,
    g = gastos === 1 ? `gasto de ${mes}` : `${gastos} gastos de ${mes}`;
  /* cada grupo com o seu possessivo: "Sua conta e seus 5 gastos" (antes saía "Suas conta e 5 gastos", varredura de UX 11/12/2026) */
  const um = contas + gastos === 1;
  const daConta = contas === 1 ? 'Sua' : 'Suas',
    doGasto = gastos === 1 ? 'Seu' : 'Seus';
  const fim = um ? (contas ? 'está guardada' : 'está guardado') : contas && !gastos ? 'estão guardadas' : 'estão guardados';
  const partes = contas && gastos ? `${daConta} ${c} e ${doGasto.toLowerCase()} ${g}` : contas ? `${daConta} ${c}` : `${doGasto} ${g}`;
  return `${partes} ${fim}`;
}
/* o gasto no cartão já está na fatura paga (gastoNoCartao em regras/dinheiro.ts): somar os dois contaria duas vezes */
const foraDaFatura = <G extends { bill_id?: string | null }>(gastos: G[], contas: { id: string }[]) => {
  const ids = new Set(contas.map(c => c.id));
  return gastos.filter(g => !g.bill_id || !ids.has(g.bill_id));
};
/* Finanças guardada (Gus 11/12/2026, C-02, DEC-M-081): depois do presente, a aba mostra o que a casa já anotou, fechado e inteiro.
   Os números são contagens do que a casa fez (não análise, DEC-M-063): contas guardadas, quanto foi anotado no mês e quantas
   contas foram pagas no mês. k = o mês (AAAA-MM-01) */
export function guardadoDaCasa(
  contas: { id: string; active?: boolean | null }[],
  pagamentos: { month: string; paid: boolean | null; amount: number | null }[],
  gastos: { day: string; amount: number; bill_id?: string | null }[],
  k: string,
) {
  const doMes = pagamentos.filter(p => p.month === k && p.paid);
  const anotado = doMes.reduce((a, p) => a + (p.amount || 0), 0) + foraDaFatura(gastos, contas).filter(g => String(g.day).startsWith(k.slice(0, 7))).reduce((a, g) => a + g.amount, 0);
  return { contas: contas.filter(c => c.active !== false).length, anotado: Math.round(anotado * 100) / 100, pagas: doMes.length };
}
/* um exemplo real do que abre: quem pagou o quê no mês (contas pagas e gastos), a maior primeiro; vazio sem ninguém */
export function quemPagouNoMes(
  pagamentos: { month: string; paid: boolean | null; paid_by: string | null; amount: number | null }[],
  gastos: { user_id: string; day: string; amount: number; bill_id?: string | null }[],
  k: string,
  contas: { id: string }[] = [],
) {
  const v: Record<string, number> = {};
  for (const p of pagamentos) if (p.month === k && p.paid && p.paid_by) v[p.paid_by] = (v[p.paid_by] || 0) + (p.amount || 0);
  for (const g of foraDaFatura(gastos, contas)) if (String(g.day).startsWith(k.slice(0, 7))) v[g.user_id] = (v[g.user_id] || 0) + g.amount;
  return Object.entries(v)
    .filter(([, x]) => x > 0)
    .map(([user_id, x]) => ({ user_id, v: Math.round(x * 100) / 100 }))
    .sort((a, b) => b.v - a.v);
}

/* o que tira o medo de assinar: com o presente ligado, os 14 dias; desligado (DEC-M-263), cancelar quando quiser */
export const RISCO_ZERO = PRESENTE_LIGADO ? `${PRESENTE_DIAS} dias de presente, sem cartão. No fim, volta ao Grátis sem cobrar.` : 'Cancele quando quiser, na loja.';

/* ---------- os dados de cada prévia ---------- */

export type Pessoa = { user_id: string; display_name: string };
const primeiroNome = (n: string) => n.trim().split(/\s+/)[0] || n;

/* Casa: as tarefas feitas nos últimos 7 dias, por morador (a maior primeiro); vazio sem duas pessoas com tarefas */
export function semanaDaCasa(conclusoes: { user_id: string; completed_at: string }[], membros: Pessoa[], agora = new Date()) {
  const desde = agora.getTime() - 7 * 864e5;
  const n: Record<string, number> = {};
  for (const c of conclusoes) if (new Date(c.completed_at).getTime() >= desde) n[c.user_id] = (n[c.user_id] || 0) + 1;
  const total = Object.values(n).reduce((a, b) => a + b, 0);
  const linhas = membros
    .filter(m => n[m.user_id])
    .map(m => ({ id: m.user_id, nome: primeiroNome(m.display_name), feitas: n[m.user_id], parte: n[m.user_id] / total }))
    .sort((a, b) => b.feitas - a.feitas);
  return linhas.length > 1 ? { total, linhas } : null;
}

/* Compras: quanto o mercado custou no mês (as compras registradas) */
export function mercadoDoMes(idas: { purchased_on: string; total: number | null }[], k: string) {
  const mes = k.slice(0, 7);
  const doMes = idas.filter(i => i.purchased_on.startsWith(mes));
  return { total: doMes.reduce((a, i) => a + (Number(i.total) || 0), 0), compras: doMes.length };
}

/* Compras: um produto comprado em dois mercados ou mais, com o último preço em cada um (o mais barato primeiro) e quanto economiza */
export function precoPorMercado(
  idas: { id: string; store: string | null; purchased_on: string }[],
  itens: { purchase_id: string; title: string; price: number | null; quantity?: string | null }[],
) {
  /* compara só medidas compatíveis (Codex no #373: 2 L por R$ 10 não é mais caro que 1 L por R$ 6): a chave é o produto e a medida;
     no mesmo tamanho em todos os mercados, compara o pacote como foi pago; senão, o preço por kg, litro ou unidade */
  const ida = new Map(idas.map(i => [i.id, i]));
  const por = new Map<string, { produto: string; m: Map<string, { loja: string; preco: number; v: number; suf: string; qtd: string; dia: string }> }>();
  for (const it of itens) {
    const c = ida.get(it.purchase_id);
    const loja = c?.store?.trim();
    if (!c || !loja || !(Number(it.price) > 0)) continue;
    const produto = it.title.trim(), qtd = (it.quantity ?? '').trim();
    const med = porMedida(Number(it.price), qtd || null);
    const k = `${produto.toLowerCase()}|${med.ck}`;
    if (!por.has(k)) por.set(k, { produto, m: new Map() });
    const m = por.get(k)!.m,
      kl = loja.toLowerCase(),
      ja = m.get(kl);
    if (!ja || c.purchased_on > ja.dia) m.set(kl, { loja, preco: Number(it.price), v: med.v, suf: med.suf, qtd, dia: c.purchased_on });
  }
  let melhor: { produto: string; lojas: { loja: string; preco: number }[]; economia: number; suf: string } | null = null;
  for (const { produto, m } of por.values()) {
    if (m.size < 2) continue;
    const vs = [...m.values()];
    const mesmo = vs.every(x => x.qtd === vs[0].qtd);
    const lojas = vs.map(x => ({ loja: x.loja, preco: mesmo ? x.preco : x.v })).sort((a, b) => a.preco - b.preco);
    const economia = lojas[lojas.length - 1].preco - lojas[0].preco;
    if (!melhor || economia > melhor.economia) melhor = { produto, lojas: lojas.slice(0, 3), economia, suf: mesmo ? '' : vs[0].suf };
  }
  return melhor && melhor.economia > 0 ? melhor : null;
}

/* Pessoal: a constância dos últimos 30 dias de cada hábito (dias com registro), até 3 */
export function constancia(habitos: { id: string; title: string }[], entradas: { goal_id: string; on_day: string; user_id: string }[], eu: string, hoje: string) {
  const desde = new Date(new Date(hoje + 'T12:00:00').getTime() - 29 * 864e5).toISOString().slice(0, 10);
  return habitos
    .slice(0, 3)
    .map(g => {
      const dias = new Set(entradas.filter(e => e.goal_id === g.id && e.user_id === eu && e.on_day >= desde && e.on_day <= hoje).map(e => e.on_day)).size;
      return { id: g.id, nome: g.title, dias, parte: dias / 30 };
    });
}

/* "o "Agora não" esconde o cartão daquela aba por 30 dias" */
export const DIAS_SEM_O_CARTAO = 30;
export const cartaoEscondido = (ate: string | null | undefined, hoje: string) => !!ate && ate > hoje;

/* as 5 linhas do resultado na tela do Plus, na ordem do cartão de Finanças */
export const RESULTADO_DO_PLUS: { titulo: string; detalhe: string }[] = [
  { titulo: 'O mês da casa fechado', detalhe: 'Para onde foi cada real, por categoria e por pessoa' },
  { titulo: 'Quem deve para quem', detalhe: 'O acerto calculado sozinho, pago num toque com Pix' },
  { titulo: 'O mercado contra o combinado', detalhe: 'Limites do mês que avisam antes de estourar' },
  { titulo: 'O preço de cada item, com o histórico', detalhe: 'Quanto subiu ou baixou desde a última vez, e onde sai mais barato' },
  { titulo: 'As contas da casa num lugar só', detalhe: 'Quem paga cada uma, e todos avisados quando alguém pagou' },
  { titulo: 'A Mya, para a casa toda', detalhe: 'Só no Plus. “Divide o aluguel meio a meio e me avisa no dia 5”' },
];

/* O que a pessoa está perdendo sem o Plus (Gus, 06/12/2026 20:02Z: "sempre que for sugerir no app o plus, mostre o que o usuário
   pode estar perdendo"). Só com número de verdade da casa, sem culpa nem exagero: cada linha diz o que já existe e fica fechado no
   Grátis. Até 3 linhas, na ordem do que mais pesa; sem dado nenhum, as duas que valem para todos (a IA e o mês que fecha). */
export type DadosDaPerda = {
  saiu: number; // o que já saiu no mês (contas pagas e gastos)
  itens: number; // quantas coisas somam o que saiu (contas pagas, gastos, compras e carro: itensQueSairam)
  divida: { quem: string; valor: number } | null; // o maior acerto da casa, com o nome de quem deve ("Você" para a pessoa)
  mesesAntes: number; // meses anteriores com algo anotado (o Grátis vê só o atual)
  idasComPreco: number; // idas ao mercado com preço por item (o histórico de preço é do Plus)
  mes: string; // "dezembro"
  faltam: number; // dias até o mês fechar
};
export function perdasDoGratis(p: DadosDaPerda): string[] {
  const l: string[] = [];
  if (p.saiu > 0) l.push(`${brl(p.saiu)} já saíram em ${p.mes}${p.itens ? `, somando ${p.itens} ${p.itens === 1 ? 'item' : 'itens'}` : ''}. No Grátis, você não vê para onde foi.`);
  if (p.divida && p.divida.valor > 0) l.push(`${p.divida.quem === 'Você' ? 'Você deve' : `${p.divida.quem} deve`} ${brl(p.divida.valor)} na casa. No Grátis, o acerto não aparece.`);
  if (p.mesesAntes > 0) l.push(`${p.mesesAntes === 1 ? '1 mês anotado fica fechado' : `${p.mesesAntes} meses anotados ficam fechados`}. Nada é apagado: volta tudo no Plus.`);
  if (p.idasComPreco > 0) l.push(`${p.idasComPreco === 1 ? '1 ida ao mercado' : `${p.idasComPreco} idas ao mercado`} com preço, sem o histórico de cada item.`);
  l.push(`${p.faltam <= 1 ? `${p.mes[0].toUpperCase()}${p.mes.slice(1)} sai da tela amanhã` : `Em ${p.faltam} dias, ${p.mes} sai da tela`}, e o Grátis não guarda para comparar.`);
  l.push('A Mya, que monta tudo por uma frase, fica no Plus.');
  return l.slice(0, 3);
}

/* "Na sua casa, hoje", na tela do Plus (Marcel, 31/12/2026, DEC-M-265): o que a casa já anotou e o que o Plus tira disso. Só o que
   aconteceu: o zero some, nada é estimado, e cada frase é verdade no Grátis de hoje. Até 3, na ordem do que mais pesa. */
export type NumeroDaCasa = { chave: 'saiu' | 'feitas' | 'contas' | 'precos'; numero: string; hoje: string; plus: string };
export function numerosDaCasa(p: {
  saiu: number;
  mes: string; // "dezembro"
  k: string; // o mês, AAAA-MM-01
  moradores: number;
  conclusoes: { completed_at: string }[];
  contas: { active?: boolean | null; recurring?: boolean | null; month?: string | null }[];
  idasComPreco: number;
}): NumeroDaCasa[] {
  const l: NumeroDaCasa[] = [];
  const mes = p.k.slice(0, 7);
  const feitas = p.conclusoes.filter(c => c.completed_at.slice(0, 7) === mes).length;
  const soDesteMes = p.contas.filter(c => c.active !== false && c.recurring === false && String(c.month ?? '').slice(0, 7) === mes).length;
  if (p.saiu > 0) l.push({ chave: 'saiu', numero: brl(p.saiu), hoje: `já saíram em ${p.mes}.`, plus: 'O Plus mostra para onde foi e quanto ainda dá.' });
  if (p.moradores > 1 && feitas > 0)
    l.push({ chave: 'feitas', numero: String(feitas), hoje: `${feitas === 1 ? 'tarefa feita' : 'tarefas feitas'} em ${p.mes}.`, plus: 'O Plus mostra quem fez cada parte.' });
  if (soDesteMes > 0)
    l.push({
      chave: 'contas',
      numero: String(soDesteMes),
      hoje: soDesteMes === 1 ? 'conta entrou só neste mês.' : 'contas entraram só neste mês.',
      plus: 'No Plus, todas as que se repetem voltam sozinhas.',
    });
  if (p.idasComPreco > 0)
    l.push({
      chave: 'precos',
      numero: String(p.idasComPreco),
      hoje: p.idasComPreco === 1 ? 'compra com os preços guardados.' : 'compras com os preços guardados.',
      plus: 'O Plus mostra quanto cada coisa subiu e onde sai mais barato.',
    });
  return l.slice(0, 3);
}
/* quanto o anual economiza em um ano pago mês a mês, em reais (R$ 78,90): a mesma conta da âncora (anoNoMensal) */
export const economiaEmReais = (mes = PLAN_MONEY.plus.mes, ano = PLAN_MONEY.plus.ano) => Math.round((mes * 12 - ano) * 100) / 100;

/* as cores das janelas da casa que acende, na ordem: mercado, contas, tarefas, preços e a Mya (contraste em __tests__/seda.test.ts) */
export const CORES_DAS_JANELAS = ['cat-casa', 'cat-servicos', 'cat-limpeza', 'cat-compras', 'acao'] as const;
