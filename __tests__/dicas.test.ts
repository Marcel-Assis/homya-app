/* As dicas de uma vez e o "O que mudou": quem vê, quando, e as chaves que o banco aceita (mark_guide_done). */
import { PASSOS_FORA } from '../src/dados/regras/boasvindas';
import { PP_FECHADO, PP_FIM } from '../src/dados/regras/passo';
import { CHAVE_DICA, MUDOU_DE_LUGAR, NOVATO, O_QUE_MUDOU, ehVeterano, juntarVistas, mostraDica } from '../src/dados/regras/dicas';

test('a dica aparece uma vez: some quando a chave está na conta', () => {
  expect(mostraDica('dicacompras', [], true)).toBe(true);
  expect(mostraDica('dicacompras', ['dicacompras'], true)).toBe(false);
});

test('o Como funciona fechado não volta quando a conta está cheia (40 chaves) e o banco não guardou (Gus, 01/11)', () => {
  const cheia = Array.from({ length: 40 }, (_, i) => 'k' + 'abcdefghijklmnopqrstuvwxyz'[i % 26] + 'abcdefghijklmnopqrstuvwxyz'[Math.floor(i / 26)]);
  // a releitura do perfil traz a conta sem 'pvdin' (o banco não grava a 41ª), mas o aparelho lembra
  expect(mostraDica('pvdin', juntarVistas(cheia, []), true)).toBe(true);
  expect(mostraDica('pvdin', juntarVistas(cheia, ['pvdin']), true)).toBe(false);
  expect(juntarVistas(['pvdin', 'pveu'], ['pvdin'])).toEqual(['pvdin', 'pveu']);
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

/* o resto da avaliação de iniciantes (30/10): o placar depois da primeira tarefa, quanto falta em tarefas e onde mora cada coisa */
import { faltaEmTarefas, jogoComecou, tarefasQueFaltam } from '../src/dados/regras/casa';
import { ondeFica } from '../src/dados/regras/boasvindas';

const feita = (points: number, priv = false) => ({ id: String(Math.random()), task_id: null, title: 't', user_id: 'u', completed_at: '2026-10-30T10:00:00Z', points, private: priv });

test('o placar só começa com a primeira tarefa feita na casa (a só sua não conta)', () => {
  expect(jogoComecou({ conclusoes: [] })).toBe(false);
  expect(jogoComecou({ conclusoes: [feita(10, true)] })).toBe(false);
  expect(jogoComecou({ conclusoes: [feita(10)] })).toBe(true);
});

test('quanto falta em tarefas, pela média de pontos (10 sem histórico)', () => {
  expect(tarefasQueFaltam({ conclusoes: [] }, 50)).toBe(5);
  expect(tarefasQueFaltam({ conclusoes: [feita(20), feita(30)] }, 30)).toBe(2);
  expect(tarefasQueFaltam({ conclusoes: [] }, 0)).toBe(0);
  expect(faltaEmTarefas(1)).toBe('falta 1 tarefa');
  expect(faltaEmTarefas(3)).toBe('faltam 3 tarefas');
});

test('o resumo das boas-vindas diz onde mora cada coisa escolhida, e o + por último', () => {
  const L = ondeFica(['mercado', 'cuidar', 'dividir'], false);
  expect(L).toContainEqual(['mercado', 'Lista de compras', 'na Casa']);
  expect(L).toContainEqual(['cuidar', 'Hábitos', 'no Nivo, o app pessoal']);
  expect(L[L.length - 1]).toEqual(['mais', 'Criar qualquer coisa', 'no botão +']);
  // morando sozinho(a), "dividir as tarefas" não vale
  expect(ondeFica(['dividir'], true).map(l => l[1])).not.toContain('Tarefas da casa');
});

test('os Primeiros passos e o Próximo passo fechados ficam na conta com chaves que o banco aceita (Gus, 02/11)', () => {
  for (const k of [PASSOS_FORA, PP_FECHADO, PP_FIM]) expect(CHAVE_DICA.test(k)).toBe(true);
  // até a conta ser lida, nada aparece; lida, some de vez quando a chave está lá (de qualquer aparelho)
  expect(mostraDica(PP_FIM, [], false)).toBe(false);
  expect(mostraDica(PP_FIM, juntarVistas([PP_FIM], []), true)).toBe(false);
  expect(mostraDica(PASSOS_FORA, juntarVistas([], [PASSOS_FORA]), true)).toBe(false);
});
