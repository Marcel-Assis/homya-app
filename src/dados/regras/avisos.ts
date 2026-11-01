/* Avisos no celular: as regras sem tela (testadas em __tests__/avisos.test.ts).
   A função push do banco manda o mesmo aviso ao site e ao app, com o endereço do PWA ("./?aba=compras&casa=…");
   aqui ele vira a aba do app novo e a casa que o aviso fala. */

/* as abas do PWA e onde elas moram no app novo (o public/sw.js repete esta lista para os avisos do navegador; Tarefas e Hábitos ficam no Hoje e no Eu; o placar, o mural e as anotações na Casa) */
export const ABAS: Record<string, string> = {
  hoje: '/',
  tarefas: '/',
  compras: '/compras',
  contas: '/dinheiro',
  bills: '/dinheiro',
  objetivos: '/eu',
  goals: '/eu',
  placar: '/casa',
  anotacoes: '/casa',
};

export type Destino = { rota: string; casa: string | null };

export function destinoDoAviso(url: unknown): Destino {
  if (typeof url !== 'string' || !url) return { rota: '/', casa: null };
  const q = url.includes('?') ? url.slice(url.indexOf('?') + 1).split('#')[0] : '';
  const p = new Map(
    q
      .split('&')
      .filter(Boolean)
      .map(par => {
        const [k, v = ''] = par.split('=');
        return [decodeURIComponent(k), decodeURIComponent(v)] as [string, string];
      }),
  );
  const casa = p.get('casa') || null;
  return { rota: ABAS[p.get('aba') ?? ''] ?? '/', casa: casa && /^[0-9a-f-]{36}$/i.test(casa) ? casa : null };
}

/* o código do aparelho que o serviço de avisos da Expo dá (o banco confere o mesmo formato em save_app_push) */
export const tokenValido = (t: unknown): t is string => typeof t === 'string' && t.length <= 200 && /^Expo(nent)?PushToken\[[^\]]+\]$/.test(t);
