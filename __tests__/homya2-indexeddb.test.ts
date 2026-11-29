import { abrirIndexedDbLab, chaveSinteticaLab } from '../src/homya2/dados/indexeddb';
describe('fronteira web sintética', () => {
  it('rejeita chaves de contas reais ou caminhos inválidos', () => {
    expect(chaveSinteticaLab({ dono: 'lab-a', colecao: 'planos', id: 'p' })).toBe(true);
    expect(chaveSinteticaLab({ dono: 'conta-real', colecao: 'planos', id: 'p' })).toBe(false);
    expect(chaveSinteticaLab({ dono: 'lab-a', colecao: 'planos', id: '../p' })).toBe(false);
  });
  it('não transforma indisponibilidade de abertura em armazenamento vazio', async () => {
    const fabrica = { open: () => { throw Error('indisponível'); } } as unknown as IDBFactory;
    expect(await abrirIndexedDbLab(fabrica)).toBeNull();
  });
});
