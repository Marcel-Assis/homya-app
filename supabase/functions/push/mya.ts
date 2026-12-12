// As ideias da Mya que viram aviso no celular (Gus aprovou em 12/12/2026, prints notificacoes-mya/1 e 2, DEC-M-108).
// A mesma ideia que a Mya mostra na aba (src/dados/regras/cartaoDaIA.ts), só quando o caso acontece, num horário fixo da casa:
// 9h (dia cheio, atrasadas), sábado 10h (tarefa fixa parada, compra que costuma acabar), 18h (hábito parado), domingo 18h (casa
// desigual), 19h (limite e mês apertado, pelo que Finanças calculou no aparelho), domingo 19h (a semana) e logo depois de uma compra
// (preço que subiu). No máximo 1 por dia (dentro do limite de avisos), a mesma ideia não volta por 7 dias (as do mês, no mês).
// No Grátis (a Mya é do Plus, DEC-M-062): um aviso por semana, domingo 19h, com o que a Mya teria feito (o que a pessoa perde).
// Sem Deno nem rede: testado em __tests__/push-mya.test.ts. O index.ts lê o banco, escolhe o horário e manda.
// @ts-ignore o Deno exige a extensão .ts; o tsc do app só aceitaria com allowImportingTsExtensions (os tipos continuam valendo)
import { lista, primeiroNome, type Texto } from "./textos.ts";

export type Horario = "9" | "10-sab" | "18" | "18-dom" | "19" | "19-dom";
export type TarefaMya = { id: string; title: string; due_date: string; private?: boolean | null; created_by?: string | null; assigned_to?: string | null; recurrence_days?: number | null; opts?: { b?: unknown } | null };
export type FeitaMya = { user_id: string; completed_at: string; private?: boolean | null };
export type ComprasMya = { itens: { title: string; dia: string }[]; naLista: string[] };
export type HabitoMya = { id: string; title: string; created_at: string; ultimo: string | null };
/* o que Finanças calculou no aparelho (o mesmo número da tela): o tipo de gasto mais perto do limite e quanto falta no mês */
export type FinancasMya = { mes: string; casa?: string | null; limite?: { cat: string; gasto: number; limite: number } | null; falta?: number | null };
export type DadosMya = {
  hoje: string; // AAAA-MM-DD no fuso da casa
  eu: string;
  membros: { user_id: string; display_name?: string | null; role?: string | null }[];
  sozinho: boolean;
  tarefas: TarefaMya[]; // as abertas da casa
  feitas: FeitaMya[]; // as concluídas dos últimos 7 dias (da casa toda)
  compras?: ComprasMya;
  habitos?: HabitoMya[]; // os hábitos ativos da pessoa, com o último registro
  financas?: FinancasMya | null;
  semana?: { tarefas: number; contas: number }; // o que a pessoa fez nos últimos 7 dias
};
export type IdeiaMya = Texto & { chave: string; pedido: string; de?: "eu"; mensal?: boolean };

const dias = (de: string, ate: string) => Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 864e5);
const somar = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
export const reaisRedondos = (v: number) => "R$ " + Math.round(v).toLocaleString("pt-BR");
const vezes = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/* as tarefas que a pessoa vê como dela: as dela, as sem dono e nunca as "só eu" de outra pessoa */
const minhas = (d: DadosMya) => d.tarefas.filter((t) => !t.opts?.b && (!t.private || t.created_by === d.eu) && (!t.assigned_to || t.assigned_to === d.eu));

