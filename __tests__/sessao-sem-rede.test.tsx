/* Abrir o app sem internet com o login vencido: o Supabase diz "sem sessão" (não conseguiu renovar), mas guarda o login.
   O app abre com ele (e a cópia do aparelho) em vez de cair em Entrar; sem login guardado, Entrar. */
import { act } from 'react';
import { createRoot } from 'test-renderer';

import { SessaoProvider, useSessao } from '@/dados/sessao';

const mockGuardada = { user: { id: 'eu' }, access_token: 'vencido', refresh_token: 'r' };
let mockTemGuardada = true;
let mockAoMudar: ((e: string, s: unknown) => void) | null = null;

jest.mock('@/dados/supabase', () => ({
  configurado: true,
  supabase: {
    auth: {
      onAuthStateChange: (f: (e: string, s: unknown) => void) => {
        mockAoMudar = f;
        Promise.resolve().then(() => f('INITIAL_SESSION', null));
        return { data: { subscription: { unsubscribe: () => {} } } };
      },
      getSession: async () => ({ data: { session: null }, error: null }),
    },
    rpc: async () => ({ data: null, error: { message: 'sem rede' } }),
  },
  definirCasaDoAparelho: () => {},
  pegarRecuperacaoCedo: () => null,
  sessaoGuardada: async () => (mockTemGuardada ? mockGuardada : null),
}));
jest.mock('@/dados/fila', () => ({ carregarFila: async () => {}, gravarLinha: () => {}, liberarFila: () => {} }));
jest.mock('@/dados/avisos', () => ({ esquecerAparelho: async () => {} }));
jest.mock('@/dados/loja', () => ({ lojaEntrar: () => {} }));
jest.mock('@/dados/tempoPrograma', () => ({ limparTempoPrograma: async () => {} }));
jest.mock('@/dados/copiaLocal', () => ({ apagarCopias: async () => {} }));
jest.mock('@/dados/entrar', () => ({ sairDoGoogle: () => {}, JA_ENTROU: 'x', linkDeRecuperacao: () => null }));
jest.mock('@/lib/guardado', () => ({
  ler: async (k: string, padrao: unknown) => (k.startsWith('homya-casas-') ? [{ id: 'c1', name: 'Casa', display_name: 'Eu', invite_code: null, avatar: null, member_count: 1, active: true }] : padrao),
  gravar: async () => true,
}));

const flush = async () => { for (let i = 0; i < 30; i++) await act(async () => { await Promise.resolve(); }); };

async function abrir() {

  const visto: { sessao: unknown; carregando: boolean; casa: unknown }[] = [];
  function Olhar() {
    const s = useSessao();
    visto.push({ sessao: s.sessao, carregando: s.carregando, casa: s.casa });
    return null;
  }
  const raiz = createRoot();
  await act(async () => { raiz.render(<SessaoProvider><Olhar /></SessaoProvider>); });
  await flush();
  return visto;
}

beforeEach(() => { mockTemGuardada = true; mockAoMudar = null; });

test('sem internet, com o login guardado: abre com a casa da cópia, nunca em Entrar', async () => {
  const visto = await abrir();
  const fim = visto[visto.length - 1];
  expect((fim.sessao as { user: { id: string } }).user.id).toBe('eu');
  expect(fim.carregando).toBe(false);
  expect((fim.casa as { id: string }).id).toBe('c1');
  // nunca mostrou "pronto e sem sessão" (a tela de Entrar) no caminho
  expect(visto.some(v => !v.carregando && !v.sessao)).toBe(false);
});

test('sem login guardado: Entrar, como antes', async () => {
  mockTemGuardada = false;
  const visto = await abrir();
  const fim = visto[visto.length - 1];
  expect(fim.sessao).toBeNull();
  expect(fim.carregando).toBe(false);
});

test('a internet volta e o login renova: segue com a sessão nova', async () => {
  const visto = await abrir();
  await act(async () => { mockAoMudar?.('TOKEN_REFRESHED', { user: { id: 'eu' }, access_token: 'novo', refresh_token: 'r2' }); });
  await flush();
  expect((visto[visto.length - 1].sessao as { access_token: string }).access_token).toBe('novo');
});

test('o login renova enquanto o app lê o login guardado: fica com a sessão nova, não cai em Entrar', async () => {
  let soltar!: () => void;
  const segura = new Promise<void>(r => { soltar = r; });
  const mod = jest.requireMock('@/dados/supabase') as { sessaoGuardada: () => Promise<unknown> };
  const antes = mod.sessaoGuardada;
  mod.sessaoGuardada = async () => { await segura; return null; };
  const visto: { sessao: unknown }[] = [];
  function Olhar() { visto.push({ sessao: useSessao().sessao }); return null; }
  const raiz = createRoot();
  await act(async () => { raiz.render(<SessaoProvider><Olhar /></SessaoProvider>); });
  await act(async () => { mockAoMudar?.('TOKEN_REFRESHED', { user: { id: 'eu' }, access_token: 'novo', refresh_token: 'r2' }); });
  soltar();
  await flush();
  mod.sessaoGuardada = antes;
  expect((visto[visto.length - 1].sessao as { access_token: string } | null)?.access_token).toBe('novo');
});
