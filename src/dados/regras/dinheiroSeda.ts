/* As regras sem tela de Finanças na Homya Seda (Gus, 04/12/2026, DEC-M-020: "o mês e o acerto ficam em Finanças").
   - o cartão do mês: quanto falta pagar, a pílula (em dia, atrasadas, tudo pago) e quantas contas do mês já foram pagas;
   - a coluna da esquerda da conta na lista (o dia da semana e o dia do vencimento);
   - a frase de quem deve a quem no acerto;
   - as sugestões do campo da IA, do que dá para pedir sobre o dinheiro da casa. */
import type { TomSeda } from './hojeSeda';

const SIGLAS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

/* a coluna da conta: "QUA" e "10" (o vencimento no mês aberto) */
export function colunaDaConta(venc: string): { semana: string; dia: string } {
  const [a, m, d] = venc.slice(0, 10).split('-').map(Number);
  return { semana: SIGLAS[new Date(a, m - 1, d).getDay()], dia: String(d) };
}

export type CartaoDoMes = {
  rotulo: string;
  pilula: { tom: TomSeda; texto: string } | null;
  /* "3 de 8 pagas", com a barra de segmentos */
  pagas: number;
  total: number;
  contagem: string;
};

/* o alto do cartão do mês: o rótulo, a pílula do estado e quantas contas já foram pagas.
   abertas: as que faltam pagar no mês; atrasadas: as vencidas (do mês e de meses antes); pagas: as pagas do mês */
export function cartaoDoMes(o: { mes: string; ultimoDia: number; passou: boolean; abertas: number; atrasadas: number; pagas: number; semValor: number }): CartaoDoMes {
  const total = o.abertas + o.pagas;
  const rotulo = o.passou ? `FICOU SEM PAGAR EM ${o.mes.toUpperCase()}` : `FALTA PAGAR ATÉ ${o.ultimoDia} DE ${o.mes.toUpperCase()}`;
  const pilula: CartaoDoMes['pilula'] = !total
    ? null
    : o.atrasadas && !o.passou
      ? { tom: 'erro', texto: n(o.atrasadas, 'atrasada', 'atrasadas') }
      : !o.abertas
        ? { tom: 'ok', texto: 'tudo pago' }
        : o.semValor
          ? { tom: 'alerta', texto: n(o.semValor, 'sem valor', 'sem valor') }
          : { tom: 'ok', texto: 'em dia' };
  const contagem = !total ? 'Nenhuma conta no mês' : !o.abertas ? n(total, 'conta paga', 'contas pagas') : `${o.pagas} de ${n(total, 'conta paga', 'contas pagas')}`;
  return { rotulo, pilula, pagas: o.pagas, total, contagem };
}

/* quem deve a quem, do seu lado: "Marcel te deve", "Você deve a Marcel", "Ana deve a Marcel" */
export function fraseDoAcerto(de: string, para: string, eu: string | null, nome: (u: string) => string): string {
  if (de === eu) return `Você deve a ${nome(para)}`;
  if (para === eu) return `${nome(de)} te deve`;
  return `${nome(de)} deve a ${nome(para)}`;
}

/* a linha do acerto no molde de lista (peças iguais, DEC-M-187): quem deve e quanto no título, a quem e o mês no detalhe; a ação
   (Acertar, Recebi) vai numa pílula na própria linha, sem botão preto */
export function linhaDoAcerto(de: string, para: string, eu: string | null, nome: (u: string) => string, valor: string, mes: string): { titulo: string; detalhe: string } {
  const quando = `acerto de ${mes}`;
  if (de === eu) return { titulo: `Você deve ${valor}`, detalhe: `a ${nome(para)} · ${quando}` };
  if (para === eu) return { titulo: `${nome(de)} te deve ${valor}`, detalhe: quando };
  return { titulo: `${nome(de)} deve ${valor}`, detalhe: `a ${nome(para)} · ${quando}` };
}

