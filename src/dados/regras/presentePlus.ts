/* O que o Plus fez pela casa durante o presente de 14 dias (pente fino comercial do Plus, Gus 13/12/2026, DEC-M-163; prints
   project-files/plus-vieses/v1 3, 4 e 5). Efeito dotação e retribuição: a pessoa vê o que o Plus fez por ela, com os números de
   verdade da casa, no cartão do Plus (Seu perfil), no aviso de 2 dias antes e na janela do fim. Só o que aconteceu: o que é zero
   não aparece e nada é estimado. As "vezes que a Mya ajudou" vêm do uso que o servidor mandou (pedidos do presente, que não
   voltam no dia 1); sem esse número, a linha não aparece. Regras puras: a tela passa os dados e recebe as linhas. */

export type LinhaDoFeito = { chave: 'contas' | 'mya' | 'revezou' | 'pagas' | 'feitas' | 'gastos' | 'dividas'; titulo: string; numero: number; detalhe: string | null };

type Tarefa = { id: string; title: string; recurrence_days?: number | null; opts?: unknown };

/* "Luz", "Luz e Água", "Luz, Água e Gás", "Luz, Água, Gás e mais 2" */
export function listaCurta(nomes: string[]): string | null {
  const l = [...new Set(nomes.map(n => n.trim()).filter(Boolean))];
  if (!l.length) return null;
  if (l.length > 3) return `${l.slice(0, 3).join(', ')} e mais ${l.length - 3}`;
  return l.length === 1 ? l[0] : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`;
}

/* a tarefa que reveza entre duas pessoas ou mais (opts.r, regras/tarefas.ts) e se repete */
export function revezaEntreVoces(t: Tarefa) {
  const o = t.opts as { r?: unknown } | null | undefined;
  return !!t.recurrence_days && Array.isArray(o?.r) && o.r.length >= 2;
}

export function feitoPeloPlus(
  d: {
    contas: { title: string; active: boolean; recurring: boolean }[];
    tarefas: Tarefa[];
    conclusoes: { task_id: string | null; title: string; completed_at: string }[];
    pagamentos: { paid: boolean | null; paid_on: string | null }[];
    gastos: { day: string }[];
  },
  de: string,
  ate: string,
  myaVezes: number | null,
): LinhaDoFeito[] {
  const no = (s: string | null | undefined) => !!s && s.slice(0, 10) >= de && s.slice(0, 10) <= ate;
  const repetem = d.contas.filter(c => c.active !== false && c.recurring !== false);
  const rodizio = d.tarefas.filter(revezaEntreVoces);
  const ids = new Set(rodizio.map(t => t.id)),
    titulos = new Set(rodizio.map(t => t.title));
  const feitas = d.conclusoes.filter(c => no(c.completed_at));
  const revezou = feitas.filter(c => (c.task_id && ids.has(c.task_id)) || titulos.has(c.title));
  const linhas: LinhaDoFeito[] = [
    { chave: 'contas', titulo: 'Contas que voltam sozinhas', numero: repetem.length, detalhe: listaCurta(repetem.map(c => c.title)) },
    { chave: 'mya', titulo: 'Vezes que a Mya ajudou', numero: Math.max(0, myaVezes ?? 0), detalhe: null },
    { chave: 'revezou', titulo: 'Tarefas feitas no revezamento', numero: revezou.length, detalhe: listaCurta(revezou.map(c => c.title.toLowerCase())) },
    { chave: 'pagas', titulo: 'Contas pagas, com aviso à casa', numero: d.pagamentos.filter(p => p.paid && no(p.paid_on)).length, detalhe: null },
    /* sem revezamento, as tarefas feitas no período contam (o que a casa fez com o Plus aberto) */
    { chave: 'feitas', titulo: 'Tarefas feitas', numero: revezou.length ? 0 : feitas.length, detalhe: null },
    { chave: 'gastos', titulo: 'Gastos anotados', numero: d.gastos.filter(g => no(g.day)).length, detalhe: null },
  ];
  return linhas.filter(l => l.numero > 0);
}

/* o que muda no Grátis, numa frase só, igual no aviso de 2 dias e no fim do presente */
export const FRASE_NO_GRATIS = 'No Grátis, Finanças fica guardada, sem nada apagado. Só 3 contas e 3 tarefas seguem se repetindo, e a Mya só anota.';

/* o preço por dia (enquadramento, Gus 13/12/2026, DEC-M-164): só no cartão do plano e no aviso do presente; o resto do app segue
   com um jeito só (por mês e por pessoa, varredura de UX de 06/12/2026). Anual: o valor do ano em 365 dias; mensal: em 30 */
export const porDia = (valor: number, per: 'mes' | 'ano') => Math.floor((valor / (per === 'ano' ? 365 : 30)) * 100) / 100;
/* a âncora verdadeira do anual: o mesmo ano pago mês a mês */
export const anoNoMensal = (mes: number) => Math.round(mes * 12 * 100) / 100;

/* a mensagem de "Combinar com a casa" (DEC-M-165, print 2): o Plus Casa vale para todos da casa, então quem quer assinar manda
   aos outros quanto dá para cada um. Quem assina paga pela loja; a divisão é combinada entre eles, o Homya não cobra mais ninguém */
export function mensagemDaCasa(o: { para: string[]; porPessoaMes: string; presenteLivre: boolean; dias: number; link: string }) {
  const nomes = listaCurta(o.para);
  const oi = nomes && o.para.length <= 3 ? `${nomes}, bora` : 'Bora';
  return [
    `${oi} pôr o Homya Plus na casa?`,
    'As contas se repetem sozinhas, o app avisa quando alguém paga, e a Mya monta o mês por uma frase.',
    `No anual dá ${o.porPessoaMes} por mês para cada um.${o.presenteLivre ? ` Os primeiros ${o.dias} dias são de presente, sem cartão.` : ''}`,
    o.link,
  ].join('\n\n');
}
