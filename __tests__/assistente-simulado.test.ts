/* Homya 2.0 — intérprete local (sem IA, sem rede): entende o básico e nunca inventa. Saída sempre válida pelo contrato. */
import { interpretarLocal, pedidoSemIA } from '../supabase/functions/assistente/simulado';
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


test('atalho econômico exige comando único e referência inequívoca', () => {
  const itens = [{ ref: 'r1', titulo: 'Leite', origem: 'compra' }, { ref: 'r2', titulo: 'Manhã', origem: 'plano' }];
  expect(pedidoSemIA('Comprei leite', HOJE, itens)?.intencoes).toEqual([{ tipo: 'marcar_comprado', ref: 'r1' }]);
  expect(pedidoSemIA('Pausar plano Manhã', HOJE, itens)?.intencoes).toEqual([{ tipo: 'pausar_plano', ref: 'r2' }]);
  expect(pedidoSemIA('Comprei leite e preciso comprar pão', HOJE, itens)).toBeNull();
  expect(pedidoSemIA('Pausar plano', HOJE, itens)).toBeNull();
  expect(pedidoSemIA('Comprei leite', HOJE, [...itens, { ...itens[0], ref: 'r3' }])).toBeNull();
  expect(pedidoSemIA('Dormi 4 horas', HOJE, itens)).toBeNull(); // não descartar contexto complexo
});