/* as sugestões do campo da IA em Finanças: o que dá para pedir sobre as contas, os gastos e o acerto */
/* as frases seguem o que a casa já tem (Gus 10/12/2026: "mesmo que eu já tenha feito algo ela continua aparecendo?"): o que já existe sai e vira uma pergunta sobre ele */
/* as frases do campo da Mya são convites (Gus 28/12/2026): o que levaria vários passos à mão ou uma conclusão tirada dos dados;
   nunca o que a tela já mostra ("O que falta hoje?") nem o que se faz num toque (atribuir uma tarefa, marcar que pagou) */
export function sugestoesDoDinheiro(o: { conta?: string | null; acerto?: boolean; temLuz?: boolean; temRenda?: boolean }): string[] {
  const L = ['Quanto ainda dá para gastar até o fim do mês?'];
  if (o.temRenda === false) L.push('Monta o orçamento da casa para este mês');
  L.push('Onde dá para cortar este mês?');
  if (o.temLuz) L.push('A luz subiu nos últimos meses?');
  if (o.acerto) L.push('Quem deve quanto na casa?');
  return L;
}

/* a parte da barra (0 a 1) de um limite: o que já foi do limite, sem passar do fim */
export const partDoLimite = (v: number, L: number) => (L > 0 ? Math.max(0, Math.min(1, v / L)) : 0);

/* a cor das barras de "Para onde foi" é a do tipo (corDoTipo, em hojeSeda.ts), a mesma da faixa da conta na lista */
export { corDoTipo } from './hojeSeda';

/* quando foi o gasto: "hoje", "ontem", o dia da semana nesta semana, senão "dia 3" */
export function quandoFoi(dia: string, hoje: string): string {
  const [a, m, d] = dia.slice(0, 10).split('-').map(Number);
  const [ha, hm, hd] = hoje.slice(0, 10).split('-').map(Number);
  const dias = Math.round((Date.UTC(ha, hm - 1, hd) - Date.UTC(a, m - 1, d)) / 864e5);
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias > 1 && dias < 7) return SIGLAS[new Date(a, m - 1, d).getDay()].toLowerCase();
  return `dia ${d}`;
}

/* O mês numa tela (Finanças à altura do nome, Gus 06/12/2026: o que a planilha do orçamento faz): cada tipo com o que já saiu e o previsto
   (o limite do Plano, quando há; senão, o que já saiu mais o que ainda vem nas contas do mês), a parte que já foi e o tom da barra;
   embaixo, o total previsto e a sobra prevista (a renda menos o previsto). real e prev: os tipos de totalDoMes com e sem soReal */
export type LinhaDoMes = { tipo: string; saiu: number; previsto: number; limite: boolean; parte: number; tom: 'ok' | 'alerta' | 'erro' };
export function mesNumaTela(real: Record<string, number>, prev: Record<string, number>, lims: { c: string; L: number }[], renda: number) {
  const L = new Map(lims.map(x => [x.c, x.L]));
  const tipos = [...new Set([...Object.keys(prev), ...Object.keys(real), ...L.keys()])];
  const linhas: LinhaDoMes[] = tipos
    .map(t => {
      const saiu = Math.round((real[t] || 0) * 100) / 100;
      const limite = L.has(t);
      /* o limite nunca diminui o que já se sabe que vem (a conta aberta maior que o limite entra inteira na sobra; Codex no #385) */
      const teto = limite ? L.get(t)! : 0;
      const previsto = Math.round(Math.max(teto, prev[t] || 0, saiu) * 100) / 100;
      const parte = previsto > 0 ? Math.min(1, saiu / previsto) : saiu > 0 ? 1 : 0;
      const passou = limite ? saiu > teto + 0.004 || (prev[t] || 0) > teto + 0.004 : saiu > previsto + 0.004;
      const tom: LinhaDoMes['tom'] = passou ? 'erro' : limite && saiu / (teto || 1) >= 0.8 ? 'alerta' : 'ok';
      return { tipo: t, saiu, previsto, limite, parte, tom };
    })
    .filter(x => x.saiu > 0 || x.previsto > 0)
    .sort((a, b) => b.previsto - a.previsto || b.saiu - a.saiu);
  const previsto = Math.round(linhas.reduce((s, x) => s + Math.max(x.previsto, x.saiu), 0) * 100) / 100;
  const saiu = Math.round(linhas.reduce((s, x) => s + x.saiu, 0) * 100) / 100;
  return { linhas, previsto, saiu, sobra: Math.round((renda - previsto) * 100) / 100 };
}

