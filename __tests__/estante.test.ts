/* Leitura: a estante (lendo, quero ler, lidos), o que se leu de cada livro e a meta do ano */
import '../src/dados/regras/habitos';
import { type Ctx, type Habito } from '../src/dados/regras/habitos';
import {
  comecarLivro,
  darNota,
  estanteDe,
  leituraDoLivro,
  lidosNoAno,
  livroAtual,
  livroNovo,
  metaDoAno,
  naEstante,
  terminarLivro,
  tirarLivro,
  type Livro,
} from '../src/dados/regras/habitos/leitura';

const g = (books: Livro[], cur: string | null = null, ano?: number) =>
  ({ id: 'l', kind: 'read', title: 'Leitura', target: 20, created_by: 'eu', status: 'active', created_at: '2026-01-01T10:00:00Z', cfg: { books, cur, ano } }) as unknown as Habito;
const e = (on_day: string, amount: number, note: string) => ({ id: on_day + note, goal_id: 'l', user_id: 'eu', amount, note, on_day, created_at: on_day + 'T12:00:00Z' });
const ctx = (entradas: object[]) => ({ eu: 'eu', hoje: '2026-10-25', habitos: [], entradas, conclusoes: [], membros: [{ user_id: 'eu' }] }) as unknown as Ctx;

const A: Livro = { id: 'a', t: 'Torto arado', n: 264, at: 118 },
  Q: Livro = { id: 'q', t: 'Grande sertão', n: 600, at: 0, q: 1 },
  L: Livro = { id: 'x', t: 'Dom Casmurro', n: 200, at: 200, done: '2026-03-10', r: 4 };

test('o quero ler entra no começo e não vira o livro de agora', () => {
  const { books, b } = livroNovo(g([A]), 'Grande sertão', 600, 50, true);
  expect(books[0]).toBe(b);
  expect(b).toMatchObject({ q: 1, at: 0 });
  expect(livroAtual(g(books))?.id).toBe('a');
  expect(livroAtual(g([A, Q], 'q'))?.id).toBe('a');
});

test('cada livro fica na estante certa; começar tira do quero ler e põe no fim', () => {
  const h = g([Q, A, L]);
  expect([Q, A, L].map(estanteDe)).toEqual(['quero', 'lendo', 'lidos']);
  expect(naEstante(h, 'lidos').map(b => b.id)).toEqual(['x']);
  const c = comecarLivro(h, 'q');
  expect(c.at(-1)).toMatchObject({ id: 'q', at: 0 });
  expect(c.at(-1)?.q).toBeUndefined();
});

test('terminar, dar nota e tirar da estante', () => {
  const h = g([A, L]);
  expect(terminarLivro(h, 'a', '2026-10-25')[0]).toMatchObject({ done: '2026-10-25', at: 264 });
  expect(darNota(h, 'x', 5)[1].r).toBe(5);
  expect(tirarLivro(h, 'a').map(b => b.id)).toEqual(['x']);
});

test('o que se leu do livro, os lidos do ano e a meta', () => {
  const c = ctx([e('2026-10-20', 30, 'a'), e('2026-10-21', 20, 'a'), e('2026-10-21', 10, 'x'), e('2026-10-23', 40, 'a')]);
  expect(leituraDoLivro(g([A]), c, 'a')).toMatchObject({ pags: 90, dias: 3, de: '2026-10-20', ate: '2026-10-23', porDia: 30 });
  expect(lidosNoAno(g([A, L]), '2026')).toBe(1);
  expect(lidosNoAno(g([A, L]), '2025')).toBe(0);
  expect(metaDoAno(g([A], null, 12))).toBe(12);
  expect(metaDoAno(g([A]))).toBe(0);
});
