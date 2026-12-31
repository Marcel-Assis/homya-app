/* Homya Seda (DEC-M-020): todas as cores nos dois temas e nas quatro cores da casa, e o contraste AA de cada par que a tela usa:
   texto 4,5:1 sobre o fundo, o cartão sólido e o vidro (misturado sobre o fundo, que é o pior caso); pílula sobre o fundo dela;
   o que se toca ou desenha informação (check, faixa, barra cheia) 3:1. */
import { encaixeDoPapel, papelDoFundo, PROPORCAO_DO_PAPEL } from '../src/tema/papeis';
import { CENA_SEDA, CORES_DA_CASA, CORES_SEDA, coresSeda, FUNDO_SEDA_PADRAO, FUNDOS_SEDA, luzDoFundo, MASCARA_DO_FUNDO, type ModoSeda } from '../src/tema/seda';

const rgb = (hex: string) => [0, 2, 4].map(i => parseInt(hex.replace('#', '').slice(i, i + 2), 16));
const lum = (hex: string) => {
  const [r, g, b] = rgb(hex).map(v => v / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
/* a cor translúcida (#rrggbbaa) pousada sobre um fundo liso */
const sobre = (rgba: string, fundo: string) => {
  const a = parseInt(rgba.slice(7, 9), 16) / 255;
  const [f, b] = [rgb(rgba), rgb(fundo)];
  return '#' + f.map((v, i) => Math.round(v * a + b[i] * (1 - a)).toString(16).padStart(2, '0')).join('');
};

const MODOS: ModoSeda[] = ['escuro', 'claro'];
const PARES = MODOS.flatMap(m => CORES_DA_CASA.map(c => [m, c.id] as const));

describe.each(PARES)('Seda no tema %s, cor da casa %s', (modo, cor) => {
  const c = coresSeda(modo, cor);
  const vidro = sobre(c.vidro, c.fundo);
  const fundos = [c.fundo, c.superficie, vidro];

  test('todas as cores existem, em hex', () => {
    for (const k of CORES_SEDA) expect(c[k]).toMatch(/^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/);
  });
  test('texto e texto suave: 4,5:1 sobre o fundo, o cartão e o vidro', () => {
    for (const f of fundos) {
      expect(contraste(c.texto, f)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c['texto-suave'], f)).toBeGreaterThanOrEqual(4.5);
    }
  });
  test('o ponto do homya. (a cor da casa) e o botão: 4,5:1', () => {
    expect(contraste(c.marca, c.fundo)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.acao, c['acao-texto'])).toBeGreaterThanOrEqual(4.5);
  });
  test('pílulas: 4,5:1 sobre o fundo delas', () => {
    expect(contraste(c.ok, c['ok-fundo'])).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.alerta, c['alerta-fundo'])).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.erro, c['erro-fundo'])).toBeGreaterThanOrEqual(4.5);
  });
  test('iniciais do morador: 4,5:1', () => {
    expect(contraste(c['morador-1-texto'], c['morador-1'])).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c['morador-2-texto'], c['morador-2'])).toBeGreaterThanOrEqual(4.5);
  });
  /* o nome do setor em cor no começo da linha do Hoje ("Casa · era ontem", DEC-M-240) é texto pequeno: 4,5:1 */
  test('o setor da linha do Hoje: 4,5:1 sobre o fundo, o cartão e o vidro', () => {
    for (const f of fundos) for (const k of ['cat-casa', 'anel-azul', 'cat-limpeza', 'cat-servicos', 'anel-lima'] as const) expect(contraste(c[k], f)).toBeGreaterThanOrEqual(4.5);
  });
  /* o rótulo dos grupos do cartão em pacote da Mya ("CRIAR · 3", DEC-M-246) é texto pequeno sobre o vidro: 4,5:1 */
  test('os grupos do cartão em pacote: 4,5:1 sobre o fundo, o cartão e o vidro', () => {
    for (const f of fundos) for (const k of ['ok', 'alerta', 'erro'] as const) expect(contraste(c[k], f)).toBeGreaterThanOrEqual(4.5);
  });
  test('o que se toca ou desenha informação: 3:1 sobre o fundo e o vidro', () => {
    for (const f of [c.fundo, vidro]) {
      for (const k of ['cat-casa', 'cat-limpeza', 'cat-compras', 'cat-servicos', 'cat-transporte', 'cat-saude', 'cat-lazer', 'cat-outros', 'texto-suave', 'alerta', 'anel-cobre', 'anel-prata', 'anel-ouro', 'anel-verde', 'anel-azul', 'anel-ametista', 'anel-ambar', 'anel-rosa', 'anel-vermelho', 'anel-ciano', 'anel-lima', 'anel-branco', 'mya-1', 'mya-2', 'mya-3'] as const)
        expect(contraste(c[k], f)).toBeGreaterThanOrEqual(3);
    }
  });
});