/* O mês fechou (Finanças à altura do nome, Gus 06/12/2026): do dia 1 ao 3, no alto de Finanças, o resumo do mês que passou, como a
   aba da planilha que se fecha: quanto saiu, quanto sobrou da renda, onde passou do limite e a comparação com o mês de antes.
   null sem nada anotado no mês que passou, ou depois do dia 3 */
/* sobra: a mesma do cartão (a renda menos o que saiu e o que foi guardado; Gus 13/12/2026: o guardado não conta como sobra) */
export function mesQueFechou(o: { hoje: string; saiu: number; renda: number; saiuAntes: number; passaram: string[]; nomeMes: string; sobra?: number }) {
  if (+o.hoje.slice(8, 10) > 3 || !(o.saiu > 0)) return null;
  const sobra = Math.round((o.sobra ?? o.renda - o.saiu) * 100) / 100;
  const dif = o.saiuAntes > 0 ? Math.round(((o.saiu - o.saiuAntes) / o.saiuAntes) * 100) : null;
  const linhas: string[] = [];
  if (o.renda > 0) linhas.push(sobra >= 0 ? `Sobraram ${brlCurto(sobra)} da renda.` : `Saiu ${brlCurto(-sobra)} a mais do que entrou.`);
  if (dif != null && dif !== 0) linhas.push(dif < 0 ? `Saiu ${-dif}% menos que no mês anterior.` : `Saiu ${dif}% mais que no mês anterior.`);
  if (o.passaram.length) linhas.push(`Passou do limite em ${o.passaram.join(', ')}.`);
  else if (o.renda > 0) linhas.push('Nenhum limite estourado.');
  return { titulo: `${o.nomeMes.slice(0, 1).toUpperCase()}${o.nomeMes.slice(1)} fechou: saiu ${brlCurto(o.saiu)}`, linhas };
}
const brlCurto = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ---------- Finanças no redesenho aprovado pelo Gus em 10/12/2026 (etapa 1, print 4-financas-v3) ---------- */

/* o número principal do cartão: no mês aberto e nos que vêm, sempre "Falta pagar" (R$ 0,00 com a pílula "tudo pago" quando acaba),
   e "Vai sobrar" fica na segunda linha (Gus, 10/12/2026: o destaque não troca de sentido). O mês que passou, com tudo pago e renda,
   diz o que sobrou ou faltou; senão, o que ficou sem pagar */
export function destaqueDoMes(o: { mes: string; passou: boolean; falta: number; abertas: number; sobra: number; renda: number }): { rotulo: string; v: number; sobra: boolean; negativo: boolean } {
  if (o.passou && !o.abertas && o.renda > 0)
    return { rotulo: o.sobra >= 0 ? `Sobrou em ${o.mes}` : `Faltou em ${o.mes}`, v: Math.abs(o.sobra), sobra: true, negativo: o.sobra < 0 };
  return { rotulo: o.passou ? `Ficou sem pagar em ${o.mes}` : `Falta pagar em ${o.mes}`, v: o.falta, sobra: false, negativo: false };
}

/* a pílula do cartão: "3 contas · até dia 27" (o último vencimento que falta), "1 atrasada" ou "tudo pago" */
export function pilulaDoMes(o: { abertas: number; atrasadas: number; ultimoVencimento: number | null; passou: boolean; total: number }): { tom: TomSeda; texto: string } | null {
  if (!o.total) return null;
  if (o.atrasadas && !o.passou) return { tom: 'erro', texto: n(o.atrasadas, 'atrasada', 'atrasadas') };
  if (!o.abertas) return { tom: 'ok', texto: 'tudo pago' };
  return { tom: 'alerta', texto: `${n(o.abertas, 'conta', 'contas')}${o.ultimoVencimento ? ` · até dia ${o.ultimoVencimento}` : ''}` };
}

