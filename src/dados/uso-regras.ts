/* Regras da medição de uso do app: o nome de cada aba no painel e como o app se apresenta (versão e aparelho).
   Sem nada do conteúdo da pessoa: só navegação, a versão e o aparelho, como no PWA (js/metrics.js). */

/* a aba do app com o nome que o painel já conhece do PWA (NAMES do admin.html); o que só existe aqui vai com o nome da rota */
const ABAS: Record<string, string> = { index: 'home', dinheiro: 'bills', compras: 'shop', casa: 'placar', eu: 'eu' };
export const abaDoPainel = (rota: string) => {
  const r = rota.replace(/^\/+/, '').split('/')[0] || 'index';
  return ABAS[r] ?? r;
};

/* a versão vai com "app-" na frente, para o painel separar do site (o PWA manda só o número) */
export const versaoDoApp = (v: string | null | undefined) => `app-${v || '?'}`.slice(0, 20);

/* o aparelho: "app-ios" ou "app-android", para não somar com o iPhone e o Android do site */
export const plataformaDoApp = (os: string) => `app-${os === 'ios' ? 'ios' : 'android'}`;

/* client_errors não tem coluna de aparelho: o painel lê o user_agent ("iPhone" ou "Android" no texto) */
export const agenteDoApp = (os: string, osVersao: string | number, v: string | null | undefined) =>
  `HomyaApp/${v || '?'} (${os === 'ios' ? `iPhone; iOS ${osVersao}` : `Android ${osVersao}`})`.slice(0, 300);

/* o erro que repete não vai de novo, e no máximo 5 por abertura (como o logError do PWA) */
export function deveEnviarErro(vistos: Set<string>, msg: string) {
  if (vistos.size >= 5 || vistos.has(msg)) return false;
  vistos.add(msg);
  return true;
}
