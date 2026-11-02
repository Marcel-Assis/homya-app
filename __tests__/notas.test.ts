/* As Anotações da Casa: título, pasta, "Vence em", grupos da lista e o que vira tarefa. Hoje é terça, 21/10/2026. */
import {
  blocosDoTexto,
  diaDaTarefa,
  gruposDaLista,
  juntarNota,
  lerData,
  notasVisiveis,
  passosDaTarefa,
  pastaNova,
  restoDa,
  separarNota,
  textoDoVence,
  estadoDoVence,
  textoParaEnviar,
  tituloDa,
  valorDasNotas,
  notasDoHoje,
  type Nota,
} from '../src/dados/regras/notas';

const H = '2026-10-21';
const nota = (p: Partial<Nota>): Nota => ({
  id: Math.random().toString(36).slice(2),
  body: 'Nota',
  folder: null,
  private: false,
  pinned: false,
  archived: false,
  items: null,
  remind_at: null,
  reminded_at: null,
  due_on: null,
  due_warned: null,
  created_by: 'eu',
  created_at: '2026-10-01T10:00:00Z',
  updated_at: '2026-10-01T10:00:00Z',
  ...p,
});

test('título é a primeira linha com texto; o resto vira a prévia sem os marcadores', () => {
  expect(tituloDa({ body: '\n  Senha do wi-fi \nrede: casa' })).toBe('Senha do wi-fi');
  expect(tituloDa({ body: '' })).toBe('Sem título');
  expect(restoDa({ body: 'Mercado\n- leite\n2) pão' })).toBe('leite · pão');
  /* a senha não aparece na lista */
  expect(restoDa({ body: 'Wi-Fi\nRede: Casa\nSenha: abc123' })).toBe('Rede: Casa · Senha: ••••••');
  expect(restoDa({ body: 'Senha do portão\n4321' })).toBe('••••••');
  expect(separarNota('Título\n\nlinha 2')).toEqual({ titulo: 'Título', texto: 'linha 2' });
  expect(juntarNota(' Título ', 'texto  ')).toBe('Título\ntexto');
});

test('pasta nova leva só o primeiro emoji e o nome', () => {
  expect(pastaNova('🐶🐱', ' Pets ')).toBe('🐶 Pets');
  expect(pastaNova('', 'Documentos')).toBe('Documentos');
  expect(pastaNova('🐶', '  ')).toBeNull();
});

test('"Vence em": texto e cor como no PWA', () => {
  expect(textoDoVence({ due_on: '2026-10-21' }, H)).toBe('vence hoje');
  expect(textoDoVence({ due_on: '2026-10-22' }, H)).toBe('vence amanhã');
  expect(textoDoVence({ due_on: '2026-10-20' }, H)).toBe('venceu há 1 dia');
  expect(textoDoVence({ due_on: '2026-10-31' }, H)).toBe('vence em 10 dias');
  expect(textoDoVence({ due_on: '2027-03-10' }, H)).toBe('vence 10/03/2027');
  expect(estadoDoVence({ due_on: '2026-10-19' }, H)).toBe('atrasado');
  expect(estadoDoVence({ due_on: '2026-10-25' }, H)).toBe('atencao');
  expect(estadoDoVence({ due_on: '2026-11-10' }, H)).toBe('normal');
});

test('grupos: vencem logo, fixadas, pastas, sem pasta; arquivadas à parte', () => {
  const v = nota({ body: 'RG', due_on: '2026-10-30' }),
    f = nota({ body: 'Wi-fi', pinned: true }),
    p = nota({ body: 'Vacina', folder: '🐶 Pets' }),
    s = nota({ body: 'Solta' }),
    a = nota({ body: 'Velha', archived: true });
  const todas = [v, f, p, s, a];
  const { grupos, arquivadas } = gruposDaLista(todas, todas, H);
  expect(grupos.map(g => g.nome)).toEqual(['Vencem logo', 'Fixadas', '🐶 Pets', 'Sem pasta']);
  expect(arquivadas).toEqual([a]);
  expect(valorDasNotas(todas, H)).toBe('1 vence logo');
  expect(valorDasNotas([f, s], H)).toBe('2');
  expect(valorDasNotas([], H)).toBe('');
});

test('A casa e Só eu; a busca procura nas duas', () => {
  const c = nota({ body: 'Senha do portão' }),
    e = nota({ body: 'Senha do banco', private: true });
  expect(notasVisiveis([c, e], 'house', '')).toEqual([c]);
  expect(notasVisiveis([c, e], 'mine', '')).toEqual([e]);
  expect(notasVisiveis([c, e], 'house', 'senha').length).toBe(2);
});

