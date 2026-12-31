/* A volta do login com Google no site e no PWA. O Google devolve a pessoa para https://homya.app/#id_token=…&state=…; este
   arquivo guarda a resposta na memória e limpa o endereço antes de o Supabase e o roteador olharem para ele (por isso é o
   primeiro import de supabase.ts e não importa nada). Só vale a resposta do pedido que saiu deste navegador (state) e por poucos minutos. */
export const CHAVE_IDA = 'homya.google.ida';
const VALE = 10 * 60000;

export type Ida = { state: string; cru: string; quando: number };
export type Volta = { token: string; cru: string } | { erro: 'cancelou' | 'falhou' };

export function lerVolta(hash: string, idaGuardada: string | null, agora: number): Volta | null {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const state = p.get('state');
  if (!state || !idaGuardada) return null;
  let ida: Ida;
  try {
    ida = JSON.parse(idaGuardada) as Ida;
  } catch {
    return null;
  }
  if (!ida?.state || ida.state !== state) return null;
  if (p.get('error')) return { erro: p.get('error') === 'access_denied' ? 'cancelou' : 'falhou' };
  const token = p.get('id_token');
  if (!token || !ida.cru || agora - ida.quando > VALE) return { erro: 'falhou' };
  return { token, cru: ida.cru };
}

let volta: { dados: Volta; quando: number } | null = null;
(function guardarDoEndereco() {
  if (typeof window === 'undefined' || !window.location?.hash) return;
  try {
    const dados = lerVolta(window.location.hash, window.localStorage.getItem(CHAVE_IDA), Date.now());
    if (!dados) return;
    volta = { dados, quando: Date.now() };
    window.localStorage.removeItem(CHAVE_IDA); // cada pedido vale uma vez
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  } catch { /* sem localStorage: a pessoa entra de novo */ }
})();

/* a tela de entrar pega uma vez só; quem já estava com sessão não passa por ela, e a resposta vence */
export function pegarVoltaDoGoogle(): Volta | null {
  const v = volta;
  volta = null;
  return v && Date.now() - v.quando < VALE ? v.dados : null;
}
