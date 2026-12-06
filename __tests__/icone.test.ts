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

test('o Preto é o padrão, e um nome que saiu da lista volta para ele', () => {
  expect(iconeDe(null).nome).toBe('Preto');
  expect(iconeDe('SuaveIndigo').nome).toBe('Índigo claro');
  expect(iconeDe('Sol').nome).toBe('Preto');
  expect(iconeDe('Antigo').nome).toBe('Preto');
});

test('no Grátis, o Preto, o Branco e o H; no Plus, todos', () => {
  const livres = ICONES_APP.filter(i => podeUsarIcone(i, true)).map(i => i.nome);
  expect(livres).toEqual(['Preto', 'Branco', 'H preto', 'H branco']);
  expect(ICONES_APP.every(i => podeUsarIcone(i, false))).toBe(true);
  expect(FRASE_ICONE).toMatch(/Plus/);
});

test('a busca acha o ícone do app', () => {
  expect(buscar('icone').map(f => f.id)).toContain('icone');
});

test('na grade, o "homya." escrito e o H (Gus 06/12/2026), sem os do Suave', () => {
  const { ICONES_A_ESCOLHER } = require('../src/dados/regras/icone');
  expect(ICONES_A_ESCOLHER.map((i: { nome: string }) => i.nome)).toEqual(['Preto', 'Ponto azul', 'Ponto âmbar', 'Ponto ametista', 'Branco', 'H preto', 'H branco']);
});