test('a luz do fundo: quase preta no escuro, quase branca no claro, e some antes da lista', () => {
  for (const cor of CORES_DA_CASA) {
    expect(lum(luzDoFundo('escuro', cor.id).media)).toBeLessThan(0.02);
    expect(lum(luzDoFundo('claro', cor.id).profunda)).toBeGreaterThan(0.8);
  }
  expect(MASCARA_DO_FUNDO[MASCARA_DO_FUNDO.length - 1].opacidade).toBe(0);
});

test('quem nunca escolheu cor (o Índigo era o padrão guardado) começa no Verde; as paletas escolhidas viram a cor mais perto', () => {
  const { corDaPaleta } = require('../src/tema/seda');
  expect(corDaPaleta(undefined)).toBe('verde');
  expect(corDaPaleta('indigo')).toBe('verde');
  expect(corDaPaleta('azul')).toBe('azul');
  expect(corDaPaleta('rosa')).toBe('ambar');
  expect(corDaPaleta('violeta')).toBe('ametista');
});

/* o papel de parede Vidro (DEC-M-176, DEC-M-195): uma imagem por cor da casa em cada tema; a Luz fica no FundoLuz */
describe('papéis de parede do fundo', () => {
  it('o Vidro tem imagem em cada cor da casa, no escuro e no claro', () => {
    for (const c of CORES_DA_CASA) {
      expect(papelDoFundo('vidro', 'escuro', c.id)).toBeTruthy();
      expect(papelDoFundo('vidro', 'claro', c.id)).toBeTruthy();
      expect(papelDoFundo('vidro', 'claro', c.id)).not.toBe(papelDoFundo('vidro', 'escuro', c.id));
    }
  });
  it('a Luz não usa imagem', () => {
    expect(papelDoFundo('luz', 'escuro', 'verde')).toBeNull();
    expect(papelDoFundo('luz', 'claro', 'azul')).toBeNull();
  });
  it('o Vidro é o padrão e a Curva e a Dobra saíram', () => {
    expect(FUNDO_SEDA_PADRAO).toBe('vidro');
    expect(FUNDOS_SEDA.map(f => f.id)).toEqual(['vidro', 'luz']);
  });
  it('cobre a tela sem distorcer e, quando corta, guarda a luz de baixo', () => {
    const cel = encaixeDoPapel(390, 844); // mais alta que a imagem: corta os lados por igual
    expect(cel.height).toBe(844);
    expect(cel.width / cel.height).toBeCloseTo(PROPORCAO_DO_PAPEL);
    expect(cel.left).toBeCloseTo((390 - cel.width) / 2);
    const pc = encaixeDoPapel(1440, 900); // mais larga: corta o alto, o pé da imagem fica no pé da tela
    expect(pc.width).toBe(1440);
    expect(pc.top + pc.height).toBeCloseTo(900);
    expect(pc.width / pc.height).toBeCloseTo(PROPORCAO_DO_PAPEL);
  });
});

