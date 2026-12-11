/* A Mya básica do Grátis (DEC-M-078): anota o simples sem IA e mostra o Plus no resto. Hoje é terça, 21/10/2026. */
import { modeloDoPedido, pedeOPlus, responderBasica, textoDoAnotado, textoDoForaDoLimite } from '../src/dados/regras/myaBasica';

const H = '2026-10-21';
const ctx = { lista: [], frequentes: [] };

test('o simples é anotado, sem IA', () => {
  const r = responderBasica('leite, pão e detergente', ctx, H);
  expect(r.tipo).toBe('anotar');
  if (r.tipo === 'anotar') expect(r.partes.map(p => p.tipo)).toEqual(['compra', 'compra', 'compra']);
  const c = responderBasica('luz 180 dia 10', ctx, H);
  expect(c.tipo === 'anotar' && c.partes[0].tipo).toBe('conta');
  const a = responderBasica('dentista sexta 15h', ctx, H);
  expect(a.tipo === 'anotar' && a.partes[0].tipo).toBe('compromisso');
});

test('o que pede pensamento vai para o Plus', () => {
  expect(pedeOPlus('monta uma escala de limpeza pra mim e o Rafa')).toBe(true);
  expect(pedeOPlus('quanto gastamos no mercado?')).toBe(true);
  expect(pedeOPlus('Organiza o cardápio da semana')).toBe(true);
  expect(pedeOPlus('luz metade cada')).toBe(true);
  expect(pedeOPlus('leite')).toBe(false);
  expect(responderBasica('como divido as contas com a Ana?', ctx, H).tipo).toBe('plus');
});

test('o modelo segue o assunto e nunca traz número da casa', () => {
  expect(modeloDoPedido('monta uma escala de limpeza').tema).toBe('tarefas');
  expect(modeloDoPedido('faz o cardápio da semana').tema).toBe('cardapio');
  expect(modeloDoPedido('como dividir as contas?').tema).toBe('dinheiro');
  expect(modeloDoPedido('me ajuda com a viagem').tema).toBe('geral');
  for (const t of ['escala', 'cardápio', 'contas', 'viagem']) expect(modeloDoPedido(t).linhas.join(' ')).not.toMatch(/R\$/);
});

test('a resposta agrupa por tipo', () => {
  const r = responderBasica('leite, pão, luz 180 dia 10', ctx, H);
  expect(r.tipo === 'anotar' && textoDoAnotado(r.partes)).toBe('Pus na lista do Mercado: Leite, Pão. Anotei a conta: Luz.');
  expect(textoDoForaDoLimite(1)).toMatch(/^1 coisa/);
  expect(textoDoForaDoLimite(2)).toMatch(/^2 coisas/);
});