function atrasadas(d: DadosMya): IdeiaMya | null {
  const n = minhas(d).filter((t) => t.due_date < d.hoje).length;
  return n >= 3 ? { chave: "h-atrasadas", title: `${n} tarefas atrasadas`, body: "A Mya espalha pelos próximos dias. Você só confirma.", pedido: "Reorganiza minhas tarefas atrasadas pelos próximos dias" } : null;
}
function diaCheio(d: DadosMya): IdeiaMya | null {
  const n = minhas(d).filter((t) => t.due_date === d.hoje).length;
  return n >= 6 ? { chave: "h-lotado", title: "Seu dia está cheio", body: `São ${n} tarefas hoje. A Mya pode passar algumas para amanhã. Toque para ver.`, pedido: "Meu dia está cheio. Passa o que pode esperar para os próximos dias" } : null;
}
function casaDesigual(d: DadosMya): IdeiaMya | null {
  if (d.sozinho || d.membros.length < 2) return null;
  const semana = d.feitas.filter((c) => !c.private && c.completed_at.slice(0, 10) > somar(d.hoje, -7));
  if (semana.length < 6) return null;
  const por = new Map<string, number>();
  semana.forEach((c) => por.set(c.user_id, (por.get(c.user_id) ?? 0) + 1));
  for (const m of d.membros) if (m.role !== "dependent" && !por.has(m.user_id)) por.set(m.user_id, 0);
  const [a, b] = [...por.entries()].sort((x, y) => y[1] - x[1]);
  if (!b || a[1] / semana.length < 0.65) return null;
  const nome = (u: string) => (u === d.eu ? "você" : primeiroNome(d.membros.find((m) => m.user_id === u)?.display_name) || "alguém");
  const quemA = nome(a[0]), quemB = nome(b[0]);
  return {
    chave: "c-desigual", title: "A casa dividiu diferente",
    body: `Esta semana ${quemA} fez ${vezes(a[1], "tarefa", "tarefas")} e ${quemB} ${b[1]}. A Mya sugere um revezamento justo.`,
    pedido: "Revisa a divisão das tarefas da casa para ficar mais justa",
  };
}
function tarefaParada(d: DadosMya): IdeiaMya | null {
  const t = d.tarefas
    .filter((x) => !x.private && !x.opts?.b && x.recurrence_days && x.due_date <= somar(d.hoje, -14) && (!x.assigned_to || x.assigned_to === d.eu))
    .sort((x, y) => x.due_date.localeCompare(y.due_date))[0];
  if (!t) return null;
  const sem = Math.floor(dias(t.due_date, d.hoje) / 7);
  const casa = !d.sozinho && d.membros.length > 1;
  return {
    chave: `c-parada-${t.id}`, title: `Faz ${sem === 2 ? "2 semanas" : `${sem} semanas`} sem ${t.title}`,
    body: casa ? "A Mya pode pôr no dia de alguém da casa." : "A Mya põe de volta num dia bom desta semana.",
    pedido: `A tarefa "${t.title}" está parada. Põe de volta num dia bom desta semana`,
  };
}
/** o que a casa compra de tempos em tempos (3 vezes ou mais em 90 dias) e já passou do tempo de comprar de novo */
export function acabando(c: ComprasMya | undefined, hoje: string): { nomes: string[]; cada: number; faz: number } | null {
  if (!c) return null;
  const naLista = new Set(c.naLista.map(norm));
  const por = new Map<string, { nome: string; dias: Set<string> }>();
  for (const i of c.itens) {
    if (i.dia < somar(hoje, -90) || !i.title?.trim()) continue;
    const k = norm(i.title), x = por.get(k) ?? { nome: i.title.trim(), dias: new Set<string>() };
    x.dias.add(i.dia);
    por.set(k, x);
  }
  const vencidos = [...por.entries()]
    .filter(([k, x]) => !naLista.has(k) && x.dias.size >= 3)
    .map(([, x]) => {
      const ds = [...x.dias].sort();
      const cada = Math.round(dias(ds[0], ds[ds.length - 1]) / (ds.length - 1));
      return { nome: x.nome, cada, faz: dias(ds[ds.length - 1], hoje) };
    })
    .filter((x) => x.cada >= 3 && x.cada <= 45 && x.faz > x.cada && x.faz <= x.cada * 2)
    .sort((a, b) => b.faz / b.cada - a.faz / a.cada);
  if (!vencidos.length) return null;
  const top = vencidos.slice(0, 2);
  return { nomes: top.map((x) => x.nome), cada: top[0].cada, faz: top[0].faz };
}
function comprasAcabando(d: DadosMya): IdeiaMya | null {
  const a = acabando(d.compras, d.hoje);
  if (!a) return null;
  const quem = d.sozinho || d.membros.length < 2 ? "Você compra" : "Vocês compram";
  return {
    chave: `co-acabando-${a.nomes.map(norm).join("-")}`, title: `${lista(a.nomes)} ${a.nomes.length > 1 ? "devem estar acabando" : "deve estar acabando"}`,
    body: `${quem} a cada ${a.cada} dias e já faz ${a.faz}. Pôr na lista?`, pedido: `Põe ${lista(a.nomes)} na lista de compras`,
  };
}
function habitoParado(d: DadosMya): IdeiaMya | null {
  const h = (d.habitos ?? []).find((x) => dias(x.created_at.slice(0, 10), d.hoje) >= 7 && x.ultimo && dias(x.ultimo, d.hoje) === 7);
  return h ? { chave: `p-parado-${h.id}`, title: `${h.title} está parado`, body: "Faz 7 dias. A Mya sugere um jeito leve de recomeçar.", pedido: `Quero voltar com o hábito "${h.title}". Monta um jeito leve de recomeçar`, de: "eu" } : null;
}
function limite(d: DadosMya): IdeiaMya | null {
  const f = d.financas, l = f?.limite;
  if (!f || f.mes !== d.hoje.slice(0, 7) || !l || l.limite <= 0 || l.gasto < l.limite * 0.8) return null;
  const fim = new Date(Date.UTC(+d.hoje.slice(0, 4), +d.hoje.slice(5, 7), 0)).getUTCDate(), faltam = fim - +d.hoje.slice(8, 10);
  const passou = l.gasto >= l.limite;
  return {
    chave: `f-limite-${norm(l.cat)}-${f.mes}`, mensal: true, title: `${l.cat} ${passou ? "passou do limite" : "quase no limite"}`,
    body: `Já foram ${reaisRedondos(l.gasto)} de ${reaisRedondos(l.limite)}${faltam > 0 ? ` e faltam ${vezes(faltam, "dia", "dias")}` : ""}. A Mya mostra onde ajustar.`,
    pedido: `${l.cat} está quase no limite do mês. Onde dá para segurar até o fim do mês?`,
  };
}
function apertado(d: DadosMya): IdeiaMya | null {
  const f = d.financas;
  if (!f || f.mes !== d.hoje.slice(0, 7) || +d.hoje.slice(8, 10) < 20 || !f.falta || f.falta <= 0) return null;
  return {
    chave: `f-aperto-${f.mes}`, mensal: true, title: "O mês está apertado",
    body: `No ritmo de agora, faltam ${reaisRedondos(f.falta)} até o fim do mês. A Mya monta um plano.`,
    pedido: "Este mês vai passar da minha renda. O que dá para adiar, dividir ou cortar?",
  };
}
function suaSemana(d: DadosMya): IdeiaMya {
  const s = d.semana ?? { tarefas: 0, contas: 0 };
  const feito = [s.tarefas ? `fez ${vezes(s.tarefas, "tarefa", "tarefas")}` : "", s.contas ? `pagou ${vezes(s.contas, "conta", "contas")}` : ""].filter(Boolean);
  return {
    chave: `p-semana-${d.hoje}`, title: "Sua semana com a Mya",
    body: feito.length ? `Você ${feito.join(" e ")}. Toque para ver o que vem na próxima.` : "Toque para ver o que vem na próxima semana.",
    pedido: "Como foi a minha semana e o que vem na próxima?",
  };
}

