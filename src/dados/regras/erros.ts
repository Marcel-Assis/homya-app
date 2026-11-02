/* Regras do Sentry (os erros do app, src/dados/erros.ts), sem tela e sem rede (testadas em __tests__/erros.test.ts).
   Liga só no app de verdade: no celular fora do desenvolvimento, e na web só em homya.app (o CI e o localhost ficam de fora). */
export function sentryLigado(os: string, dev: boolean, host: string | undefined, teste: boolean) {
  if (dev || teste) return false;
  if (os === 'web') return host === 'homya.app' || host === 'www.homya.app';
  return true;
}

/* nada da pessoa sai do aparelho: tira e-mail, nome, IP, cabeçalhos (a chave do login) e o que vai no endereço depois do "?"
   (filtros com ids e textos); só fica o id da conta, para contar quantas pessoas o erro pegou */
type Evento = {
  user?: { id?: string | number; [k: string]: unknown } | null;
  request?: { url?: string; headers?: unknown; cookies?: unknown; data?: unknown; query_string?: unknown; [k: string]: unknown };
  [k: string]: unknown;
};
export const semDadosPessoais = <E extends object>(ev: E): E => {
  const e = ev as Evento;
  if (e.user) e.user = e.user.id ? { id: e.user.id } : null;
  if (e.request) {
    const { url } = e.request;
    e.request = { url: url ? url.split('?')[0] : url };
  }
  return ev;
};

/* migalhas (o que aconteceu antes do erro): o console sai (pode ter texto da pessoa) e o endereço dos pedidos perde o "?" */
type Migalha = { category?: string; data?: { url?: string; [k: string]: unknown } | null; [k: string]: unknown };
export const migalhaSemDados = <M extends object>(mi: M): M | null => {
  const m = mi as Migalha;
  if (m.category === 'console') return null;
  if (m.data?.url) m.data = { ...m.data, url: m.data.url.split('?')[0] };
  return mi;
};
