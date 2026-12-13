/* O cardápio da semana (v228, Gus 13/12/2026): o que vai, o que falta, as kcal, o custo e o passo a passo */
import {
  custoDaReceita,
  diasDaSemana,
  estadoDoIngrediente,
  faltaDaSemana,
  itensDoTexto,
  kcalPelosIngredientes,
  lerIngrediente,
  minutosDoPasso,
  passosDe,
  pratoDe,
  pratosDeHoje,
  juntarComADieta,
  lugarNaLista,
  refeicaoDaHora,
  resumoDaReceita,
  sabeDaCasa,
  textoDaSemana,
  type Prato,
  type Receita,
} from '../src/dados/regras/cardapio';
import { paraComparar } from '../src/dados/regras/medidas';

const receita = (id: string, items: string[], o: Partial<Receita> = {}): Receita => ({
  id, title: 'Strogonoff de frango', items, servings: 4, minutes: 40, kcal: 520, steps: null, private: false, created_by: 'eu', created_at: '2026-12-01T10:00:00Z', ...o,
});
const prato = (id: string, day: string, o: Partial<Prato> = {}): Prato => ({
  id, day, meal: 'jantar', recipe_id: null, title: 'Prato', cook: null, eaten: false, private: false, created_by: 'eu', created_at: '2026-12-01T10:00:00Z', ...o,
});

