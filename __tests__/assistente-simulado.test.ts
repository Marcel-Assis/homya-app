/* Homya 2.0 — intérprete local (sem IA, sem rede): entende o básico e nunca inventa. Saída sempre válida pelo contrato. */
import { interpretarLocal } from '../supabase/functions/assistente/simulado';
import { validarPedido } from '../supabase/functions/assistente/contrato';
import { custoMicro } from '../supabase/functions/assistente/ia';

const HOJE = '2026-12-02';
const i = (t: string) => {
  const p = interpretarLocal(t, HOJE);
  expect(validarPedido(p).ok).toBe(true);
  return p.intencoes;
};

describe('intérprete local', () => {
  test('pouco sono e imprevisto com horário e duração', () => {
    expect(i('Dormi quatro horas e preciso resolver algo às 14h, leva umas 2 horas')).toEqual([
      { tipo: 'replanejar_dia', data: HOJE, sonoHoras: 4, imprevistos: [{ inicio: '14:00', duracaoMin: 120, titulo: 'Compromisso' }] },
    ]);
  });
  test('"hoje não vou conseguir fazer nada"', () => {
    expect(i('Hoje não vou conseguir fazer nada')).toEqual([{ tipo: 'replanejar_dia', data: HOJE, semCondicoes: true }]);
  });
  test('compras', () => {
    expect(i('Preciso comprar café, arroz e detergente')).toEqual([
      { tipo: 'adicionar_compra', itens: [{ nome: 'cafe' }, { nome: 'arroz' }, { nome: 'detergente' }] },
    ]);
  });
  test('o que não entende vira "não sei", nunca uma ação', () => {
    expect(i('Pague minha conta de luz')[0].tipo).toBe('nao_suportado');
    expect(i('Comprei os lençóis')[0].tipo).toBe('pergunta'); // sem referência inequívoca, pede identificação
  });
});

describe('custo da IA', () => {
  test('microdólares por token, e modelo desconhecido conta caro', () => {
    expect(custoMicro('claude-opus-5-5', 1000, 200)).toBe(8000);
    expect(custoMicro('modelo-novo', 1000, 0)).toBe(10000);
  });
});