/* o Caderno (DEC-M-243): o estilo do Nivo, papel e tinta. As mesmas regras AA, e o marca-texto lima: a tinta sobre a faixa lima (claro) e a
   palavra lima sobre o papel escuro; o anel do círculo de marcar 3:1 sobre o papel (o círculo sozinho, 1,2:1, não bastava) */
describe.each(MODOS)('Caderno no tema %s', modo => {
  const { CADERNO, LIMA } = require('../src/tema/seda');
  const c = coresSeda(modo, 'verde', 'caderno');
  test('todas as cores existem, em hex, e a cor da casa não muda nada', () => {
    for (const k of CORES_SEDA) expect(c[k]).toMatch(/^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/);
    for (const cor of CORES_DA_CASA) expect(coresSeda(modo, cor.id, 'caderno')).toEqual(c);
  });
  test('texto, texto suave, o ponto do homya. e o botão: 4,5:1', () => {
    for (const k of ['texto', 'texto-suave', 'marca', 'erro', 'ok', 'alerta'] as const) expect(contraste(c[k], c.fundo)).toBeGreaterThanOrEqual(4.5);
    expect(contraste(c.acao, c['acao-texto'])).toBeGreaterThanOrEqual(4.5);
  });
  test('o marca-texto lima: 4,5:1', () => {
    if (modo === 'claro') expect(contraste(c.texto, LIMA)).toBeGreaterThanOrEqual(4.5);
    else expect(contraste(LIMA, c.fundo)).toBeGreaterThanOrEqual(4.5);
  });
  test('o que se toca ou desenha informação: 3:1 sobre o papel', () => {
    expect(contraste(CADERNO.anel[modo], c.fundo)).toBeGreaterThanOrEqual(3);
    for (const k of ['cat-casa', 'cat-limpeza', 'cat-compras', 'cat-servicos', 'anel-azul', 'mya-1', 'mya-2', 'mya-3'] as const) expect(contraste(c[k], c.fundo)).toBeGreaterThanOrEqual(3);
  });
});

/* as cenas da tela do Plus (CenasDoPlus, DEC-M-265): iguais nos dois temas. O texto fica em cima, longe do clarão, sobre o degradê */
test('as cenas do Plus: as duas frases passam de 4,5:1 no degradê, e os balões também', () => {
  const { CENAS, PECAS_DA_CENA: p } = require('../src/tema/cenas') as typeof import('../src/tema/cenas');
  for (const c of Object.values(CENAS)) for (const letra of [c.titulo, c.suave]) for (const fundo of [c.de, c.ate]) expect(contraste(letra, fundo)).toBeGreaterThanOrEqual(4.5);
  expect(contraste(p.balaoTexto, p.balao)).toBeGreaterThanOrEqual(4.5);
  expect(contraste(p.balaoTexto, p.balaoMeu)).toBeGreaterThanOrEqual(4.5);
  expect(contraste(p.antesTexto, p.antes)).toBeGreaterThanOrEqual(4.5);
  expect(contraste(p.depoisTexto, p.depois)).toBeGreaterThanOrEqual(4.5);
});

/* a cena da entrada (CENA_SEDA): o título, a frase e a pergunta sobre o verde, nos dois temas */
describe.each(['claro', 'escuro'] as const)('Cena de apresentação no tema %s', modo => {
  const c = CENA_SEDA[modo];
  test('texto e texto suave: 4,5:1 sobre o alto e o pé do degradê', () => {
    for (const f of [c.de, c.ate]) {
      expect(contraste(c.texto, f)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c.textoSuave, f)).toBeGreaterThanOrEqual(4.5);
    }
  });
  test('a pergunta no balão: 4,5:1', () => {
    expect(contraste(c.balaoTexto, c.balao)).toBeGreaterThanOrEqual(4.5);
  });
});
