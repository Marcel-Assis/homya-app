/* Benefícios (só admin): os códigos colados, o id que nasce do nome, a conferência do formulário e o que a linha diz. */
import {
  avisoDoBeneficio,
  beneficiosDoExemplo,
  conferirBeneficio,
  detalheDoBeneficio,
  formDe,
  fraseDoPreco,
  idDoNome,
  separarCodigos,
} from '@/dados/regras/beneficios';

describe('benefícios', () => {
  test('separa os códigos colados, sem repetir e sem espaços', () => {
    expect(separarCodigos(' A1 \nA2\r\nA1\n\nA3, A4;A5')).toEqual(['A1', 'A2', 'A3', 'A4', 'A5']);
    expect(separarCodigos('x'.repeat(121))).toEqual([]);
  });

  test('o id nasce do nome e não repete', () => {
    expect(idDoNome('Cupom de R$ 15 no Mercado Pão', [])).toBe('cupom-de-r-15-no-mercado-p');
    expect(idDoNome('Vale de R$ 10', ['vale-de-r-10'])).toBe('vale-de-r-10-2');
    expect(idDoNome('!!!', [])).toBe('item');
    expect(idDoNome('a'.repeat(50), []).length).toBeLessThanOrEqual(30);
  });

  test('confere o formulário com a frase embaixo do campo', () => {
    const f = { ...formDe(null), name: 'Cupom', coins: '150' };
    expect(conferirBeneficio(f)).toBeNull();
    expect(conferirBeneficio({ ...f, name: ' ' })?.[0]).toBe('name');
    expect(conferirBeneficio({ ...f, coins: '' })?.[0]).toBe('coins');
    expect(conferirBeneficio({ ...f, coins: '200000' })?.[0]).toBe('coins');
    expect(conferirBeneficio({ ...f, estoque: '2a' })?.[0]).toBe('estoque');
  });

  test('o preço longe demais ganha o aviso (teto de 400 por mês)', () => {
    expect(fraseDoPreco(150)).toBeNull();
    expect(fraseDoPreco(2400)).toBeNull();
    expect(fraseDoPreco(3000)).toBe('Pede pelo menos 8 meses de uso.');
  });

  test('a linha mostra o preço e os códigos, e avisa quando faltam', () => {
    const [mercado, farmacia, doacao, vale10] = beneficiosDoExemplo();
    expect(detalheDoBeneficio(mercado)).toBe('150 moedas · 38 códigos');
    expect(detalheDoBeneficio(doacao)).toBe('1.000 moedas');
    expect(avisoDoBeneficio(farmacia)).toBe('Só 3 códigos livres.');
    expect(avisoDoBeneficio({ ...vale10, livres: 0 })).toBe('Sem códigos: aparece como esgotado.');
    expect(avisoDoBeneficio({ ...vale10, livres: 0, active: false })).toBeNull();
  });
});
