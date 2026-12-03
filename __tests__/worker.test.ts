/* Worker do site (worker/index.ts): homya.app/mcp repassa para a Edge Function homya-mcp; o resto é o site estático. */
import trabalhador, { MCP_PUBLICO, MCP_SUPABASE, SUPABASE, destinoDe, repassar } from '../worker/index';

describe('caminhos do conector no domínio do Homya', () => {
  test('o conector e os metadados do OAuth vão para o Supabase', () => {
    expect(destinoDe('/mcp')).toBe(MCP_SUPABASE);
    expect(destinoDe('/.well-known/oauth-protected-resource/mcp')).toBe(`${MCP_SUPABASE}/.well-known/oauth-protected-resource`);
    expect(destinoDe('/.well-known/oauth-authorization-server')).toBe(`${SUPABASE}/.well-known/oauth-authorization-server/auth/v1`);
  });

  test('o resto é arquivo do site', () => {
    for (const c of ['/', '/hoje', '/mcpx', '/mcp/outra', '/.well-known/apple-app-site-association', '/privacidade.html']) expect(destinoDe(c)).toBeNull();
  });

  test('o repasse avisa o endereço público e tira o cookie', async () => {
    const r = await repassar(
      new Request('https://homya.app/mcp', { method: 'POST', headers: { Authorization: 'Bearer x', Cookie: 'a=1', 'Content-Type': 'application/json' }, body: '{"a":1}' }),
      MCP_SUPABASE,
    );
    expect(r.url).toBe(MCP_SUPABASE);
    expect(r.method).toBe('POST');
    expect(await r.text()).toBe('{"a":1}');
    expect(r.headers.get('authorization')).toBe('Bearer x');
    expect(r.headers.get('cookie')).toBeNull();
    expect(r.headers.get('x-homya-mcp-base')).toBe(MCP_PUBLICO);
  });

  test('verificação de domínio da OpenAI: só o código, em texto; sem código, 404', async () => {
    const assets = { fetch: jest.fn() };
    const req = new Request('https://homya.app/.well-known/openai-apps-challenge');
    const com = await trabalhador.fetch(req, { ASSETS: assets, OPENAI_APPS_CHALLENGE: ' abc123 \n' });
    expect(com.status).toBe(200);
    expect(await com.text()).toBe('abc123');
    expect((await trabalhador.fetch(req, { ASSETS: assets, OPENAI_APPS_CHALLENGE: '' })).status).toBe(404);
    expect(assets.fetch).not.toHaveBeenCalled();
  });

  test('caminho do site passa para os arquivos', async () => {
    const pagina = new Response('ok');
    const assets = { fetch: jest.fn().mockResolvedValue(pagina) };
    expect(await trabalhador.fetch(new Request('https://homya.app/hoje'), { ASSETS: assets })).toBe(pagina);
  });
});
