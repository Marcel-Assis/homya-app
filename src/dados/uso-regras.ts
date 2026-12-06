/* Regras da medição de uso do app: o nome de cada aba no painel e como o app se apresenta (versão e aparelho).
   Sem nada do conteúdo da pessoa: só navegação, a versão e o aparelho, como no PWA (js/metrics.js). */

/* a aba do app com o nome que o painel já conhece do PWA (NAMES do admin.html); o que só existe aqui vai com o nome da rota */
const ABAS: Record<string, string> = { index: 'home', dinheiro: 'bills', financas: 'bills', compras: 'shop', casa: 'placar', eu: 'eu' };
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

/* a porta que levou ao Homya Plus, com as chaves que o painel já conhece do PWA (RET_PLANO do admin.html): o app só tem a frase */
export function portaDoPlus(motivo?: string) {
  if (!motivo) return 'menu';
  /* o cartão do resultado de cada aba (regras/resultadoPlus.ts) */
  if (/fechado, o acerto/i.test(motivo)) return 'cartao-dinheiro';
  if (/Quem fez o quê e as semanas/i.test(motivo)) return 'cartao-casa';
  if (/preços por mercado/i.test(motivo)) return 'cartao-compras';
  if (/desempenho dos hábitos/i.test(motivo)) return 'cartao-pessoal';
  if (/anteriores|de antes/i.test(motivo)) return 'hist';
  if (/tarefas por fazer/i.test(motivo)) return 'tasks';
  if (/gastos por m/i.test(motivo)) return 'gastos';
  if (/contas se repetem/i.test(motivo)) return 'contas';
  if (/tarefas se repetem/i.test(motivo)) return 'rotinas';
  if (/hábitos/i.test(motivo)) return 'habitos';
  if (/listas/i.test(motivo)) return 'listas';
  return 'charts';
}

/* de onde a pessoa veio, para a aba Marketing do painel: a campanha (utm_*) do link que abriu o app, se houver, e a loja.
   Nada de identificador do aparelho: só o nome da campanha, como no PWA (js/metrics.js) */
export function origemDoLink(url: string | null | undefined, os: string) {
  let q: URLSearchParams | null = null;
  try {
    if (url && url.includes('?')) q = new URLSearchParams(url.slice(url.indexOf('?') + 1).split('#')[0]);
  } catch {}
  const g = (k: string) => (q?.get(k) || '').slice(0, 80) || null;
  return { p_s: g('utm_source') ?? g('ref'), p_m: g('utm_medium'), p_c: g('utm_campaign'), p_r: null, p_l: q?.get('convite') ? 'convite' : plataformaDoApp(os) };
}
