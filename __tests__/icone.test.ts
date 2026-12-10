/* Eu › Aparência › Ícone do app: a lista bate com o app.json e com os desenhos, e o Grátis troca só para os livres. */
import app from '../app.json';
import { FRASE_ICONE, ICONES_APP, iconeDe, podeUsarIcone } from '../src/dados/regras/icone';
import { buscar } from '../src/dados/regras/busca';

type Alternativo = { name: string; ios: string; android: { foregroundImage: string; backgroundImage?: string; backgroundColor?: string } };
const plugin = app.expo.plugins.find(p => Array.isArray(p) && p[0] === 'expo-alternate-app-icons') as [string, Alternativo[]] | undefined;

test('cada ícone alternativo está no app.json com o mesmo nome, e o Android tem o fundo', () => {
  expect(plugin).toBeTruthy();
  const alt = plugin![1];
  expect(alt.map(i => i.name)).toEqual(ICONES_APP.filter(i => i.id).map(i => i.id));
  for (const i of alt) {
    expect(i.ios).toBe(`./assets/images/icones/${i.name.toLowerCase()}.png`);
    expect(i.android.backgroundImage || i.android.backgroundColor).toBeTruthy();
  }
});

test('o H preto é o padrão (Gus 07/12/2026), e um nome que saiu da lista volta para ele', () => {
  expect(iconeDe(null).nome).toBe('H preto');
  expect(iconeDe('SuaveIndigo').nome).toBe('Índigo claro');
  expect(iconeDe('Sol').nome).toBe('H preto');
  expect(iconeDe('Antigo').nome).toBe('H preto');
});

test('no Grátis, o H e o "homya." verde e no branco; no Plus, todos', () => {
  const livres = ICONES_APP.filter(i => podeUsarIcone(i, true)).map(i => i.nome);
  expect(livres).toEqual(['H preto', 'Ponto verde', 'Fundo branco', 'H preto', 'H branco']);
  expect(ICONES_APP.every(i => podeUsarIcone(i, false))).toBe(true);
  expect(FRASE_ICONE).toMatch(/Plus/);
});

test('a busca acha o ícone do app', () => {
  expect(buscar('icone').map(f => f.id)).toContain('icone');
});

test('na grade, o H primeiro (o padrão) e depois o "homya." escrito, sem os do Suave nem o HPreto repetido', () => {
  const { ICONES_A_ESCOLHER } = require('../src/dados/regras/icone');
  expect(ICONES_A_ESCOLHER.map((i: { nome: string }) => i.nome)).toEqual(['H preto', 'H branco', 'Ponto verde', 'Ponto azul', 'Ponto âmbar', 'Ponto ametista', 'Fundo branco']);
});

test('Sua Mya no ícone: o Seixo na cor do brilho dela, no Plus (Gus 10/12/2026)', () => {
  const { iconeDaMya, ehIconeDaMya } = require('../src/dados/regras/icone');
  expect(iconeDaMya('casa', 'azul').id).toBe('MyaAzul');
  expect(iconeDaMya('ametista', 'verde').id).toBe('MyaAmetista');
  expect(iconeDaMya('aurora', 'ambar').id).toBe('MyaVerde');
  expect(iconeDaMya('casa', 'verde').plus).toBe(true);
  expect(ehIconeDaMya('MyaAmbar')).toBe(true);
  expect(ehIconeDaMya(null)).toBe(false);
});
