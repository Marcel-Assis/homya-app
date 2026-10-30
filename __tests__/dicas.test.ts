/* As dicas de uma vez e o "O que mudou": quem vê, quando, e as chaves que o banco aceita (mark_guide_done). */
import { CHAVE_DICA, MUDOU_DE_LUGAR, NOVATO, O_QUE_MUDOU, ehVeterano, mostraDica } from '../src/dados/regras/dicas';

test('a dica aparece uma vez: some quando a chave está na conta', () => {
  expect(mostraDica('dicacompras', [], true)).toBe(true);
  expect(mostraDica('dicacompras', ['dicacompras'], true)).toBe(false);
});

test('antes de ler a conta do banco, nada aparece (o novato não vê a dica de quem vem do site por um instante)', () => {
  expect(mostraDica('dicacompras', [], false)).toBe(false);
});

test('a de quem vem do site não aparece para quem fez as boas-vindas no app novo', () => {
  expect(ehVeterano([])).toBe(true);
  expect(ehVeterano([NOVATO])).toBe(false);
  expect(mostraDica('dicacompras', [NOVATO], true, 'veterano')).toBe(false);
  expect(mostraDica('dicacompras', [NOVATO], true, 'todos')).toBe(true);
  expect(mostraDica('dicacompras', ['pptask'], true, 'veterano')).toBe(true);
});

test('as chaves cabem na regra do banco (1 a 20 letras minúsculas)', () => {
  for (const k of [NOVATO, O_QUE_MUDOU, 'dicacompras', 'dicahabitos', 'dicamais', 'dicatarefas']) expect(CHAVE_DICA.test(k)).toBe(true);
  expect(mostraDica('dica-compras', [], true)).toBe(false);
  expect(mostraDica('a'.repeat(21), [], true)).toBe(false);
});

test('o que mudou de lugar diz onde ficou em palavras do dia a dia', () => {
  expect(MUDOU_DE_LUGAR.map(m => m[0])).toEqual(['Tarefas', 'Compras', 'Hábitos', 'O campo Anotar', 'Perfil, ajustes e ajuda']);
  for (const [, onde] of MUDOU_DE_LUGAR) expect(onde.length).toBeLessThan(60);
});