/** as ideias de um horário, da mais urgente para a menos (o index.ts manda a primeira que ainda não saiu nos últimos dias) */
export function ideiasDoHorario(h: Horario, d: DadosMya): IdeiaMya[] {
  const so = (...xs: (IdeiaMya | null)[]) => xs.filter((x): x is IdeiaMya => !!x);
  if (h === "9") return so(atrasadas(d), diaCheio(d));
  if (h === "10-sab") return so(tarefaParada(d), comprasAcabando(d));
  if (h === "18") return so(habitoParado(d));
  if (h === "18-dom") return so(casaDesigual(d), habitoParado(d));
  if (h === "19") return so(limite(d), apertado(d));
  return [suaSemana(d)];
}

/** depois de uma compra: o item que mais subiu (15% ou mais) desde a compra anterior dele */
/* price é o total da linha: só compara a mesma quantidade ("2" com "2", "1 kg" com "1 kg"; vazio = 1), para não chamar de alta o dobro levado (Codex #461) */
const qtd = (q?: string | null) => norm(String(q ?? "")).replace(/\s+/g, " ").replace(/^1( un| unidade)?$/, "") || "1";
export function precoQueSubiu(agora: { title: string; price: number | null; quantity?: string | null }[], antes: { title: string; price: number | null; quantity?: string | null; dia: string }[], compra: string): IdeiaMya | null {
  const chave = (i: { title: string; quantity?: string | null }) => `${norm(i.title)}|${qtd(i.quantity)}`;
  const ant = new Map<string, { p: number; dia: string }>();
  for (const i of antes) {
    if (!i.price || i.price <= 0) continue;
    const k = chave(i), x = ant.get(k);
    if (!x || i.dia > x.dia) ant.set(k, { p: Number(i.price), dia: i.dia });
  }
  const sub = agora
    .filter((i) => i.price && i.price > 0 && ant.has(chave(i)))
    .map((i) => ({ nome: i.title.trim(), de: ant.get(chave(i))!.p, para: Number(i.price) }))
    .map((x) => ({ ...x, p: x.para / x.de - 1 }))
    .filter((x) => x.p >= 0.15 && x.p <= 3)
    .sort((a, b) => b.p - a.p)[0];
  if (!sub) return null;
  const r = (v: number) => "R$ " + v.toFixed(2).replace(".", ",");
  return {
    chave: `co-preco-${compra}`, title: `${sub.nome} subiu ${Math.round(sub.p * 100)}%`,
    body: `Antes ${r(sub.de)}, agora ${r(sub.para)}. A Mya compara os mercados onde vocês compram.`,
    pedido: `Onde ${sub.nome} sai mais barato entre os mercados onde a gente compra?`,
  };
}

