/* A Mya (docs/product/mya/README.md): a pose de cada momento, a passagem suave e o catálogo de partes trocáveis */
import { DURACAO_DO_PRONTO_S, MISTURA_S, pose, piscar, MOMENTOS_MYA } from '@/components/ui/mya/pose';
import { aparenciaValida, GRUPOS_MYA, MYA_PADRAO, PARTES_MYA, parteLiberada } from '@/components/ui/mya/partes';

describe('a pose da Mya', () => {
  it('cada momento dá números finitos em qualquer instante', () => {
    for (const m of MOMENTOS_MYA)
      for (const t of [0, 0.3, 1, 2.5, 7.1]) for (const v of Object.values(pose(m, t))) expect(Number.isFinite(v)).toBe(true);
  });
  it('esperando: respira (sobe e desce pouco) e pisca', () => {
    const ys = Array.from({ length: 33 }, (_, i) => pose('esperando', i / 10).by);
    expect(Math.max(...ys)).toBeLessThanOrEqual(2.3);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(-2.3);
    expect(piscar(2.35)).toBeLessThan(1);
    expect(piscar(1)).toBe(1);
  });
  it('ouvindo: inclina a cabeça e mostra as ondas', () => {
    const p = pose('ouvindo', 1);
    expect(p.inclina).toBeLessThan(0);
    expect(p.ondas).toBe(1);
  });
  it('pensando: o brilho dá voltas, passando por trás e pela frente', () => {
    const frentes = new Set(Array.from({ length: 15 }, (_, i) => pose('pensando', 1 + i / 10).frente));
    expect(pose('pensando', 1).orbita).toBe(1);
    expect(frentes.size).toBe(2);
  });
  it('pronto: pula, sorri com os olhos, estoura o brilho e volta sozinha a esperar', () => {
    expect(pose('pronto', 0.32).by).toBeLessThan(-15);
    expect(pose('pronto', 0.5).feliz).toBe(1);
    expect(pose('pronto', 0.5).estouro).toBeGreaterThan(0);
    const depois = pose('pronto', DURACAO_DO_PRONTO_S + 2);
    expect(depois.feliz).toBe(0);
    expect(depois.estouro).toBe(-1);
  });
  it('a troca de momento é suave: começa na pose anterior e chega na nova em MISTURA_S', () => {
    const antes = { momento: 'esperando' as const, durou: 1 };
    expect(pose('ouvindo', 0, antes).inclina).toBeCloseTo(pose('esperando', 1).inclina);
    expect(pose('ouvindo', MISTURA_S, antes).inclina).toBeCloseTo(pose('ouvindo', MISTURA_S).inclina);
  });
});

describe('as partes trocáveis da Mya', () => {
  it('o padrão é o Seixo com o brilho em cima, na cor da casa, e tudo dele está liberado', () => {
    expect(MYA_PADRAO).toEqual({ forma: 'seixo', brilho: 'cima', cor: 'casa', olhos: 'tracos', enfeite: 'nenhum' });
    for (const g of GRUPOS_MYA) expect(parteLiberada(g, MYA_PADRAO[g])).toBe(true);
  });
  it('cada grupo tem nome e ids únicos', () => {
    for (const g of GRUPOS_MYA) {
      const ids = PARTES_MYA[g].partes.map(p => p.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(PARTES_MYA[g].titulo).toBeTruthy();
    }
  });
  it('o que vem guardado é conferido: parte desconhecida ou "Em breve" volta ao padrão', () => {
    expect(aparenciaValida({ forma: 'gota', brilho: 'lado', cor: 'azul', olhos: 'felizes' })).toEqual({ forma: 'gota', brilho: 'lado', cor: 'azul', olhos: 'felizes', enfeite: 'nenhum' });
    expect(aparenciaValida({ forma: 'dragao', enfeite: 'gorro' })).toEqual(MYA_PADRAO);
    expect(aparenciaValida(null)).toEqual(MYA_PADRAO);
    /* quem guardou a cor antiga (coral, rosa e roxo, antes de 04:21Z) volta para a da casa */
    expect(aparenciaValida({ cor: 'mya' }).cor).toBe('casa');
  });
});

import { juntarFala, mensagemDoErroDaFala } from '@/dados/regras/fala';
describe('a fala transcrita', () => {
  it('junta o que já estava escrito com o que a pessoa fala, com um espaço só', () => {
    expect(juntarFala('Monta uma rotina', ' de limpeza')).toBe('Monta uma rotina de limpeza');
    expect(juntarFala('', 'leite')).toBe('leite');
    expect(juntarFala('leite ', '')).toBe('leite');
  });
  it('parar ou não falar nada não é erro; o resto vira frase simples', () => {
    expect(mensagemDoErroDaFala('no-speech')).toBe('');
    expect(mensagemDoErroDaFala('aborted')).toBe('');
    expect(mensagemDoErroDaFala('not-allowed')).toMatch(/permita o microfone/);
    expect(mensagemDoErroDaFala('qualquer')).toMatch(/Tente de novo/);
  });
});

import { ESCRITA_LETRAS, passoDaEscrita } from '@/dados/regras/escritaDaMya';
describe('a escrita da Mya (Gus 10/12/2026: crescendo, como no ChatGPT)', () => {
  it('escreve num ritmo calmo e acelera só quando fica muito para trás', () => {
    expect(passoDaEscrita(0)).toBe(0);
    expect(passoDaEscrita(1)).toBe(1);
    expect(passoDaEscrita(100)).toBe(ESCRITA_LETRAS);
    expect(passoDaEscrita(600)).toBeGreaterThan(ESCRITA_LETRAS);
  });
});