describe('a semana', () => {
  test('7 dias a partir de hoje e o texto da semana', () => {
    expect(diasDaSemana('2026-12-13')).toEqual(['2026-12-13', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19']);
    expect(textoDaSemana('2026-12-13')).toBe('13 a 19 de dezembro');
    expect(textoDaSemana('2026-12-28')).toBe('28 de dezembro a 3 de janeiro');
  });
  test('a refeição da hora', () => {
    expect(refeicaoDaHora(new Date('2026-12-13T08:00:00'))).toBe('cafe');
    expect(refeicaoDaHora(new Date('2026-12-13T12:30:00'))).toBe('almoco');
    expect(refeicaoDaHora(new Date('2026-12-13T16:00:00'))).toBe('lanche');
    expect(refeicaoDaHora(new Date('2026-12-13T20:00:00'))).toBe('jantar');
  });
  test('o prato do dia é o primeiro daquela refeição', () => {
    const ps = [prato('b', '2026-12-13', { created_at: '2026-12-02T00:00:00Z' }), prato('a', '2026-12-13', { created_at: '2026-12-01T00:00:00Z' }), prato('c', '2026-12-13', { meal: 'almoco' })];
    expect(pratoDe(ps, '2026-12-13', 'jantar')?.id).toBe('a');
    expect(pratoDe(ps, '2026-12-14', 'jantar')).toBeNull();
  });
  test('os pratos de hoje que vão para o Hoje: um por refeição, na ordem do dia (DEC-M-169)', () => {
    const ps = [prato('j', '2026-12-13'), prato('j2', '2026-12-13', { created_at: '2026-12-05T00:00:00Z' }), prato('a', '2026-12-13', { meal: 'almoco' }), prato('o', '2026-12-14')];
    expect(pratosDeHoje(ps, '2026-12-13').map(p => p.id)).toEqual(['a', 'j']);
    expect(pratosDeHoje(ps, '2026-12-15')).toEqual([]);
  });
  test('a refeição da dieta com o mesmo nome junta com o prato: uma linha só no Hoje', () => {
    const ps = [prato('j', '2026-12-13'), prato('a', '2026-12-13', { meal: 'almoco' })];
    const m = juntarComADieta(ps, [{ id: 'd1', titulo: 'Jantar' }, { id: 'd2', titulo: 'almoço' }, { id: 'd3', titulo: 'Lanche' }, { id: 'd4', titulo: 'Jantar' }]);
    expect(m.get('d1')?.id).toBe('j');
    expect(m.get('d2')?.id).toBe('a');
    expect(m.has('d3')).toBe(false);
    expect(m.has('d4')).toBe(false);
  });
  test('o prato entra na lista do dia pela hora', () => {
    const itens = [{ hora: '09:00', estado: 'atrasado' }, { hora: null, estado: 'normal' }, { hora: '15:30', estado: 'normal' }, { hora: '21:00', estado: 'normal' }];
    expect(lugarNaLista(itens, '20:00')).toBe(3);
    expect(lugarNaLista(itens, '22:00')).toBe(4);
    expect(lugarNaLista([], '20:00')).toBe(0);
  });
});

describe('o que vai e o que falta', () => {
  test('lê o nome e a quantidade de cada linha', () => {
    expect(lerIngrediente('600 g de peito de frango')).toMatchObject({ titulo: 'Peito de frango', qtd: '600 g' });
    expect(lerIngrediente('1 creme de leite')).toMatchObject({ titulo: 'Creme de leite', qtd: '1 un' });
    expect(lerIngrediente('Champignon')).toMatchObject({ titulo: 'Champignon', qtd: null });
    expect(lerIngrediente('1 vidro de champignon')).toMatchObject({ titulo: 'Champignon', qtd: '1 vidro' });
    expect(lerIngrediente('2 dentes de alho')).toMatchObject({ titulo: 'Alho', qtd: '2 dentes' });
    expect(lerIngrediente('3 colheres de sopa de azeite')).toMatchObject({ titulo: 'Azeite', qtd: '3 colheres de sopa' });
  });
  test('na lista, tem em casa (Em casa, comprado há pouco ou básico) ou falta', () => {
    const casa = sabeDaCasa(
      [{ id: '1', title: 'Leite', quantity: null, checked: false }],
      [{ chave: 'peito frango', nivel: 2 }, { chave: 'arroz', nivel: 0 }],
      ['Cebola'],
    );
    expect(estadoDoIngrediente('1 L de leite', casa)).toBe('lista');
    expect(estadoDoIngrediente('600 g de peito de frango', casa)).toBe('tem'); // Em casa diz que tem
    expect(estadoDoIngrediente('2 cebolas', casa)).toBe('tem');
    expect(estadoDoIngrediente('sal a gosto', casa)).toBe('tem');
    expect(estadoDoIngrediente('Arroz', casa)).toBe('falta'); // Em casa diz que acabou
    expect(estadoDoIngrediente('1 creme de leite', casa)).toBe('falta');
  });
  test('o que falta para a semana: só dos pratos com receita, de hoje em diante, que não comeram, sem repetir', () => {
    const casa = sabeDaCasa([], [], []);
    const rs = [receita('r1', ['1 creme de leite', '1 vidro de champignon']), receita('r2', ['1 creme de leite', '500 g de macarrão'])];
    const ps = [
      prato('p1', '2026-12-13', { recipe_id: 'r1' }),
      prato('p2', '2026-12-14', { recipe_id: 'r2' }),
      prato('p3', '2026-12-12', { recipe_id: 'r2' }), // ontem
      prato('p4', '2026-12-15', { recipe_id: 'r2', eaten: true }),
      prato('p5', '2026-12-16'), // só o nome
    ];
    expect(faltaDaSemana(ps, rs, '2026-12-13', casa).map(f => f.titulo)).toEqual(['Creme de leite', 'Champignon', 'Macarrão']);
  });
  test('o texto do que vai: uma linha por item, até 40, sem marcadores', () => {
    expect(itensDoTexto('- 1 ovo\n\n• 200 g de farinha\n')).toEqual(['1 ovo', '200 g de farinha']);
    expect(itensDoTexto(Array.from({ length: 50 }, (_, i) => `item ${i}`).join('\n'))).toHaveLength(40);
  });
});

describe('kcal e custo', () => {
  test('as kcal da porção pelos alimentos que a dieta conhece', () => {
    const k = kcalPelosIngredientes(['400 g de arroz', '2 ovos', 'sal a gosto'], 2);
    expect(k).not.toBeNull();
    expect(k!.contados).toBeGreaterThanOrEqual(1);
    expect(k!.porcao).toBeGreaterThan(200);
    expect(kcalPelosIngredientes(['uma pitada de amor'], 2)).toBeNull();
  });
  test('o custo só sai quando todo o que vai tem preço (o básico não conta)', () => {
    const precos = [
      paraComparar({ title: 'Peito de frango', quantity: '1 kg', price: 25 }, '2026-12-10'),
      paraComparar({ title: 'Creme de leite', quantity: '200 g', price: 4 }, '2026-12-10'),
    ];
    expect(custoDaReceita(['600 g de peito de frango', '1 creme de leite', 'sal a gosto'], precos)).toEqual({ total: 19, semPreco: [] });
    expect(custoDaReceita(['1 caixinha de creme de leite', '2 colheres de sopa de manteiga'], precos).total).toBe(4);
    const sem = custoDaReceita(['600 g de peito de frango', '1 vidro de champignon'], precos);
    expect(sem.total).toBeNull();
    expect(sem.semPreco).toEqual(['Champignon']);
  });
  test('o resumo da receita', () => {
    expect(resumoDaReceita({ servings: 4, minutes: 40, kcal: 520 })).toBe('4 porções · 40 min · 520 kcal a porção');
    expect(resumoDaReceita({ servings: 1, minutes: null, kcal: null })).toBe('1 porção');
  });
});

describe('passo a passo', () => {
  test('um passo por linha, sem o número da frente', () => {
    expect(passosDe('1. Refogue a cebola\n2) Junte o frango\n\nPasso 3: Sirva')).toEqual(['Refogue a cebola', 'Junte o frango', 'Sirva']);
    expect(passosDe(null)).toEqual([]);
  });
  test('o tempo dito no passo vira o cronômetro', () => {
    expect(minutosDoPasso('Cozinhe por 20 minutos')).toBe(20);
    expect(minutosDoPasso('Asse 45 min')).toBe(45);
    expect(minutosDoPasso('Sirva quente')).toBeNull();
  });
});

describe('trocaRecusada', () => {
  it('recusa receita Só eu no prato de outra pessoa, e só nesse caso', () => {
    const { trocaRecusada } = require('../src/dados/regras/cardapio');
    expect(trocaRecusada({ created_by: 'ana' }, { private: true }, 'bia')).toBe(true);
    expect(trocaRecusada({ created_by: 'bia' }, { private: true }, 'bia')).toBe(false);
    expect(trocaRecusada({ created_by: 'ana' }, { private: false }, 'bia')).toBe(false);
    expect(trocaRecusada(null, { private: true }, 'bia')).toBe(false);
  });
});

describe('macros do Comi isto', () => {
  const { nutrientesDaReceita, macrosDoQueComeu } = require('../src/dados/regras/cardapio');
  it('proteína, carboidrato e gordura da porção, e o peso dela', () => {
    const n = nutrientesDaReceita(['400 g de arroz', '2 ovos', 'sal a gosto'], 2);
    expect(n.porcao.k).toBeGreaterThan(200);
    expect(n.porcao.p).toBeGreaterThan(0);
    expect(n.porcao.c).toBeGreaterThan(n.porcao.g);
    expect(n.gramas).toBeGreaterThanOrEqual(200);
    expect(n.linhas).toBe(2); // o sal não conta
  });
  it('o que comeu é a porção vezes o quanto', () => {
    expect(macrosDoQueComeu({ k: 500, p: 30, c: 40, g: 20 }, 1.5)).toEqual({ k: 750, p: 45, c: 60, g: 30 });
  });
});

describe('mais ingredientes contados', () => {
  const { nutrientesDaReceita } = require('../src/dados/regras/cardapio');
  it('embalagem comum, plural e sem quantidade (a porção de cada um)', () => {
    const n = nutrientesDaReceita(['600 g de peito de frango', '1 creme de leite', '1 vidro de champignon', 'Arroz'], 4);
    expect(n.contados).toBe(3);
    expect(n.fora).toEqual(['Champignon']);
    expect(n.porcao.c).toBeGreaterThan(20); // o arroz entrou
    expect(nutrientesDaReceita(['2 ovos'], 1).porcao.p).toBeGreaterThan(10);
  });
});

describe('peso da porção só com o peso de tudo', () => {
  const { nutrientesDaReceita } = require('../src/dados/regras/cardapio');
  it('ingrediente desconhecido sem peso tira o "Em gramas"; com peso conhecido, entra no peso', () => {
    expect(nutrientesDaReceita(['200 g de peito de frango', 'um punhado de xyzabc'], 4).gramas).toBeNull();
    expect(nutrientesDaReceita(['200 g de peito de frango', '800 g de xyzabc'], 4).gramas).toBe(250);
    expect(nutrientesDaReceita(['600 g de peito de frango', '1 creme de leite', '1 vidro de champignon', 'Arroz'], 4).gramas).toBe(375);
  });
  it('pacote de alimento contado por unidade não vira uma unidade', () => {
    const n = nutrientesDaReceita(['1 pacote de pão de forma'], 1);
    expect(n).toBeNull();
  });
});
