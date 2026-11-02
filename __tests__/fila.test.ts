/* Regras da fila de gravação: o que se junta, o que se anula e o que fazer com cada resposta do servidor. */
import { desfecho, enfileirar, fraseDaRecusa, type Op } from '../src/dados/fila-regras';

const em = '2026-10-21T10:00:00Z';
const linha = (o: Partial<Op> & Record<string, unknown>) => ({ t: 'members', m: { user_id: 'u', household_id: 'c' }, casa: 'c', em, ...o }) as Op;

describe('enfileirar', () => {
  test('duas mudanças na mesma linha viram uma só, com os dois campos', () => {
    let f = enfileirar([], linha({ patch: { display_name: 'Gu' } }));
    f = enfileirar(f, linha({ patch: { avatar: '🦊' } }));
    f = enfileirar(f, linha({ patch: { display_name: 'Gus' } }));
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ patch: { display_name: 'Gus', avatar: '🦊' } });
  });

  test('linha criada e apagada antes de chegar ao servidor nem vai', () => {
    let f = enfileirar([], { t: 'tasks', m: { id: 't1' }, ins: { title: 'Lixo' }, casa: 'c', em });
    f = enfileirar(f, { t: 'tasks', m: { id: 't1' }, del: true, casa: 'c', em });
    expect(f).toEqual([]);
  });

  test('mudança depois de criar entra na criação', () => {
    let f = enfileirar([], { t: 'tasks', m: { id: 't1' }, ins: { title: 'Lixo' }, casa: 'c', em });
    f = enfileirar(f, { t: 'tasks', m: { id: 't1' }, patch: { title: 'Lixo reciclável' }, casa: 'c', em });
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ ins: { title: 'Lixo reciclável' } });
  });

  test('não junta por cima de uma função do banco (a ordem importa)', () => {
    let f = enfileirar([], linha({ patch: { display_name: 'A' } }));
    f = enfileirar(f, { rpc: 'complete_task', args: { p_task_id: 't1' }, casa: 'c', em });
    f = enfileirar(f, linha({ patch: { display_name: 'B' } }));
    expect(f).toHaveLength(3);
  });

  test('linhas diferentes ficam separadas e não muda a fila de entrada', () => {
    const a = enfileirar([], linha({ patch: { display_name: 'A' } }));
    const b = enfileirar(a, { t: 'members', m: { user_id: 'outro', household_id: 'c' }, patch: { display_name: 'B' }, casa: 'c', em });
    expect(a).toHaveLength(1);
    expect(b).toHaveLength(2);
  });
});

describe('desfecho', () => {
  test.each([
    [200, false, 'ok'],
    [0, true, 'sem-rede'],
    [503, true, 'sem-rede'],
    [429, true, 'sem-rede'],
    [401, true, 'sem-login'],
    [403, true, 'recusada'],
    [400, true, 'recusada'],
  ] as const)('status %i (erro %s) = %s', (status, erro, esperado) => {
    expect(desfecho(status, erro)).toBe(esperado);
  });
});

describe('fraseDaRecusa', () => {
  it('a regra do banco, em português, vai como está', () => {
    expect(fraseDaRecusa('borda ainda não conquistada')).toBe('Não foi salvo: borda ainda não conquistada.');
    expect(fraseDaRecusa('Só um responsável pode mudar as configurações da casa')).toBe('Não foi salvo: só um responsável pode mudar as configurações da casa.');
  });
  it('o erro técnico vira uma frase sem termos internos', () => {
    expect(fraseDaRecusa('new row violates row-level security policy for table "households"')).toBe('Não deu para salvar uma mudança. Ela voltou ao que estava.');
    expect(fraseDaRecusa('')).toBe('Não deu para salvar uma mudança. Ela voltou ao que estava.');
  });
});
