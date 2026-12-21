/* Revisão geral de design (Marcel 21/12/2026, DEC-M-221): o aviso de sem internet numa linha só e o campo da Mya só com frases que cabem. */
import { fraseDoSelo } from '@/dados/fila-regras';
import { CABE_NO_CAMPO, frasesDoCampo } from '@/dados/regras/myaDasPaginas';

describe('o aviso de sem internet', () => {
  it('diz quantas mudanças esperam, numa frase curta', () => {
    expect(fraseDoSelo({ pendentes: 3, semLogin: false, semArmazenamento: false })).toBe('Sem internet · 3 mudanças esperam a conexão');
    expect(fraseDoSelo({ pendentes: 1, semLogin: false, semArmazenamento: false })).toBe('Sem internet · 1 mudança espera a conexão');
    expect(fraseDoSelo({ pendentes: 0, semLogin: false, semArmazenamento: false })).toBe('Sem internet · o que mudar fica guardado');
  });
  it('pede para entrar de novo quando o login venceu', () => {
    expect(fraseDoSelo({ pendentes: 2, semLogin: true, semArmazenamento: false })).toBe('Entre de novo · 2 mudanças esperam o envio');
    expect(fraseDoSelo({ pendentes: 0, semLogin: true, semArmazenamento: false })).toBe('Entre de novo para enviar o que mudou');
  });
  it('fica curto para caber numa linha no celular de 344 px', () => {
    for (const n of [0, 1, 12, 999]) expect(fraseDoSelo({ pendentes: n, semLogin: false, semArmazenamento: false }).length).toBeLessThanOrEqual(46);
  });
});

describe('as frases do campo da Mya', () => {
  it('ficam só as que cabem numa linha', () => {
    const f = frasesDoCampo(['quem lavou mais a louça este mês?', 'montar a faxina de sábado']);
    expect(f.every(x => x.length <= CABE_NO_CAMPO)).toBe(true);
    expect(f.length).toBe(1);
  });
  it('sem nenhuma curta, ficam todas, para o campo nunca ficar vazio', () => {
    expect(frasesDoCampo(['uma frase muito comprida que não cabe de jeito nenhum']).length).toBe(1);
  });
  it('sem sugestões, chama a Mya com a pergunta padrão', () => {
    expect(frasesDoCampo([])).toEqual(['Mya, o que eu faço agora?']);
  });
});
