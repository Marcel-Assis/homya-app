/* Compras na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022): o cartão "Para comprar" do Mercado e as sugestões do campo da IA.
   Sem tela e sem rede; testado em __tests__/compras-seda.test.ts. */
import { brl, diasEntre, nomeMes } from '@/lib/datas';
import type { TomSeda } from './hojeSeda';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;
const curtoBrl = (v: number) => brl(Math.round(v)).replace(/,00$/, '');

export type CartaoDoMercado = {
  rotulo: string;
  /* o número grande: "~R$ 182" com a previsão, ou a frase quando não há preço */
  numero: string;
  previsto: boolean;
  pilula: { tom: TomSeda; texto: string } | null;
};

/* itens: o que está na lista; total: a previsão (null sem nenhum preço conhecido); sobra: o que ainda cabe na verba (null sem verba) */
export function cartaoDoMercado(o: { itens: number; total: number | null; sobra: number | null; abrindo?: boolean }): CartaoDoMercado {
  const rotulo = o.itens ? `PARA COMPRAR · ${n(o.itens, 'ITEM', 'ITENS')}` : 'PARA COMPRAR';
  if (o.abrindo) return { rotulo, numero: 'Abrindo a lista…', previsto: false, pilula: null };
  if (!o.itens) return { rotulo, numero: 'Lista em dia', previsto: false, pilula: { tom: 'ok', texto: 'nada faltando' } };
  if (o.total == null) return { rotulo, numero: n(o.itens, 'item', 'itens'), previsto: false, pilula: null };
  const numero = `~${brl(Math.round(o.total)).replace(/,00$/, '')}`;
  if (o.sobra == null) return { rotulo, numero, previsto: true, pilula: null };
  return { rotulo, numero, previsto: true, pilula: o.sobra - o.total >= 0 ? { tom: 'ok', texto: 'cabe no limite' } : { tom: 'erro', texto: `passa ${curtoBrl(o.total - o.sobra)} do limite` } };
}

/* a linha de baixo do cartão quando há limite e previsão (DEC-M-180, Gus 14/12/2026): diz de onde vem o "passa"/"cabe", com o que
   já foi no período e o total com a lista; sem nada gasto ainda, só a lista contra o limite */
export function fraseDoLimite(o: { usado: number; total: number; verba: number }) {
  const comLista = curtoBrl(o.usado + o.total), de = curtoBrl(o.verba);
  return o.usado > 0 ? `Já foi ${curtoBrl(o.usado)} · com a lista, ${comLista} de ${de}` : `A lista deve dar ${comLista} de ${de}`;
}

/* os três números de baixo do cartão "Para comprar" (Gus, 06/12/2026: no lugar do botão "Ir ao mercado", o cartão com mais
   informação pertinente): o que já está no carrinho, a última compra (quanto, onde e há quanto tempo) e o mercado do mês.
   carrinho: itens marcados e o total dos que têm preço; idas: as compras finalizadas; mes: a chave do mês (AAAA-MM-01) */
export type NumeroDoMercado = { rotulo: string; valor: string; nota: string };
export function numerosDoMercado(o: {
  carrinho: { itens: number; total: number };
  idas: { purchased_on: string; store: string | null; total: number | null }[];
  mes: string;
  hoje: string;
  /* o total do mês é análise: no Grátis, fora (Gus 10/12/2026, DEC-M-064) */
  semMes?: boolean;
}): NumeroDoMercado[] {
  const L: NumeroDoMercado[] = [];
  L.push(
    o.carrinho.itens
      ? { rotulo: 'NO CARRINHO', valor: n(o.carrinho.itens, 'item', 'itens'), nota: o.carrinho.total ? brl(o.carrinho.total) : 'sem preço ainda' }
      : { rotulo: 'NO CARRINHO', valor: 'vazio', nota: 'marque na lista' },
  );
  const ultima = [...o.idas].sort((a, b) => b.purchased_on.localeCompare(a.purchased_on))[0];
  if (ultima) {
    const d = diasEntre(ultima.purchased_on, o.hoje);
    const quando = d <= 0 ? 'hoje' : d === 1 ? 'ontem' : `há ${d} dias`;
    L.push({ rotulo: 'ÚLTIMA COMPRA', valor: ultima.total != null ? curtoBrl(Number(ultima.total)) : '—', nota: ultima.store ? `${quando} · ${ultima.store}` : quando });
  }
  const m = o.mes.slice(0, 7);
  const doMes = o.idas.filter(i => i.purchased_on.startsWith(m));
  if (doMes.length && !o.semMes)
    L.push({ rotulo: `EM ${nomeMes(o.mes).toUpperCase()}`, valor: curtoBrl(doMes.reduce((a, i) => a + (Number(i.total) || 0), 0)), nota: n(doMes.length, 'compra', 'compras') });
  return L;
}

/* o que o campo da IA sugere em Compras (troca a cada 1,5 s) */
/* as frases seguem o que a casa já tem (Gus 10/12/2026: "mesmo que eu já tenha feito algo ela continua aparecendo?"): o que já existe sai e vira uma pergunta sobre ele */
export function sugestoesDasCompras(o: { acabando?: string | null; mercado?: boolean; listaCheia?: boolean }): string[] {
  const L = [o.listaCheia ? 'Quanto deve dar a lista de hoje?' : 'Pôr leite, pão e café na lista'];
  if (o.acabando) L.push(`${o.acabando} está acabando?`);
  L.push('Onde a lista sai mais barata?');
  L.push(o.mercado ? 'Mudar o dia do mercado para sábado' : 'Ir ao mercado todo sábado');
  L.push('Quanto gastamos no mercado este mês?');
  return L;
}
