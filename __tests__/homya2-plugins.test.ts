import { lerManifestoPlugin } from '../src/homya2/plugins/manifesto';
import { aceitaEfeitoPlugin, transicionarPlugin, type InstalacaoPlugin } from '../src/homya2/plugins/ciclo';

const manifesto = { id: 'estudo', versao: 1, nome: 'Estudo', capacidades: [{ id: 'registro.numero', versao: 1 }] };
const base: InstalacaoPlugin = { id: 'i1', dono: 'a', manifestoId: 'estudo', manifestoVersao: 1, estado: 'rascunho', revisao: 0 };
describe('contratos iniciais de plugins', () => {
  it('valida manifesto e copia referências', () => {
    const v = lerManifestoPlugin(manifesto);
    expect(v).toEqual(manifesto);
    expect(v?.capacidades).not.toBe(manifesto.capacidades);
    expect(v?.capacidades[0]).not.toBe(manifesto.capacidades[0]);
  });
  it('rejeita capacidades desconhecidas, duplicadas, versões e campos arbitrários', () => {
    for (const v of [null, {...manifesto, versao: 0}, {...manifesto, codigo: 'executar'}, {...manifesto, capacidades: []}, {...manifesto, capacidades: [{id: 'sql', versao: 1}]}, {...manifesto, capacidades: [{id: 'registro.numero', versao: 2}]}, {...manifesto, capacidades: [...manifesto.capacidades, ...manifesto.capacidades]}, {...manifesto, capacidades: [{id: 'registro.numero', versao: 1, script: 'x'}]}]) {
      expect(lerManifestoPlugin(v)).toBeNull();
    }
  });
  it('ativa, pausa e reativa com nova revisão, preservando a identidade', () => {
    const a = transicionarPlugin(base, {dono:'a', revisaoEsperada:0, acao:'ativar', confirmado:true});
    expect(a.ok).toBe(true);
    if (!a.ok) throw new Error('ativação falhou');
    expect(aceitaEfeitoPlugin(a.instalacao, 'a', 1)).toBe(true);
    const p = transicionarPlugin(a.instalacao, {dono:'a', revisaoEsperada:1, acao:'pausar', confirmado:true});
    if (!p.ok) throw new Error('pausa falhou');
    expect(aceitaEfeitoPlugin(p.instalacao, 'a', 1)).toBe(false);
    expect(aceitaEfeitoPlugin(p.instalacao, 'a', 2)).toBe(false);
    const r = transicionarPlugin(p.instalacao, {dono:'a', revisaoEsperada:2, acao:'reativar', confirmado:true});
    expect(r).toEqual({ok:true, instalacao:{...base, estado:'ativo', revisao:3}});
    expect(base.estado).toBe('rascunho');
  });
  it('nega outra conta, revisão obsoleta e falta de confirmação', () => {
    const p = { dono:'a', revisaoEsperada:0, acao:'ativar' as const, confirmado:true };
    expect(transicionarPlugin(base,{...p,dono:'b'})).toEqual({ok:false,motivo:'conta'});
    expect(transicionarPlugin(base,{...p,revisaoEsperada:1})).toEqual({ok:false,motivo:'revisao'});
    expect(transicionarPlugin(base,{...p,confirmado:false})).toEqual({ok:false,motivo:'confirmacao'});
  });
  it('não permite remover ativo nem reativar removido', () => {
    expect(transicionarPlugin({...base, estado:'ativo'}, {dono:'a',revisaoEsperada:0,acao:'remover',confirmado:true})).toEqual({ok:false,motivo:'transicao'});
    expect(transicionarPlugin({...base, estado:'removido'}, {dono:'a',revisaoEsperada:0,acao:'reativar',confirmado:true})).toEqual({ok:false,motivo:'transicao'});
  });
});
