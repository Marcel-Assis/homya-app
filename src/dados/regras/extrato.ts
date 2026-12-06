/* Colar o extrato do banco (Finanças à altura do nome, Gus 06/12/2026): a pessoa copia as linhas do extrato do app do banco e cola; o
   Homya acha em cada linha a data, a descrição e o valor, e o que saiu vira gasto (ela confere antes). Aceita os jeitos comuns:
   "05/12 PIX ENVIADO Fulano -150,00", "05/12/2026 Supermercado X R$ 123,45 D", "Uber 18,90" (sem data: hoje). Entradas (valor
   positivo com "C", "+", "recebido", "salário") vêm marcadas como entrada e ficam fora da conta. Regras puras. */
import { tipoDaConta } from './plano';

export type LinhaDoExtrato = { dia: string; titulo: string; valor: number; entrada: boolean; tipo: string };

const DINHEIRO = /([-+])?\s*(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2}|\d+\.\d{2})\s*([DC])?\s*$/i;
const DATA = /^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?\s+/;
const ENTRADA = /\b(recebid[oa]|pix recebido|ted recebida|dep[óo]sito|sal[áa]rio|estorno|rendimento|transfer[êe]ncia recebida)\b/i;
const GASTOS: [RegExp, string][] = [
  [/\b(mercado|supermercado|atacad|assa[íi]|carrefour|p[ãa]o de a[çc][úu]car|extra\b|dia\b|hortifruti|a[çc]ougue|padaria)/i, 'Mercado'],
  [/\b(uber|99\s?(app|pop)?|taxi|t[áa]xi|metr[ôo]|[ôo]nibus|bilhete|posto|combust|ipiranga|shell|br mania)/i, 'Transporte'],
  [/\b(ifood|rappi|restaurante|lanchonete|bar\b|pizza|burger|mc ?donald|starbucks|caf[ée])/i, 'Comer fora'],
  [/\b(drogaria|farm[áa]cia|droga ?raia|pague menos|hospital|cl[íi]nica|laborat[óo]rio)/i, 'Saúde'],
];
const tipoDoGasto = (t: string) => GASTOS.find(([re]) => re.test(t))?.[1] ?? tipoDaConta(t) ?? 'Outros';
const numero = (s: string) => Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s);

export function lerExtrato(texto: string, hoje: string): LinhaDoExtrato[] {
  const ano = hoje.slice(0, 4);
  const out: LinhaDoExtrato[] = [];
  for (const bruta of texto.split(/\r?\n/)) {
    let l = bruta.replace(/\t/g, ' ').replace(/\s+/g, ' ').trim();
    if (!l) continue;
    const v = l.match(DINHEIRO);
    if (!v) continue;
    const valor = numero(v[2]);
    if (!(valor > 0)) continue;
    l = l.slice(0, v.index ?? l.length).trim();
    let dia = hoje;
    const d = l.match(DATA);
    if (d) {
      const a = d[3] ? (d[3].length === 2 ? `20${d[3]}` : d[3]) : ano;
      const mm = d[2].padStart(2, '0'),
        dd = d[1].padStart(2, '0');
      if (+mm >= 1 && +mm <= 12 && +dd >= 1 && +dd <= 31) dia = `${a}-${mm}-${dd}`;
      l = l.slice(d[0].length).trim();
    }
    const titulo = l.replace(/\s+-\s*$/, '').trim();
    if (!titulo || /^saldo\b/i.test(titulo)) continue;
    const entrada = v[1] === '+' || v[3]?.toUpperCase() === 'C' || (v[1] !== '-' && v[3]?.toUpperCase() !== 'D' && ENTRADA.test(titulo));
    out.push({ dia, titulo: titulo.slice(0, 80), valor, entrada, tipo: entrada ? 'Entrada' : tipoDoGasto(titulo) });
  }
  return out;
}
