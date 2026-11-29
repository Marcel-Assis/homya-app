import type { Session } from '@supabase/supabase-js';
import { supabase } from '../src/dados/supabase';
import { verificarSessaoLab } from '../src/homya2/lab/portaSupabase';

jest.mock('../src/dados/supabase', () => ({
  configurado: true,
  supabase: { auth: { getUser: jest.fn() } },
}));

describe('adaptador Auth do Lab', () => {
  it('usa getUser com token da sessão, nunca a permissão local', async () => {
    const getUser = jest.mocked(supabase.auth.getUser);
    const user = { id:'a', app_metadata:{homya_lab:true}, user_metadata:{}, aud:'authenticated', created_at:'2026-11-29T00:00:00Z' };
    const sessao: Session = { access_token:'token-teste', refresh_token:'refresh-teste', token_type:'bearer', expires_in:3600, expires_at:Math.floor(Date.now()/1000)+3600, user };
    getUser.mockResolvedValue({ data:{user:{...user,app_metadata:{}}},error:null });
    expect(await verificarSessaoLab(sessao)).toBeNull();
    getUser.mockResolvedValue({ data:{user},error:null });
    expect(await verificarSessaoLab(sessao)).toMatchObject({conta:'a',permitido:true});
    expect(getUser).toHaveBeenCalledWith('token-teste');
    getUser.mockClear();
    expect(await verificarSessaoLab(null)).toBeNull();
    expect(getUser).not.toHaveBeenCalled();
  });
});
