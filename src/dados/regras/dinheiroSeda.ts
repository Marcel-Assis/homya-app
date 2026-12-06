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

/* as sugestões do campo da IA em Finanças: o que dá para pedir sobre as contas, os gastos e o acerto */
export function sugestoesDoDinheiro(o: { conta?: string | null; acerto?: boolean }): string[] {
  const L = ['Luz dia 10, metade cada'];
  if (o.conta) L.push(`Paguei a ${o.conta.toLowerCase()}`);
  L.push('Quanto sobra este mês?');
  if (o.acerto) L.push('Quem deve quanto na casa?');
  L.push('Mercado R$ 287 no Pão de Açúcar');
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
export function mesQueFechou(o: { hoje: string; saiu: number; renda: number; saiuAntes: number; passaram: string[]; nomeMes: string }) {
  if (+o.hoje.slice(8, 10) > 3 || !(o.saiu > 0)) return null;
  const sobra = Math.round((o.renda - o.saiu) * 100) / 100;
  const dif = o.saiuAntes > 0 ? Math.round(((o.saiu - o.saiuAntes) / o.saiuAntes) * 100) : null;
  const linhas: string[] = [];
  if (o.renda > 0) linhas.push(sobra >= 0 ? `Sobraram ${brlCurto(sobra)} da renda.` : `Saiu ${brlCurto(-sobra)} a mais do que entrou.`);
  if (dif != null && dif !== 0) linhas.push(dif < 0 ? `Saiu ${-dif}% menos que no mês anterior.` : `Saiu ${dif}% mais que no mês anterior.`);
  if (o.passaram.length) linhas.push(`Passou do limite em ${o.passaram.join(', ')}.`);
  else if (o.renda > 0) linhas.push('Nenhum limite estourado.');
  return { titulo: `${o.nomeMes.slice(0, 1).toUpperCase()}${o.nomeMes.slice(1)} fechou: saiu ${brlCurto(o.saiu)}`, linhas };
}
const brlCurto = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
