/* As regras sem tela do Dinheiro na Homya Seda (Gus, 04/12/2026, DEC-M-020: "o mês e o acerto ficam no Dinheiro").
   - o cartão do mês: quanto falta pagar, a pílula (em dia, atrasadas, tudo pago) e quantas contas do mês já foram pagas;
   - a coluna da esquerda da conta na lista (o dia da semana e o dia do vencimento);
   - a frase de quem deve a quem no acerto;
   - as sugestões do campo da IA, do que dá para pedir sobre o dinheiro da casa. */
import type { CategoriaSeda, TomSeda } from './hojeSeda';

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

/* as sugestões do campo da IA no Dinheiro: o que dá para pedir sobre as contas, os gastos e o acerto */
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

/* as cores das barras de "Para onde foi", na ordem do que mais levou (cor só por categoria) */
export const CORES_DOS_TIPOS: CategoriaSeda[] = ['cat-casa', 'cat-compras', 'cat-servicos', 'cat-limpeza'];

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
