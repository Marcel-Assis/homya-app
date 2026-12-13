/* A ficha das lojas (lojas/ficha.md) bate com o código: preços, cotas da Mya e o presente (P0 da avaliação crítica, Gus 12/12/2026).
   A ficha antiga dizia R$ 19,90, 500 pedidos e 7 dias grátis, e a revisão das lojas recusa texto que não bate com o app. */
declare const __dirname: string;
const fs = jest.requireActual('fs') as { readFileSync: (p: string, e: 'utf8') => string };

import { PLAN_IA, PLAN_MONEY, PRESENTE_DIAS } from '@/dados/regras/planos';
import { PEDIDOS_EU, PEDIDOS_GRATIS, PEDIDOS_PLUS } from '../supabase/functions/homya-mcp/chat';

const ficha = fs.readFileSync(__dirname + '/../lojas/ficha.md', 'utf8');
const brl = (v: number) => 'R$ ' + v.toFixed(2).replace('.', ',');

describe('ficha das lojas igual ao app', () => {
  it('os preços dos dois planos são os do código', () => {
    for (const t of ['plus', 'eu'] as const) {
      expect(ficha).toContain(brl(PLAN_MONEY[t].mes));
      expect(ficha).toContain(brl(PLAN_MONEY[t].ano));
    }
    expect(ficha).not.toMatch(/R\$ 19,90|R\$ 179,90/);
  });
  it('as cotas da Mya são as do servidor e do app', () => {
    expect(PLAN_IA.plus).toBe(PEDIDOS_PLUS);
    expect(PLAN_IA.eu).toBe(PEDIDOS_EU);
    expect(PLAN_IA.gratis).toBe(PEDIDOS_GRATIS);
    expect(ficha).toContain(`${PEDIDOS_PLUS} pedidos por mês`);
    expect(ficha).toContain(`${PEDIDOS_EU} pedidos por mês`);
    expect(ficha).not.toMatch(/500 pedidos|5 pedidos por mês/);
  });
  it('o teste é o presente do app, sem dias grátis da loja', () => {
    expect(ficha).toContain(`${PRESENTE_DIAS} dias de presente`);
    expect(ficha).not.toMatch(/7 dias grátis/);
  });
});
