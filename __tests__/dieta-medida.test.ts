/* Medidas caseiras da dieta: "2 conchas de feijão" vira o peso (para a compra e as kcal) e continua mostrando como a pessoa disse. */
import '../src/dados/regras/habitos';
import { medidaSugerida, montarDieta, pesoDaMedida, qtdTexto, type FormDieta } from '../src/dados/regras/habitos/dieta';

const form = (foods: FormDieta['meals'][0]['foods']): FormDieta => ({ meals: [{ id: 'a', n: 'Almoço', at: '', foods }], per: 'w', bud: '', wd: [1], ppl: '1', warn: true, show: null });

test('o alimento sugere a medida e o peso dele', () => {
  expect(medidaSugerida('Feijão')).toBe('concha');
  expect(pesoDaMedida('Feijão', 'concha')).toBe(90);
  expect(pesoDaMedida('Arroz', 'esc')).toBe(90);
  expect(pesoDaMedida('Pão', 'cs')).toBe(15); // sem peso próprio: o geral da medida
});

test('salvar guarda o peso e a medida; a linha mostra como a pessoa disse', () => {
  const r = montarDieta(form([{ id: 'f', n: 'Feijão', q: '', u: 'g', m: 'concha', mq: '2' }]), null);
  if ('erro' in r) throw new Error(r.erro.frase);
  const fd = r.row.cfg.meals[0].foods[0];
  expect(fd).toMatchObject({ q: 180, u: 'g', m: 'concha', mq: 2 });
  expect(qtdTexto(fd)).toBe('2 conchas');
  const leite = montarDieta(form([{ id: 'l', n: 'Leite', q: '', u: 'g', m: 'copo', mq: '1' }]), null);
  if ('erro' in leite) throw new Error(leite.erro.frase);
  expect(leite.row.cfg.meals[0].foods[0]).toMatchObject({ q: 200, u: 'ml' });
});

test('sem quantas, o erro fica na linha do alimento', () => {
  const r = montarDieta(form([{ id: 'f', n: 'Feijão', q: '', u: 'g', m: 'concha', mq: '' }]), null);
  expect('erro' in r && r.erro.campo).toBe('q');
});
