/* o cartão do resultado (estratégia do Plus, Gus 05/12/2026): o texto de cada aba, sem nunca carregar o valor, e as linhas
   que dependem do que a pessoa tem (quem mora junto, a verba do mercado, um produto em dois mercados) */
import { cartaoDoResultado, cartaoEscondido, produtoEmVariosMercados, PROMESSA_DO_PLUS, RESULTADO_DO_PLUS } from '@/dados/regras/resultadoPlus';
import { PLAN_IA } from '@/dados/regras/planos';

describe('cartão do resultado', () => {
  it('Dinheiro da casa: a promessa, o acerto com quem mora junto e a verba do mercado, na ordem da tela do Plus', () => {
    const c = cartaoDoResultado('dinheiro', { mes: 'Dezembro', outro: 'Marcel', verbaDoMercado: 'R$ 800' });
    expect(c.titulo).toBe(PROMESSA_DO_PLUS);
    expect(c.rotulo).toBe('O MÊS DA CASA');
    expect(c.linhas.map(l => l.antes)).toEqual(['Dezembro custou', 'O acerto com Marcel:', 'Mercado:', 'Todas as contas fixas se repetem', `${PLAN_IA.plus} pedidos à IA por mês`]);
    expect(c.linhas[2].depois).toBe('de R$ 800 combinados');
    expect(c.linhas.length).toBe(RESULTADO_DO_PLUS.length);
  });
  it('Dinheiro de quem mora sozinho: sem acerto, e limites no lugar da verba que não existe', () => {
    const c = cartaoDoResultado('dinheiro', { mes: 'Dezembro', outro: null, verbaDoMercado: null });
    expect(c.rotulo).toBe('O SEU MÊS');
    expect(c.linhas.some(l => l.antes.startsWith('O acerto'))).toBe(false);
    expect(c.linhas[1].antes).toBe('Limites do mês:');
  });
  it('nenhuma linha traz número de dinheiro: o valor fica escondido', () => {
    for (const aba of ['dinheiro', 'casa', 'compras', 'pessoal'] as const) {
      const c = cartaoDoResultado(aba, { mes: 'Dezembro', outro: 'Ana', verbaDoMercado: 'R$ 800', produto: 'Café', habito: 'Ler' });
      for (const l of c.linhas) expect(`${l.antes} ${l.depois ?? ''}`).not.toMatch(/R\$ (?!800)/);
      expect(c.linhas.at(-1)!.antes).toContain(String(PLAN_IA.plus));
    }
  });
  it('Compras: o produto comprado em mais mercados (o mais barato fica escondido)', () => {
    const idas = [{ id: 'a', store: 'Atacadão' }, { id: 'b', store: 'Pão de Açúcar' }, { id: 'c', store: 'atacadão ' }];
    const itens = [{ purchase_id: 'a', title: 'Leite' }, { purchase_id: 'c', title: 'Leite' }, { purchase_id: 'a', title: 'Café' }, { purchase_id: 'b', title: 'Café' }];
    expect(produtoEmVariosMercados(idas, itens)).toBe('Café');
    expect(produtoEmVariosMercados(idas, [{ purchase_id: 'a', title: 'Arroz' }])).toBeNull();
    const c = cartaoDoResultado('compras', { mes: 'dezembro', outro: null, produto: 'Café' });
    expect(c.linhas[1]).toMatchObject({ antes: 'Café sai mais barato no', oculto: true });
  });
  it('"Agora não" esconde até a data guardada', () => {
    expect(cartaoEscondido('2027-01-04', '2026-12-05')).toBe(true);
    expect(cartaoEscondido('2026-12-05', '2026-12-05')).toBe(false);
    expect(cartaoEscondido(null, '2026-12-05')).toBe(false);
  });
});
