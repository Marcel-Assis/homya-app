import { inicialLab, iniciarLab, concluirLab, podeAbrirLab } from '../src/homya2/core/acesso';
import { criarAmbienteLab } from '../src/homya2/lab/ambiente';

describe('fundação isolada do Homya Lab', () => {
  it('nega por padrão e durante verificação', () => {
    expect(podeAbrirLab(inicialLab(), 'a', 1)).toBe(false);
    expect(podeAbrirLab(iniciarLab(inicialLab(), 'a'), 'a', 1)).toBe(false);
  });
  it('autoriza só conta correspondente e antes da expiração', () => {
    const p = iniciarLab(inicialLab(), 'a');
    const s = concluirLab(p, p.tentativa, { conta: 'a', permitido: true, expiraEm: 10 }, 1);
    expect(podeAbrirLab(s, 'a', 9)).toBe(true);
    expect(podeAbrirLab(s, 'b', 9)).toBe(false);
    expect(podeAbrirLab(s, 'a', 10)).toBe(false);
  });
  it('ignora resposta atrasada após troca de conta', () => {
    const a = iniciarLab(inicialLab(), 'a');
    const b = iniciarLab(a, 'b');
    expect(concluirLab(b, a.tentativa, { conta: 'a', permitido: true, expiraEm: 10 }, 1)).toEqual(b);
  });
  it('nega erro, resposta de outra conta, prazo inválido e recusa', () => {
    const p = iniciarLab(inicialLab(), 'a');
    for (const r of [null, { conta: 'b', permitido: true, expiraEm: 10 }, { conta: 'a', permitido: true, expiraEm: NaN }, { conta: 'a', permitido: false, expiraEm: 10 }, { conta: 'a', permitido: true, expiraEm: 1 }]) {
      expect(podeAbrirLab(concluirLab(p, p.tentativa, r, 1), 'a', 1)).toBe(false);
    }
  });
  it('separa instâncias, não expõe referência mutável e descarta sessão', () => {
    const a = criarAmbienteLab(), b = criarAmbienteLab();
    a.listar()[0].concluida = true;
    expect(a.listar()[0].concluida).toBe(false);
    expect(a.concluir('demo-agua', true)).toBe(true);
    expect(b.listar()[0].concluida).toBe(false);
    expect(a.concluir('inexistente', true)).toBe(false);
    a.descartar();
    expect(a.listar()).toEqual([]);
    expect(a.concluir('demo-agua', true)).toBe(false);
  });
});
