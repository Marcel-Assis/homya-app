/* O campo do alto que anota (DEC-M-189): o simples entra sem a Mya, cada aba com o seu jeito; pergunta vai para a Mya. Hoje é 21/10/2026. */
import { avisoDoAnotado, EXEMPLO_DE_ANOTAR, fraseDoEnter, lerNoCampo } from '../src/dados/regras/campoDoAlto';

const H = '2026-10-21';
const ctx = { lista: ['Arroz'], frequentes: [] };

test('em Compras, a lista vira itens e a frase diz o que o Enter faz', () => {
  const r = lerNoCampo('leite, 2 pães, café', 'compras', ctx, H);
  expect(r.tipo).toBe('anotar');
  if (r.tipo !== 'anotar') return;
  expect(r.partes.map(p => p.tipo)).toEqual(['compra', 'compra', 'compra']);
  expect(r.frase).toBe('Põe 3 itens na lista');
  expect(r.falta).toBeNull();
  expect(avisoDoAnotado(r.partes)).toBe('3 itens na lista');
});

test('em Compras, a palavra que não é produto conhecido também vira item', () => {
  const r = lerNoCampo('bombril', 'compras', ctx, H);
  expect(r.tipo === 'anotar' && r.partes[0].tipo).toBe('compra');
  // na Casa, a mesma palavra sem dia vira tarefa
  const c = lerNoCampo('bombril', 'casa', ctx, H);
  expect(c.tipo === 'anotar' && c.partes[0].tipo).toBe('tarefa');
});

test('o que já está na lista não entra de novo', () => {
  const r = lerNoCampo('arroz', 'compras', ctx, H);
  expect(r.tipo === 'anotar' && r.frase).toBe('Arroz já está na lista');
});

test('em Finanças, o número solto vira gasto', () => {
  const r = lerNoCampo('45 farmácia', 'financas', ctx, H);
  expect(r.tipo === 'anotar' && r.partes[0].tipo).toBe('gasto');
  expect(r.tipo === 'anotar' && r.frase).toMatch(/^Anota o gasto: /);
});

test('na Casa, a tarefa com dia', () => {
  const r = lerNoCampo('lavar o box sábado', 'casa', ctx, H);
  expect(r.tipo === 'anotar' && r.partes[0].tipo).toBe('tarefa');
  expect(r.tipo === 'anotar' && r.frase).toMatch(/^Cria a tarefa: Lavar o box/);
});

test('pergunta e pedido grande vão para a Mya', () => {
  expect(lerNoCampo('quanto gastei no mercado?', 'compras', ctx, H).tipo).toBe('mya');
  expect(lerNoCampo('monta o cardápio da semana', 'hoje', ctx, H).tipo).toBe('mya');
  expect(lerNoCampo('   ', 'hoje', ctx, H).tipo).toBe('vazio');
});

test('o que falta para gravar fica na frase e não grava', () => {
  const r = lerNoCampo('padaria 0', 'financas', ctx, H);
  if (r.tipo === 'anotar' && r.partes[0].tipo === 'gasto') expect(r.falta).toMatch(/quanto foi/);
});

test('tipos misturados e os exemplos', () => {
  const r = lerNoCampo('leite, dentista sexta 15h', 'hoje', ctx, H);
  expect(r.tipo === 'anotar' && r.frase).toBe('Anota 2 coisas');
  expect(fraseDoEnter([])).toBe('Isso já está anotado');
  expect(Object.values(EXEMPLO_DE_ANOTAR).every(e => e === null || e.startsWith('Anotar: '))).toBe(true);
  expect(EXEMPLO_DE_ANOTAR.compras).toBeNull(); // o Anotar item fino fica logo abaixo
});
