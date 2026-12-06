/* Compras na Homya Seda (Gus, 04/12/2026, DEC-M-020 e DEC-M-022): o cartão "Para comprar" do Mercado e as sugestões do campo da IA.
   Sem tela e sem rede; testado em __tests__/compras-seda.test.ts. */
import { brl } from '@/lib/datas';
import type { TomSeda } from './hojeSeda';

const n = (q: number, um: string, varios: string) => `${q} ${q === 1 ? um : varios}`;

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
  return { rotulo, numero, previsto: true, pilula: o.sobra - o.total >= 0 ? { tom: 'ok', texto: 'cabe no limite' } : { tom: 'erro', texto: 'passa do limite' } };
}

/* o que o campo da IA sugere em Compras (troca a cada 1,5 s) */
export function sugestoesDasCompras(o: { acabando?: string | null; mercado?: boolean }): string[] {
  const L = ['Pôr leite, pão e café na lista'];
  if (o.acabando) L.push(`${o.acabando} está acabando?`);
  L.push('Onde a lista sai mais barata?');
  if (o.mercado) L.push('Mudar o dia do mercado para sábado');
  L.push('Quanto gastamos no mercado este mês?');
  return L;
}
