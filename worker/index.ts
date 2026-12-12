/* Worker do site homya.app (wrangler.jsonc). Quase tudo é arquivo estático (o app web, env.ASSETS); este código só roda antes nos
   caminhos de run_worker_first, para o conector do Homya 2 morar no domínio do Homya:
   - https://homya.app/mcp → a Edge Function homya-mcp do Supabase (o mesmo conector, com o cabeçalho x-homya-mcp-base para ela
     responder com o endereço público). Os diretórios das IAs pedem o conector no domínio do próprio serviço.
   - os metadados do OAuth (RFC 9728 e RFC 8414) no domínio do site, repassados do Supabase.
   - /.well-known/openai-apps-challenge → o código de verificação do domínio que o painel da OpenAI dá (variável OPENAI_APPS_CHALLENGE).
   Sem segredo aqui: o token é o da pessoa, conferido pela função; o Worker só repassa. */

export const SUPABASE = 'https://btxhdniugpyfmhtspiqj.supabase.co';
export const MCP_SUPABASE = `${SUPABASE}/functions/v1/homya-mcp`;
export const MCP_PUBLICO = 'https://homya.app/mcp';

type Ambiente = { ASSETS: { fetch: (r: Request) => Promise<Response> }; OPENAI_APPS_CHALLENGE?: string };

/** Para onde vai cada caminho do conector; null = arquivo estático do site. */
export function destinoDe(caminho: string): string | null {
  if (caminho === '/mcp' || caminho === '/mcp/') return MCP_SUPABASE;
  if (caminho === '/.well-known/oauth-protected-resource/mcp' || caminho === '/.well-known/oauth-protected-resource') {
    return `${MCP_SUPABASE}/.well-known/oauth-protected-resource`;
  }
  // clientes da versão antiga do MCP procuram o servidor de autorização na origem do conector: é o Auth do Supabase
  if (caminho === '/.well-known/oauth-authorization-server' || caminho === '/.well-known/oauth-authorization-server/mcp') {
    return `${SUPABASE}/.well-known/oauth-authorization-server/auth/v1`;
  }
  return null;
}

/** O pedido repassado (o corpo do MCP é pequeno, vai lido inteiro): mesmo método, corpo e cabeçalhos, menos os do navegador que não interessam ao Supabase (cookie, host). */
export async function repassar(req: Request, destino: string): Promise<Request> {
  const h = new Headers(req.headers);
  for (const k of ['cookie', 'host', 'cf-connecting-ip', 'x-forwarded-host']) h.delete(k);
  h.set('x-homya-mcp-base', MCP_PUBLICO);
  const temCorpo = req.method !== 'GET' && req.method !== 'HEAD';
  return new Request(destino, { method: req.method, headers: h, body: temCorpo ? await req.arrayBuffer() : undefined, redirect: 'manual' });
}

export default {
  async fetch(req: Request, env: Ambiente): Promise<Response> {
    const caminho = new URL(req.url).pathname;
    if (caminho === '/.well-known/openai-apps-challenge') {
      const codigo = (env.OPENAI_APPS_CHALLENGE ?? '').trim();
      return codigo
        ? new Response(codigo, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
        : new Response('não configurado', { status: 404 });
    }
    const destino = destinoDe(caminho);
    if (!destino) return env.ASSETS.fetch(req);
    // o conector leva junto a consulta (?conjunto=essencial manda só parte dos blocos)
    return fetch(await repassar(req, destino === MCP_SUPABASE ? destino + new URL(req.url).search : destino));
  },
};
