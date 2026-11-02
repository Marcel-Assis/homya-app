/* Buscar no Homya, no campo do Anotar: acha a função pelo nome ou por uma palavra do dia a dia, sem atrapalhar o anotar. */
import { buscar } from '../src/dados/regras/busca';

const ids = (t: string, f?: Parameters<typeof buscar>[1]) => buscar(t, f).map(x => x.id);

test('acha pelo nome e pelas palavras do dia a dia, sem acento', () => {
  expect(ids('carro')[0]).toBe('carro');
  expect(ids('preço')).toContain('precos');
  expect(ids('pix')[0]).toBe('pix');
  expect(ids('tema escuro')).toEqual(['aparencia']);
});

test('não procura no que é para anotar: várias partes, frase longa ou só número', () => {
  expect(ids('leite, luz dia 10')).toEqual([]);
  expect(ids('levar o carro na revisão amanhã cedo')).toEqual([]);
  expect(ids('35')).toEqual([]);
  expect(ids('gasolina 200')).toEqual([]);
  expect(ids('a')).toEqual([]);
});

test('o que a pessoa desligou não aparece', () => {
  expect(ids('gasolina', f => f.parte !== 'bills' && f.parte !== 'carro')).toEqual([]);
  expect(ids('gasolina').slice(0, 2)).toEqual(['carro', 'abastecer']);
});

test('acha o que veio do protótipo e leva ao lugar certo', () => {
  expect(ids('dividir conta')[0]).toBe('dividir');
  expect(ids('em casa')[0]).toBe('emcasa');
  expect(ids('nota fiscal')[0]).toBe('nfce');
  expect(ids('faxina')[0]).toBe('faxina');
  expect(ids('remédio')[0]).toBe('remedio');
  expect(ids('respirar')[0]).toBe('respirar');
  expect(ids('whatsapp')).toContain('colar');
  expect(buscar('faxina')[0].ir).toEqual({ rota: '/casa?abrir=faxina' });
});

test('o que se compra no mercado não vira função', () => {
  for (const t of ['leite', 'arroz', 'pão', 'banana', 'ovos', 'café', 'sabão']) expect([t, ids(t)]).toEqual([t, []]);
});

test('Minhas listas aparece ao buscar lista só minha', () => {
  expect(ids('lista pessoal')).toContain('minhaslistas');
  expect(buscar('meu mercado').find(x => x.id === 'minhaslistas')?.ir).toEqual({ rota: '/eu/listas' });
});

test('sem os planos (na web), o Plus e as Recompensas não aparecem na busca', () => {
  const semPlus = (f: { parte?: string }) => f.parte !== 'plus';
  expect(buscar('plus').map(f => f.id)).toContain('plus');
  expect(buscar('plus', semPlus).map(f => f.id)).not.toContain('plus');
  expect(buscar('moedas', semPlus).map(f => f.id)).not.toContain('recompensas');
});
