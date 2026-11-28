import { act, render } from '@testing-library/react-native';
import { enviarUso, useMedirUso } from '@/dados/uso';

type Conta = { user: { id: string }; access_token: string };
type Evento = { name: string; user_id: string };
type Resposta = { status: number; error: Error | null };
const conta = (id: string): Conta => ({ user: { id }, access_token: id });
const ok: Resposta = { status: 201, error: null };
let mockSessao: Conta | null = null;
const mockSessaoDoCliente = jest.fn(() => mockSessao);
const mockInserir = jest.fn(async (_eventos: Evento[], _credencial?: string) => ok);
const mockOrigem = jest.fn(async (_origem: { p_s: string }, _credencial?: string) => ok);
const mockLink = jest.fn<Promise<string | null>, []>().mockResolvedValue(null);

jest.mock('expo-linking', () => ({ getInitialURL: () => mockLink() }));
jest.mock('expo-router', () => ({ usePathname: () => '/' }));
jest.mock('@/dados/erros', () => ({ erroDeQuem: jest.fn() }));
jest.mock('@/dados/sessao', () => ({ useSessao: () => ({ sessao: mockSessao, casa: null }) }));
jest.mock('@/dados/supabase', () => {
  const pedido = (enviar: (credencial?: string) => Promise<Resposta>) => ({
    setHeader: (_: string, credencial: string) => enviar(credencial),
    then: (resolver: (resposta: Resposta) => unknown) => enviar().then(resolver),
  });
  const cliente = {
    auth: { getSession: async () => ({ data: { session: mockSessaoDoCliente() }, error: null }) },
    from: () => ({ insert: (eventos: Evento[]) => pedido(credencial => mockInserir(eventos, credencial)) }),
    rpc: (_nome: string, origem: { p_s: string }) => pedido(credencial => mockOrigem(origem, credencial)),
  };
  return { supabase: cliente, solto: cliente };
});

function Medidor() {
  useMedirUso();
  return null;
}

async function abrirMedidor() {
  const arvore = await render(<Medidor />);
  return async (sessao: Conta | null) => {
    mockSessao = sessao;
    await arvore.rerender(<Medidor />);
  };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-11-28T12:00:00Z'));
  mockSessao = null;
  mockSessaoDoCliente.mockReset().mockImplementation(() => mockSessao);
  mockInserir.mockReset().mockResolvedValue(ok);
  mockOrigem.mockReset().mockResolvedValue(ok);
  mockLink.mockReset().mockResolvedValue(null);
});

afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

test('trocar de conta descarta o lote anterior e registra a nova abertura', async () => {
  const mudarSessao = await abrirMedidor();
  await mudarSessao(conta('a'));
  await mudarSessao(conta('b'));
  await enviarUso();

  expect(mockInserir).toHaveBeenCalledTimes(1);
  expect(mockInserir).toHaveBeenCalledWith(
    [expect.objectContaining({ name: 'open', user_id: 'b' })],
    'Bearer b',
  );
});

test('resposta tardia de envio malsucedido não reintroduz o lote ao voltar para a mesma conta', async () => {
  const mudarSessao = await abrirMedidor();
  await mudarSessao(conta('a'));
  let responder!: (resposta: Resposta) => void;
  mockInserir.mockReturnValueOnce(new Promise(resolve => { responder = resolve; }));
  const envio = enviarUso();
  await act(async () => {});
  expect(mockInserir).toHaveBeenCalledTimes(1);
  await mudarSessao(null);
  await mudarSessao(conta('a'));
  responder({ status: 0, error: Error('rede indisponível') });
  await envio;
  await enviarUso();

  expect(mockInserir).toHaveBeenCalledTimes(2);
  expect(mockInserir.mock.calls[1]).toEqual([
    [expect.objectContaining({ name: 'open', user_id: 'a' })],
    'Bearer a',
  ]);
});

test('a origem lida depois da troca de conta é descartada', async () => {
  const mudarSessao = await abrirMedidor();
  let abrirLink!: (url: string) => void;
  mockLink.mockReturnValueOnce(new Promise(resolve => { abrirLink = resolve; }));
  mockLink.mockResolvedValueOnce('homya:///?utm_source=teste-b');
  await mudarSessao(conta('a'));
  await mudarSessao(conta('b'));
  await act(async () => abrirLink('homya:///?utm_source=teste-a'));

  expect(mockOrigem).toHaveBeenCalledTimes(1);
  expect(mockOrigem).toHaveBeenCalledWith(expect.objectContaining({ p_s: 'teste-b' }), 'Bearer b');
});

test('o lote é descartado se a sessão do cliente já divergiu', async () => {
  const mudarSessao = await abrirMedidor();
  await mudarSessao(conta('a'));
  mockSessaoDoCliente.mockReturnValue(conta('b'));
  await enviarUso();

  expect(mockInserir).not.toHaveBeenCalled();
});
