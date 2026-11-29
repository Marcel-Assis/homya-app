import { act, render, fireEvent } from '@testing-library/react-native';
import { AppState } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import Lab from '../src/app/lab';
import { EntradaLab } from '../src/homya2/lab/EntradaLab';
import { verificarSessaoLab } from '../src/homya2/lab/portaSupabase';
import { definirRotaDaTelemetria, telemetriaLabBloqueada, rotaDoLab } from '../src/homya2/lab/privacidade';

const mockRouter = { push: jest.fn(), canGoBack: jest.fn(() => false), replace: jest.fn(), back: jest.fn() };
let mockSessao: Session | null;
let mockFoco = true;
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useIsFocused: () => mockFoco,
  useFocusEffect: (fn: () => void) => jest.requireActual('react').useEffect(fn, [fn]),
}));
jest.mock('../src/dados/sessao', () => ({ useSessao: () => ({ sessao: mockSessao, carregando: false, casa: { id: 'casa-sintetica' } }) }));
jest.mock('../src/homya2/lab/portaSupabase', () => ({ verificarSessaoLab: jest.fn() }));
// Ícone e área segura são dependências visuais/nativas, não o comportamento em teste.
jest.mock('lucide-react-native', () => ({ FlaskConical: () => null }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: jest.requireActual('react-native').View }));
jest.mock('@/components/ui', () => {
  const React = jest.requireActual('react');
  const { View, Text, Pressable } = jest.requireActual('react-native');
  return {
    Grupo: ({ children }: { children: React.ReactNode }) => React.createElement(View, null, children),
    Linha: ({ titulo, aoTocar }: { titulo: string; aoTocar: () => void }) => React.createElement(Pressable, { onPress: aoTocar }, React.createElement(Text, null, titulo)),
  };
});
const consultar = jest.mocked(verificarSessaoLab);
const sessao = (id: string, candidata = true): Session => ({
  access_token: 'token-ficticio', refresh_token: 'refresh-ficticio', expires_in: 3600, expires_at: Math.floor(Date.now()/1000)+3600, token_type: 'bearer',
  user: { id, app_metadata: { homya_lab: candidata }, user_metadata: {}, aud: 'authenticated', created_at: '2026-11-29T00:00:00Z' },
});
const permitir = (conta: string) => ({ conta, permitido: true as const, expiraEm: Date.now()+30_000 });

describe('entrada do Homya 2.0 no aplicativo atual', () => {
  const anterior = AppState.currentState;
  beforeEach(() => { jest.clearAllMocks(); AppState.currentState = 'active'; mockSessao = sessao('a'); mockFoco = true; consultar.mockResolvedValue(null); });
  afterEach(() => { AppState.currentState = anterior; definirRotaDaTelemetria('/'); });
  it('URL direta nega acesso sem autorização remota, mesmo com metadado local', async () => {
    const tela = await render(<Lab />);
    await act(async () => {});
    expect(consultar).toHaveBeenCalledWith(mockSessao);
    expect(tela.queryByText('Seu dia')).toBeNull();
    await fireEvent.press(tela.getByRole('button', { name: 'Voltar ao Homya atual' }));
    expect(mockRouter.replace).toHaveBeenCalledWith('/eu/ajustes');
    await tela.unmount();
  });
  it('monta somente a sessão autorizada, descarta ao trocar de conta e perder foco', async () => {
    consultar.mockImplementation(async s => s?.user.id === 'a' ? permitir('a') : null);
    const tela = await render(<Lab />);
    await act(async () => {});
    expect(tela.getByText('Seu dia')).toBeTruthy();
    mockSessao = sessao('b');
    await tela.rerender(<Lab />);
    expect(tela.queryByText('Seu dia')).toBeNull();
    mockFoco = false;
    await tela.rerender(<Lab />);
    expect(tela.queryByText('Homya Lab')).toBeNull();
    await tela.unmount();
  });
  it('não consulta usuários comuns; exibe entrada somente após confirmação remota', async () => {
    mockSessao = sessao('a', false);
    const tela = await render(<EntradaLab />);
    expect(tela.queryByText('Homya Lab')).toBeNull();
    expect(consultar).not.toHaveBeenCalled();
    mockSessao = sessao('a');
    consultar.mockResolvedValue(permitir('a'));
    await tela.rerender(<EntradaLab />);
    await act(async () => {});
    await fireEvent.press(tela.getByText('Homya Lab'));
    expect(mockRouter.push).toHaveBeenCalledWith('/lab');
    mockSessao = sessao('b', false);
    await tela.rerender(<EntradaLab />);
    expect(tela.queryByText('Homya Lab')).toBeNull();
    await tela.unmount();
  });
  it('não confunde rota Lab com rotas do app atual e restaura telemetria ao sair', () => {
    expect(rotaDoLab('/lab')).toBe(true);
    expect(rotaDoLab('/laboratorio')).toBe(false);
    definirRotaDaTelemetria('/lab');
    expect(telemetriaLabBloqueada()).toBe(true);
    definirRotaDaTelemetria('/eu/ajustes');
    expect(telemetriaLabBloqueada()).toBe(false);
  });
});
