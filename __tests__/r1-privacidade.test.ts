/* R1 (segurança e privacidade), o lado do app: a cópia do aparelho é por pessoa (IA-077), e o que é de saúde ou "Só eu" nasce
   particular (IA-020, IA-050, IA-061). O lado do banco está em supabase/tests/30_r1_isolamento.test.sql. */
jest.mock('../src/lib/guardado', () => ({ ler: async (_: string, p: unknown) => p, gravar: async () => true, chaves: async () => [] }));
import '../src/dados/regras/habitos';
import { chavePrevisao, chaveDados, chaveRevs, chavesAntigas, chavesParaApagar } from '../src/dados/copiaLocal';
import { montarDieta, type FormDieta } from '../src/dados/regras/habitos/dieta';
import { montarHabito, PADRAO_FORM, SO_EU_SEMPRE, soEuPadrao, type FormHabito } from '../src/dados/regras/habitos/form';
import { tarefaDaNota, type Nota } from '../src/dados/regras/notas';

const ANA = '00000000-0000-4000-a000-00000000000a';
const BIA = '00000000-0000-4000-a000-00000000000b';
const CASA = '00000000-0000-4000-a000-0000000000ca';

describe('cópia do aparelho por pessoa (IA-077)', () => {
  test('a mesma casa tem uma cópia para cada pessoa', () => {
    expect(chaveDados(ANA, CASA)).not.toBe(chaveDados(BIA, CASA));
    expect(chaveRevs(ANA, CASA)).not.toBe(chaveRevs(BIA, CASA));
    expect(chavesAntigas(CASA)).not.toContain(chaveDados(ANA, CASA));
  });

  test('ao sair, só as cópias de quem saiu e as antigas (sem dono) são apagadas', () => {
    const todas = [chavePrevisao(ANA, CASA), chavePrevisao(BIA, CASA), chaveDados(ANA, CASA), chaveRevs(ANA, CASA), chaveDados(BIA, CASA), chaveRevs(BIA, CASA), ...chavesAntigas(CASA), 'homya-aparencia', `homya-casas-${ANA}`];
    expect(chavesParaApagar(ANA, todas).sort()).toEqual([chavePrevisao(ANA, CASA), chaveDados(ANA, CASA), chaveRevs(ANA, CASA), ...chavesAntigas(CASA)].sort());
  });
});

describe('dados de saúde nascem "Só eu"', () => {
  const dieta: FormDieta = { meals: [{ id: 'a', n: 'Almoço', at: '', foods: [{ id: 'f', n: 'Feijão', q: '100', u: 'g' }] }], per: 'w', bud: '', wd: [1], ppl: '1', warn: true, show: null };

  test('a dieta é sempre particular, criar ou salvar, morando junto ou não (IA-020)', () => {
    const r = montarDieta(dieta, null);
    expect('row' in r && r.row.private).toBe(true);
    const r2 = montarDieta(dieta, { body: { kg: 70 } });
    expect('row' in r2 && r2.row.private).toBe(true);
  });

  test('ciclo, parar de, jejum e dieta são sempre particulares, mesmo pedindo "a casa vê" (IA-050)', () => {
    for (const kind of ['cycle', 'quit', 'fast']) {
      const f = { kind, priv: false, why: '', ...PADRAO_FORM[kind], title: 'Meu hábito' } as FormHabito;
      const r = montarHabito(f, null, false);
      expect([kind, 'erro' in r ? r.erro.campo : r.row.private]).toEqual([kind, true]);
    }
    expect(SO_EU_SEMPRE).toContain('diet');
  });

  test('peso e medidas e sono começam "Só eu"; a pessoa pode mostrar à casa (IA-050)', () => {
    expect(soEuPadrao('number')).toBe(true);
    expect(soEuPadrao('sleep')).toBe(true);
    expect(soEuPadrao('water')).toBe(false);
    const f = { kind: 'number', title: 'Peso', priv: false, why: '', target: '70', ...PADRAO_FORM.number } as FormHabito;
    const r = montarHabito(f, null, false);
    expect('row' in r && r.row.private).toBe(false);
  });
});

describe('anotação "Só eu" vira tarefa "Só eu" (IA-061)', () => {
  const nota = (priv: boolean) => ({ id: 'n', body: 'Ligar para o médico', private: priv, items: null }) as unknown as Nota;
  let n = 0;
  const id = () => `id${++n}`;

  test('particular continua particular, mesmo para quem mora só', () => {
    expect(tarefaDaNota(nota(true), ANA, CASA, id).private).toBe(true);
  });
  test('a da casa continua da casa', () => {
    expect(tarefaDaNota(nota(false), ANA, CASA, id).private).toBe(false);
  });
});
