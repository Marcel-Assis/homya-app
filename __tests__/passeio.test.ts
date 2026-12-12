/* O passeio de cada aba (DEC-M-105): poucos passos, textos curtos e simples, e cada passo aponta para um ponto com nome. */
import { PASSEIOS } from '../src/dados/regras/passeios';
import { CHAVES_DOS_GUIAS } from '../src/dados/regras/guias';

const abas = Object.keys(PASSEIOS) as (keyof typeof PASSEIOS)[];

describe('passeio das abas', () => {
  it('as 5 abas têm passeio, cada um com 2 ou 3 passos', () => {
    expect([...abas].sort((a, b) => a.localeCompare(b))).toEqual(['casa', 'compras', 'dinheiro', 'eu', 'hoje']);
    for (const a of abas) expect(PASSEIOS[a].passos.length).toBeGreaterThanOrEqual(2), expect(PASSEIOS[a].passos.length).toBeLessThanOrEqual(3);
  });

  it('usa as mesmas chaves do guia antigo (quem já viu não vê de novo)', () => {
    for (const a of abas) expect(PASSEIOS[a].chave).toBe(CHAVES_DOS_GUIAS[a]);
  });

  it('cada passo aponta para um ponto com nome ("plus" ou "aba.ponto")', () => {
    for (const a of abas)
      for (const p of PASSEIOS[a].passos) for (const nome of typeof p.alvo === 'string' ? [p.alvo] : p.alvo) expect(nome).toMatch(/^(plus|(hoje|casa|compras|financas|eu)\.[a-z]+)$/);
  });

  it('textos curtos e sem termo técnico', () => {
    for (const a of abas)
      for (const p of PASSEIOS[a].passos) {
        expect(p.titulo.length).toBeLessThanOrEqual(32);
        expect(p.texto.length).toBeLessThanOrEqual(170);
        expect(p.texto).not.toMatch(/\b(IA|app|clique|clicar|botão flutuante|FAB|tap)\b/i);
      }
  });

  it('a Casa não fala de contas nem de acerto, só dos custos (DEC-M-106)', () => {
    const casa = PASSEIOS.casa.passos.map(p => `${p.titulo} ${p.texto}`).join(' ');
    expect(casa).not.toMatch(/acerto|quem deve|quem paga/i);
    expect(PASSEIOS.casa.passos.map(p => p.alvo)).toContain('casa.custos');
  });
});