test('vira tarefa: o dia do lembrete ou do vence (o que passou vira hoje) e as caixinhas abertas como passos', () => {
  expect(diaDaTarefa(nota({ due_on: '2026-10-25' }), H)).toBe('2026-10-25');
  expect(diaDaTarefa(nota({ due_on: '2026-10-01' }), H)).toBe(H);
  expect(diaDaTarefa(nota({}), H)).toBe(H);
  const n = nota({ items: [{ id: '1', t: 'leite', done: true }, { id: '2', t: 'pão', done: false }, { id: '3', t: ' ', done: false }] });
  expect(passosDaTarefa(n, () => 'abcdefghij').map(x => x.t)).toEqual(['pão']);
  expect(textoParaEnviar({ ...n, body: 'Mercado' })).toBe('Mercado\n✓ leite\n☐ pão\n☐  ');
});

test('lê a data escrita', () => {
  expect(lerData('10/03/2027')).toBe('2027-03-10');
  expect(lerData('5/3/27')).toBe('2027-03-05');
  expect(lerData('31/02/2027')).toBeNull();
  expect(lerData('amanhã')).toBeNull();
});

test('as anotações do Hoje: vence logo, lembrete, fixadas e as suas por último; as da casa só fixadas ou vencendo', () => {
  const agora = new Date('2026-10-21T12:00:00Z');
  const ns = [
    nota({ id: 'velha', body: 'Ideias de presente', created_by: 'eu', updated_at: '2026-10-01T10:00:00Z' }),
    nota({ id: 'nova', body: 'Livros para ler', created_by: 'eu', private: true, updated_at: '2026-10-20T10:00:00Z' }),
    nota({ id: 'outro', body: 'Receita do bolo', created_by: 'ma', updated_at: '2026-10-21T09:00:00Z' }),
    nota({ id: 'wifi', body: 'Senha do Wi-Fi', created_by: 'ma', pinned: true, updated_at: '2026-09-01T10:00:00Z' }),
    nota({ id: 'cnh', body: 'CNH', created_by: 'ma', due_on: '2026-11-05' }),
    nota({ id: 'arq', body: 'Arquivada', created_by: 'eu', archived: true, pinned: true }),
  ];
  const r = notasDoHoje(ns, 'eu', H, agora);
  expect(r.notas.map(n => n.id)).toEqual(['cnh', 'wifi', 'nova']);
  expect(r.total).toBe(5);
  expect(notasDoHoje(ns, 'eu', H, agora, 10).notas.map(n => n.id)).toEqual(['cnh', 'wifi', 'nova', 'velha']);
  const lembrete = nota({ id: 'lem', body: 'Ligar para o banco', created_by: 'eu', remind_at: '2026-10-22T12:00:00Z' });
  expect(notasDoHoje([...ns, lembrete], 'eu', H, agora).notas.map(n => n.id)).toEqual(['cnh', 'lem', 'wifi']);
  expect(notasDoHoje([], 'eu', H, agora)).toEqual({ notas: [], total: 0 });
});

test('sem título, o texto não vira o título ao abrir de novo (Gus 02/11)', () => {
  const b = juntarNota('  ', 'comprar presente\nda Ana');
  expect(b).toBe('\ncomprar presente\nda Ana');
  expect(separarNota(b)).toEqual({ titulo: '', texto: 'comprar presente\nda Ana' });
  expect(tituloDa({ body: b })).toBe('comprar presente');
  expect(juntarNota('', '  ')).toBe('');
});

describe('a leitura da anotação', () => {
  it('separa parágrafos, tópicos e lista numerada, com um vão só entre blocos', () => {
    expect(blocosDoTexto('Levar:\n- passaporte\n• carregador\n\n\n1. check-in\n2) mala\nFim  ')).toEqual([
      { tipo: 'paragrafo', t: 'Levar:' },
      { tipo: 'topico', t: 'passaporte' },
      { tipo: 'topico', t: 'carregador' },
      { tipo: 'vao' },
      { tipo: 'numero', n: '1', t: 'check-in' },
      { tipo: 'numero', n: '2', t: 'mala' },
      { tipo: 'paragrafo', t: 'Fim' },
    ]);
  });
  it('texto vazio não desenha nada, e o vão no começo some', () => {
    expect(blocosDoTexto('')).toEqual([]);
    expect(blocosDoTexto('\n\nOi')).toEqual([{ tipo: 'paragrafo', t: 'Oi' }]);
    expect(blocosDoTexto('-sem espaço')).toEqual([{ tipo: 'paragrafo', t: '-sem espaço' }]);
  });
});