/** Grátis, domingo 19h: o que a Mya teria feito nesta semana (até 2 exemplos); nada de verdade = sem aviso */
export function avisoDoGratis(d: DadosMya): Texto | null {
  const frases: string[] = [];
  const at = minhas(d).filter((t) => t.due_date < d.hoje).length;
  if (at >= 3) frases.push(`reorganizaria ${at} tarefas atrasadas`);
  const l = d.financas?.mes === d.hoje.slice(0, 7) ? d.financas?.limite : null;
  if (l && l.limite > 0 && l.gasto >= l.limite * 0.8) frases.push(`avisaria que ${l.cat.toLowerCase()} chegou a ${Math.round((l.gasto / l.limite) * 100)}% do limite`);
  if (casaDesigual(d)) frases.push("sugeriria uma divisão mais justa das tarefas");
  const p = tarefaParada(d);
  if (p) frases.push(`poria ${p.title.replace(/^Faz \d+ semanas sem /, "")} de volta na semana`);
  const a = acabando(d.compras, d.hoje);
  if (a) frases.push(`lembraria que ${lista(a.nomes)} ${a.nomes.length > 1 ? "deviam estar acabando" : "devia estar acabando"}`);
  if (!frases.length) return null;
  const voce = d.sozinho || d.membros.length < 2 ? "você" : "vocês";
  return {
    title: frases.length === 1 ? `A Mya teve uma ideia para ${voce}` : `A Mya teve ${frases.length} ideias para ${voce}`,
    body: `Ela ${lista(frases.slice(0, 2), 2)}. Veja com o Plus.`,
  };
}

/** o horário da Mya que vale agora na casa (a janela de 15 min do agendamento de 5 em 5), ou null */
export function horarioDaMya(hm: string, dow: number): Horario | null {
  const [h, m] = hm.split(":").map(Number);
  if (m >= 15) return null;
  if (h === 9) return "9";
  if (h === 10 && dow === 6) return "10-sab";
  if (h === 18) return dow === 0 ? "18-dom" : "18";
  if (h === 19) return dow === 0 ? "19-dom" : "19";
  return null;
}
