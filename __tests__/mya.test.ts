/* A Mya (docs/product/mya/README.md): a pose de cada momento, a passagem suave e o catálogo de partes trocáveis */
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
import { DURACAO_DO_PRONTO_S, MISTURA_S, pose, piscar, MOMENTOS_MYA } from '@/components/ui/mya/pose';
import { aparenciaValida, aplicarPronta, GRUPOS_MYA, GRUPOS_SO_DO_PLUS, MYA_PADRAO, PARTES_MYA, PRONTAS_MYA, parteDoPlus, parteLiberada, partesDoPlusEm, prontaDaAparencia, semPartesDoPlus, type AparenciaMya, type ParteMya } from '@/components/ui/mya/partes';
import { comJeito, PULINHO_S } from '@/components/ui/mya/pose';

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
    expect(MYA_PADRAO).toEqual({ forma: 'seixo', olhos: 'tracos', bochecha: 'nenhuma', enfeite: 'nenhum', brilho: 'cima', cor: 'casa', festa: 'estouro', mexer: 'calma', falar: 'direta' });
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
    /* quem guardou na versão de antes (5 grupos) ganha o resto do padrão */
    expect(aparenciaValida({ forma: 'gota', brilho: 'lado', cor: 'azul', olhos: 'felizes', enfeite: 'nenhum' })).toEqual({ ...MYA_PADRAO, forma: 'gota', brilho: 'lado', cor: 'azul', olhos: 'felizes' });
    expect(aparenciaValida({ forma: 'dragao', enfeite: 'cartola', falar: 'grosseira' })).toEqual(MYA_PADRAO);
    expect(aparenciaValida({ enfeite: 'gorro', falar: 'curta' })).toEqual({ ...MYA_PADRAO, enfeite: 'gorro', falar: 'curta' });
    expect(aparenciaValida(null)).toEqual(MYA_PADRAO);
    /* quem guardou a cor antiga (coral, rosa e roxo, antes de 04:21Z) volta para a da casa */
    expect(aparenciaValida({ cor: 'mya' }).cor).toBe('casa');
  });
});

describe('o lote 2 da Mya: Grátis × Plus e as prontas (Gus 10/12/2026, 11:46Z)', () => {
  it('no Grátis ficam as partes sem luz; tudo que tem brilho é do Plus', () => {
    for (const id of ['mochi', 'ovo']) expect(parteDoPlus('forma', id)).toBe(false);
    for (const id of ['nuvem', 'estrela']) expect(parteDoPlus('forma', id)).toBe(true);
    for (const id of ['laco', 'oculos', 'folha']) expect(parteDoPlus('enfeite', id)).toBe(false);
    for (const id of ['fone', 'coroa', 'gorro', 'festa']) expect(parteDoPlus('enfeite', id)).toBe(true);
    expect(GRUPOS_SO_DO_PLUS).toEqual(['brilho', 'cor', 'festa', 'mexer', 'falar']);
    /* a padrão é de todo mundo, mesmo com o brilho e a cor do Plus */
    expect(partesDoPlusEm(MYA_PADRAO)).toEqual([]);
  });
  it('sem as partes do Plus, cada uma volta à da marca e as do Grátis ficam', () => {
    const a: AparenciaMya = { ...MYA_PADRAO, forma: 'nuvem', olhos: 'piscadinha', enfeite: 'coroa', cor: 'arco', falar: 'divertida' };
    expect(partesDoPlusEm(a)).toEqual(['forma', 'enfeite', 'cor', 'falar']);
    expect(semPartesDoPlus(a)).toEqual({ ...MYA_PADRAO, olhos: 'piscadinha' });
  });
  it('as prontas: a Clássica é a Mya da marca, a pronta guarda o jeito de falar e é reconhecida de volta', () => {
    expect(aplicarPronta(PRONTAS_MYA[0], MYA_PADRAO)).toEqual(MYA_PADRAO);
    const atual = { ...MYA_PADRAO, falar: 'carinhosa' as const };
    for (const p of PRONTAS_MYA) {
      const a = aplicarPronta(p, atual);
      expect(a.falar).toBe('carinhosa');
      expect(aparenciaValida(a)).toEqual(a);
      expect(prontaDaAparencia(a)).toBe(p.id);
    }
    expect(partesDoPlusEm(aplicarPronta(PRONTAS_MYA.find(p => p.id === 'soninho')!, MYA_PADRAO))).toEqual([]);
  });
  it('o jeito de se mexer: Calma é o de sempre, Quietinha mexe um terço, Animada dá o pulinho esperando', () => {
    const t = 0.8;
    expect(comJeito(pose('esperando', t), 'calma', 'esperando', t)).toEqual(pose('esperando', t));
    expect(Math.abs(comJeito(pose('ouvindo', t), 'quietinha', 'ouvindo', t).inclina)).toBeCloseTo(Math.abs(pose('ouvindo', t).inclina) / 3);
    expect(comJeito(pose('esperando', PULINHO_S + 0.25), 'animada', 'esperando', PULINHO_S + 0.25).by).toBeLessThan(pose('esperando', PULINHO_S + 0.25).by - 6);
    /* o Pensando continua dando voltas em qualquer jeito */
    for (const j of ['animada', 'quietinha'] as const) expect(comJeito(pose('pensando', 1), j, 'pensando', 1).orbita).toBe(1);
  });
});

