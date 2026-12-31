/* A ficha das lojas (lojas/ficha.md) bate com o código: preços, cotas da Mya e o presente (P0 da avaliação crítica, Gus 12/12/2026).
   A ficha antiga dizia R$ 19,90, 500 pedidos e 7 dias grátis, e a revisão das lojas recusa texto que não bate com o app. */
declare const __dirname: string;
const fs = jest.requireActual('fs') as { readFileSync: (p: string, e: 'utf8') => string };

import { PLAN_IA, PLAN_MONEY, PRESENTE_LIGADO, TIPOS_A_VENDA } from '@/dados/regras/planos';
import { PEDIDOS_EU, PEDIDOS_GRATIS, PEDIDOS_PLUS } from '../supabase/functions/homya-mcp/chat';

const ficha = fs.readFileSync(__dirname + '/../lojas/ficha.md', 'utf8');
const brl = (v: number) => 'R$ ' + v.toFixed(2).replace('.', ',');

describe('ficha das lojas igual ao app', () => {
  it('os preços do que está à venda são os do código', () => {
    for (const t of TIPOS_A_VENDA) {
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
    expect(ficha).not.toMatch(/500 pedidos|5 pedidos por mês/);
  });
  it('só o que o Homya da casa tem (DEC-M-253): nem o Plus Só Eu à venda, nem saúde, nem o que saiu', () => {
    const textos = ficha.slice(ficha.indexOf('## Google Play'), ficha.indexOf('## Privacidade'));
    expect(textos).not.toMatch(/Só Eu|hábito|saúde|código de barras|mural|aba Pessoal/i);
    expect(ficha).not.toMatch(/R\$ 14,90|R\$ 129,90|aba Pessoal/);
  });
  it('sem dias grátis: o presente do app está desligado (DEC-M-263) e a loja não tem teste', () => {
    const textos = ficha.slice(ficha.indexOf('## Google Play'), ficha.indexOf('## Privacidade'));
    expect(PRESENTE_LIGADO).toBe(false);
    expect(textos).not.toMatch(/dias de presente/);
    expect(ficha).not.toMatch(/7 dias grátis/);
  });
});