/* "90% das contas do mês já pagas" (pelo número de contas) */
/* falta1: o nome da única que falta, para a frase dizer qual é ("falta: Troca de óleo") */
export function fraseDasPagas(pagas: number, total: number, falta1?: string | null): string {
  if (!total) return 'Nenhuma conta no mês';
  if (pagas >= total) return 'Todas as contas do mês pagas';
  if (falta1 && total - pagas === 1) return `${pagas} de ${total} contas pagas · falta: ${falta1}`;
  return `${Math.floor((pagas / total) * 100)}% das contas do mês já pagas`;
}

/* as dívidas dentro do cartão: até 3, a mais perto de acabar primeiro, cada uma com quanto falta, a barra e as parcelas */
export type DividaDoCartao = { id: string; titulo: string; resta: number; parte: number; detalhe: string };
export function dividasDoCartao(
  ds: { id: string; titulo: string; resta: number; alvo: number; pct: number; parcelas: number; pagas: number }[],
  max = 3,
): { lista: DividaDoCartao[]; total: number; mais: number } {
  const ativas = ds.filter(x => x.alvo > 0 && x.resta > 0).sort((a, b) => b.pct - a.pct || a.resta - b.resta || a.titulo.localeCompare(b.titulo));
  const total = Math.round(ativas.reduce((t, x) => t + x.resta, 0) * 100) / 100;
  return {
    lista: ativas.slice(0, max).map(x => ({
      id: x.id,
      titulo: x.titulo,
      resta: x.resta,
      parte: Math.min(1, x.pct),
      detalhe: x.parcelas ? `${Math.min(x.pagas, x.parcelas)} de ${x.parcelas} parcelas pagas` : `${Math.floor(Math.min(1, x.pct) * 100)}% pago`,
    })),
    total,
    mais: Math.max(0, ativas.length - max),
  };
}

/* "Para onde foi": a frase com a conclusão e as barras dos maiores tipos (só o que já saiu). A frase compara o maior tipo com a
   média dos meses anteriores que tiveram gasto nele: "O mercado levou 61% dos gastos, R$ 80 a mais que a média dos últimos 3 meses." */
export function paraOndeFoiDoMes(real: Record<string, number>, antes: Record<string, number>[], nome: (t: string) => string, max = 4) {
  const tipos = Object.entries(real)
    .filter(([, v]) => v > 0.004)
    .sort((a, b) => b[1] - a[1]);
  const total = tipos.reduce((t, [, v]) => t + v, 0);
  if (!tipos.length || total <= 0) return { frase: null as string | null, linhas: [] as { tipo: string; v: number; parte: number }[] };
  const maior = tipos[0][1];
  const linhas = tipos.slice(0, max).map(([tipo, v]) => ({ tipo, v, parte: v / maior }));
  const [t0, v0] = tipos[0];
  const pct = Math.round((v0 / total) * 100);
  const meses = antes.map(m => m[t0] || 0).filter(v => v > 0);
  let comparacao = '';
  if (meses.length) {
    const media = meses.reduce((a, b) => a + b, 0) / meses.length;
    const dif = Math.round(v0 - media);
    const quando = meses.length === 1 ? 'o mês passado' : `a média dos últimos ${meses.length} meses`;
    if (Math.abs(dif) >= 1) comparacao = `, ${reaisRedondos(Math.abs(dif))} ${dif > 0 ? 'a mais' : 'a menos'} que ${quando}`;
  }
  const quem = nome(t0);
  return { frase: `${quem.charAt(0).toUpperCase()}${quem.slice(1)} levou ${pct}% dos gastos${comparacao}.`, linhas };
}
/* o valor redondo da frase: "R$ 80" (sem centavos) */
const reaisRedondos = (v: number) => `R$ ${String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
