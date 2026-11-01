/* As prévias "Como funciona" de cada seção (31/10): a chave cabe na conta, três páginas curtas e o primeiro passo com verbo. */
jest.mock('lucide-react-native', () => new Proxy({}, { get: () => () => null }));
jest.mock('@/components/ui', () => new Proxy({}, { get: (_, k) => (k === 'corDoCartao' ? () => 'grafico-1' : () => null) }));
import { PREVIAS } from '../src/components/previas/Previas';
import { CHAVE_DICA, mostraDica } from '../src/dados/regras/dicas';

const todas = Object.values(PREVIAS);

test('cada prévia tem uma chave própria que o banco aceita', () => {
  for (const p of todas) expect(CHAVE_DICA.test(p.chave)).toBe(true);
  expect(new Set(todas.map(p => p.chave)).size).toBe(todas.length);
});

test('aparece uma vez: some quando a chave está na conta, e nunca antes de ler a conta', () => {
  expect(mostraDica(PREVIAS.eu.chave, [], true)).toBe(true);
  expect(mostraDica(PREVIAS.eu.chave, [PREVIAS.eu.chave], true)).toBe(false);
  expect(mostraDica(PREVIAS.eu.chave, [], false)).toBe(false);
});

test('três páginas, título curto e uma frase que cabe no celular', () => {
  for (const p of todas) {
    expect(p.paginas).toHaveLength(3);
    for (const g of p.paginas) {
      expect(g.titulo.length).toBeLessThanOrEqual(32);
      expect(g.texto.length).toBeLessThanOrEqual(140);
    }
  }
});

test('o primeiro passo começa com verbo', () => {
  for (const p of todas) expect(p.acao).toMatch(/^(Criar|Adicionar|Convidar|Anotar|Montar)\b/);
});
