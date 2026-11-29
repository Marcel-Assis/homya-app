import { abrirRepositorioLocal, type AdaptadorLocal, type CodecLocal } from '../src/homya2/dados/armazenamento';
import { criarArmazenamentoMemoria } from '../src/homya2/dados/memoria';
const codec: CodecLocal<{ n: number }> = { versao: 1, validar: v => v && typeof v === 'object' && Object.keys(v).length === 1 && 'n' in v && typeof v.n === 'number' && Number.isFinite(v.n) ? { n: v.n } : null };
const abrir = (a = criarArmazenamentoMemoria(), dono = 'a', colecao = 'planos') => abrirRepositorioLocal(a, dono, colecao, codec);
describe('contrato de armazenamento local', () => {
  it('isola dono, coleção e identidade; devolve cópias e diferencia zero de ausência', async () => {
    const a = criarArmazenamentoMemoria(), r = abrir(a);
    expect(await r.ler('p')).toEqual({ estado: 'ausente' });
    expect(await r.salvar('p', null, { n: 0 })).toEqual({ estado: 'gravado', revisao: 1 });
    expect(await abrir(a, 'b').ler('p')).toEqual({ estado: 'ausente' });
    expect(await abrir(a, 'a', 'outros').ler('p')).toEqual({ estado: 'ausente' });
    const l = await r.ler('p');
    if (l.estado !== 'encontrado') throw Error('registro ausente');
    l.dados.n = 9;
    expect(await r.ler('p')).toEqual({ estado: 'encontrado', revisao: 1, dados: { n: 0 } });
  });
  it('aceita somente uma gravação concorrente para a mesma revisão', async () => {
    const a = criarArmazenamentoMemoria(), r = abrir(a), s = abrir(a);
    const rs = await Promise.all([r.salvar('p', null, { n: 1 }), s.salvar('p', null, { n: 2 })]);
    expect(rs.map(x => x.estado).sort()).toEqual(['conflito','gravado']);
    expect(await r.salvar('p', 1, { n: 3 })).toEqual({ estado: 'gravado', revisao: 2 });
    expect(await s.salvar('p', 1, { n: 4 })).toEqual({ estado: 'conflito' });
  });
  it('mantém tombstone e rejeita recriação por ID ou revisão antiga', async () => {
    const r = abrir();
    await r.salvar('p', null, { n: 1 });
    expect(await r.remover('p', 1)).toEqual({ estado: 'gravado', revisao: 2 });
    expect(await r.ler('p')).toEqual({ estado: 'removido', revisao: 2 });
    expect(await r.salvar('p', null, { n: 2 })).toEqual({ estado: 'conflito' });
    expect(await r.salvar('p', 2, { n: 2 })).toEqual({ estado: 'conflito' });
  });
  it('não sobrescreve esquema desconhecido nem aceita dados inválidos', async () => {
    const a = criarArmazenamentoMemoria(), r = abrir(a);
    await r.salvar('p', null, { n: 1 });
    const outro = abrirRepositorioLocal(a, 'a', 'planos', { ...codec, versao: 2 });
    expect(await outro.ler('p')).toEqual({ estado: 'incompativel' });
    expect(await outro.salvar('p', 1, { n: 9 })).toEqual({ estado: 'invalido' });
    expect(await r.salvar('p', 1, { n: NaN })).toEqual({ estado: 'invalido' });
    expect(await r.ler('../p')).toEqual({ estado: 'invalido' });
  });
  it('distingue JSON corrompido de falha de I/O e não o sobrescreve', async () => {
    const a: AdaptadorLocal = {
      ler: async chave => ({ estado: 'encontrado', registro: { chave, esquema: 1, revisao: 1, removido: false, dados: '{' } }),
      compararEGravar: jest.fn(),
    };
    const r = abrir(a);
    expect(await r.ler('p')).toEqual({ estado: 'invalido' });
    expect(await r.salvar('p', 1, { n: 1 })).toEqual({ estado: 'invalido' });
    expect(a.compararEGravar).not.toHaveBeenCalled();
  });
  it('falha de I/O não é ausência e sessão fechada ignora resposta atrasada', async () => {
    const falha: AdaptadorLocal = { ler: async () => { throw Error('I/O'); }, compararEGravar: jest.fn() };
    expect(await abrir(falha).ler('p')).toEqual({ estado: 'indisponivel' });
    expect(await abrir(falha).salvar('p', null, { n: 1 })).toEqual({ estado: 'indisponivel' });
    expect(falha.compararEGravar).not.toHaveBeenCalled();
    let concluir: (v: { estado: 'ausente' }) => void = () => {};
    const a: AdaptadorLocal = { ler: () => new Promise(resolve => { concluir = resolve; }), compararEGravar: jest.fn() };
    const r = abrir(a), leitura = r.ler('p');
    r.fechar(); concluir({ estado: 'ausente' });
    expect(await leitura).toEqual({ estado: 'fechado' });
    expect(await r.salvar('p', null, { n: 1 })).toEqual({ estado: 'fechado' });
  });
});