import { createElement, isValidElement, type ReactNode } from 'react';
import { Desenho, FORMAS_MYA } from '@/components/ui/mya/Mya';
import { coresDoBrilho } from '@/components/ui/mya/Mya';
import { coresSeda } from '@/tema/seda';

/* percorre o desenho (só peças do SVG, sem relógio) e junta o que estiver torto: número não finito ou "NaN"/"undefined" num atributo */
function tortos(no: ReactNode, achados: string[] = []): string[] {
  if (Array.isArray(no)) no.forEach(n => tortos(n, achados));
  else if (isValidElement(no)) {
    const { children, ...props } = no.props as Record<string, unknown> & { children?: ReactNode };
    for (const [k, v] of Object.entries(props)) {
      if (typeof v === 'number' && !Number.isFinite(v)) achados.push(`${k}=${v}`);
      if (typeof v === 'string' && /NaN|undefined|Infinity/.test(v)) achados.push(`${k}=${v}`);
    }
    tortos(children, achados);
  }
  return achados;
}
describe('as animações não quebram com nenhuma parte (Gus 10/12/2026: "garantir que as animações não vão quebrar")', () => {
  const tempos = [0, 0.2, 0.5, 1.1, 1.6, DURACAO_DO_PRONTO_S - 0.1, PULINHO_S + 0.2, 7.3];
  const desenhar = (a: AparenciaMya, modo: 'escuro' | 'claro', acesa: boolean) => {
    const paleta = coresSeda(modo);
    const cor = coresDoBrilho(a.cor, paleta);
    const achados: string[] = [];
    for (const m of MOMENTOS_MYA)
      for (const t of tempos) {
        const p = comJeito(pose(m, t, { momento: 'esperando', durou: 1 }), a.mexer, m, t);
        const arvore = (Desenho as (x: unknown) => ReactNode)({ p, a, id: 'x', claro: modo === 'claro', cor, paleta, t, acesa });
        for (const x of tortos(arvore)) achados.push(`${JSON.stringify(a)} ${m} t=${t}: ${x}`);
      }
    return achados;
  };
  it('cada parte de cada grupo, em cada momento, nos dois temas, acesa e apagada', () => {
    const achados: string[] = [];
    for (const g of GRUPOS_MYA)
      for (const p of PARTES_MYA[g].partes as ParteMya<string>[])
        for (const modo of ['escuro', 'claro'] as const)
          for (const acesa of [true, false]) achados.push(...desenhar({ ...MYA_PADRAO, [g]: p.id } as AparenciaMya, modo, acesa));
    expect(achados).toEqual([]);
  });
  it('as combinações que mais se encostam: cada forma com cada enfeite, brilho e quando termina', () => {
    const achados: string[] = [];
    for (const forma of Object.keys(FORMAS_MYA) as AparenciaMya['forma'][])
      for (const enfeite of PARTES_MYA.enfeite.partes.map(p => p.id))
        for (const brilho of ['dentro', 'dois', 'lua'] as const)
          achados.push(...desenhar({ ...MYA_PADRAO, forma, enfeite, brilho, festa: 'confete', mexer: 'animada', olhos: 'brilhantes' }, 'escuro', true));
    for (const p of PRONTAS_MYA) achados.push(...desenhar(aplicarPronta(p, MYA_PADRAO), 'claro', true));
    expect(achados).toEqual([]);
  });
  it('todas as formas do catálogo têm desenho', () => {
    for (const p of PARTES_MYA.forma.partes) expect(FORMAS_MYA[p.id]).toBeDefined();
    void createElement;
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

import { misturarCor } from '@/components/ui/mya/Mya';
import { MYA_CORPO, CORES_DA_CASA } from '@/tema/seda';
describe('a Bala (Gus 21/12/2026, DEC-M-218): os olhos se leem sobre o corpo cheio', () => {
  const lum = (h: string) => {
    const [r, g, b] = [0, 1, 2].map(i => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contraste = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  it('em toda cor do brilho e toda cor da casa, os olhos passam 3:1 sobre os três tons do corpo', () => {
    const fracos: string[] = [];
    for (const casa of CORES_DA_CASA)
      for (const p of PARTES_MYA.cor.partes) {
        const corpo = coresDoBrilho(p.id, coresSeda('escuro', casa.id));
        const olho = misturarCor(corpo[0], MYA_CORPO.bala.sombraDosOlhos, MYA_CORPO.bala.olho);
        for (const t of corpo) if (contraste(olho, t) < 3) fracos.push(`${casa.id}/${p.id} ${olho} × ${t}`);
      }
    expect(fracos).toEqual([]);
  });
  it('misturarCor vai de uma cor à outra', () => {
    expect(misturarCor('#FF0000', '#000000', 0)).toBe('#FF0000');
    expect(misturarCor('#FF0000', '#000000', 1)).toBe('#000000');
    expect(misturarCor('#FFFFFF', '#000000', 0.5)).toBe('#808080');
  });
});
